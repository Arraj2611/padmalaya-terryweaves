import "server-only";
// Private JSON documents for the admin area, kept in the project's private Vercel Blob store.
// Writes are conditional on the ETag that was read, so two people saving at once can't silently overwrite each other:
// update() re-reads and re-applies the change when that happens.
// Local development without a Blob token uses .data/ on disk instead (never on Vercel).
import { promises as fs } from "node:fs";
import path from "node:path";
import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from "@vercel/blob";

export type Doc<T> = { data: T; etag: string | null };

const onVercel = !!process.env.VERCEL;
export const storeConfigured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || (onVercel && process.env.BLOB_STORE_ID));
const useDisk = () => !storeConfigured() && !onVercel && process.env.NODE_ENV !== "test";
const DISK = path.join(process.cwd(), ".data");

const safe = (p: string) => {
  if (!/^(crm|catalogue|media)\/[a-z0-9][a-z0-9._/-]*$/i.test(p) || p.includes("..")) throw new Error(`Bad store path ${p}`);
  return p;
};

// The last copy of each document this server instance read or wrote. Reading from it saves a trip to the store; a write
// made from it is still safe, because the store refuses it unless the ETag is the current one.
type Copy = { body: string; etag: string | null; at: number };
// On globalThis because pages and API routes are bundled apart, and would otherwise each keep their own.
const shared = globalThis as typeof globalThis & { __storeCopies?: Map<string, Copy> };
const copies = (shared.__storeCopies ??= new Map<string, Copy>());
export const forgetCopies = () => copies.clear(); // for tests

export class StoreMissing extends Error {
  constructor() {
    super("No private Blob store is connected to this project (BLOB_READ_WRITE_TOKEN).");
  }
}

async function streamText(s: ReadableStream<Uint8Array>) {
  return new Response(s).text();
}

/** For pages: the document's content, without the ETag a write needs, which costs a second trip. */
export async function readData<T>(p: string, fallback: T): Promise<T> {
  safe(p);
  if (useDisk()) return (await readJson(p, fallback)).data;
  if (!storeConfigured()) throw new StoreMissing();
  const at = Date.now();
  const r = await get(p, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) {
    copies.set(p, { body: JSON.stringify(fallback), etag: null, at }); // not written yet: remember that too
    return structuredClone(fallback);
  }
  const body = await streamText(r.stream);
  const have = copies.get(p);
  // keep an ETag we are sure of; a different body means someone else has written since
  if (!have || have.at <= at) copies.set(p, { body, etag: have?.body === body ? have.etag : null, at });
  return JSON.parse(body) as T;
}

/** Like readData, but uses this instance's copy when it is under `maxAge` ms old and no older than `since`. */
export async function readRecent<T>(p: string, fallback: T, maxAge: number, since = 0): Promise<T> {
  const c = copies.get(p);
  return c && Date.now() - c.at < maxAge && c.at >= since ? (JSON.parse(c.body) as T) : readData(p, fallback);
}

export async function readJson<T>(p: string, fallback: T): Promise<Doc<T>> {
  safe(p);
  if (useDisk()) {
    try {
      return { data: JSON.parse(await fs.readFile(path.join(DISK, p), "utf8")) as T, etag: "disk" };
    } catch {
      return { data: fallback, etag: null };
    }
  }
  if (!storeConfigured()) throw new StoreMissing();
  // The ETag for a conditional write comes from the Blob API (head), not from the download response:
  // the download can come back compressed with a different ETag, which made every save of a large
  // document fail with "ETag mismatch". head() runs first, so the content read is never older than
  // the ETag; if someone saves in between, our write is refused and update() retries.
  const at = Date.now();
  const meta = await head(p).catch((e) => (e instanceof BlobNotFoundError ? null : Promise.reject(e)));
  if (!meta) return { data: fallback, etag: null };
  const r = await get(p, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return { data: fallback, etag: null };
  const body = await streamText(r.stream), etag = meta.etag || r.blob.etag.replace(/^W\//, "");
  copies.set(p, { body, etag, at });
  return { data: JSON.parse(body) as T, etag };
}

async function writeJson<T>(p: string, data: T, etag: string | null) {
  safe(p);
  const body = JSON.stringify(data);
  if (useDisk()) {
    await fs.mkdir(path.dirname(path.join(DISK, p)), { recursive: true });
    await fs.writeFile(path.join(DISK, p), body);
    return;
  }
  const saved = await put(p, body, {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: etag !== null,
    ...(etag ? { ifMatch: etag } : {}),
    cacheControlMaxAge: 60,
  });
  copies.set(p, { body, etag: saved.etag || null, at: Date.now() });
}

/**
 * Read, change, write; on a clash with someone else's save, read again and re-apply (up to 4 times).
 * The first try starts from this instance's copy when it has one, so a save is usually a single trip.
 */
export async function update<T, R = void>(p: string, fallback: T, change: (data: T) => R): Promise<R> {
  for (let attempt = 0; ; attempt++) {
    const c = attempt === 0 ? copies.get(p) : undefined;
    const doc: Doc<T> = c?.etag ? { data: JSON.parse(c.body) as T, etag: c.etag } : await readJson<T>(p, structuredClone(fallback));
    const result = change(doc.data);
    try {
      await writeJson(p, doc.data, doc.etag);
      return result;
    } catch (err) {
      const clash = err instanceof BlobPreconditionFailedError || (err instanceof Error && /already exists|precondition/i.test(err.message));
      copies.delete(p);
      if (!clash || attempt >= 3) throw err;
      console.warn(`store: save of ${p} clashed (attempt ${attempt + 1}), retrying`);
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1) + Math.random() * 150));
    }
  }
}

/** Binary files (product photos). Public product photos only: never put lead data under media/. */
export async function putFile(p: string, body: Blob | ArrayBuffer | Buffer, contentType: string) {
  safe(p);
  if (!p.startsWith("media/")) throw new Error("Files go under media/");
  if (useDisk()) {
    await fs.mkdir(path.dirname(path.join(DISK, p)), { recursive: true });
    const buf = body instanceof Blob ? Buffer.from(await body.arrayBuffer()) : Buffer.from(body as ArrayBuffer);
    await fs.writeFile(path.join(DISK, p), buf);
    return;
  }
  if (!storeConfigured()) throw new StoreMissing();
  await put(p, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 31536000 });
}

export async function getFile(p: string): Promise<{ stream: ReadableStream<Uint8Array> | Buffer; type: string; etag: string } | null> {
  safe(p);
  if (useDisk()) {
    try {
      const buf = await fs.readFile(path.join(DISK, p));
      return { stream: buf, type: p.endsWith(".webp") ? "image/webp" : "application/octet-stream", etag: `"${buf.length}"` };
    } catch {
      return null;
    }
  }
  if (!storeConfigured()) return null;
  const r = await get(p, { access: "private" });
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  return { stream: r.stream, type: r.blob.contentType ?? "application/octet-stream", etag: r.blob.etag };
}
