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

export class StoreMissing extends Error {
  constructor() {
    super("No private Blob store is connected to this project (BLOB_READ_WRITE_TOKEN).");
  }
}

async function streamText(s: ReadableStream<Uint8Array>) {
  return new Response(s).text();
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
  const meta = await head(p).catch((e) => (e instanceof BlobNotFoundError ? null : Promise.reject(e)));
  if (!meta) return { data: fallback, etag: null };
  const r = await get(p, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200 || !r.stream) return { data: fallback, etag: null };
  return { data: JSON.parse(await streamText(r.stream)) as T, etag: meta.etag || r.blob.etag.replace(/^W\//, "") };
}

async function writeJson<T>(p: string, data: T, etag: string | null) {
  safe(p);
  const body = JSON.stringify(data);
  if (useDisk()) {
    await fs.mkdir(path.dirname(path.join(DISK, p)), { recursive: true });
    await fs.writeFile(path.join(DISK, p), body);
    return;
  }
  await put(p, body, {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: etag !== null,
    ...(etag ? { ifMatch: etag } : {}),
    cacheControlMaxAge: 60,
  });
}

/** Read, change, write; on a clash with someone else's save, read again and re-apply (up to 4 times). */
export async function update<T, R = void>(p: string, fallback: T, change: (data: T) => R): Promise<R> {
  for (let attempt = 0; ; attempt++) {
    const doc = await readJson<T>(p, structuredClone(fallback));
    const result = change(doc.data);
    try {
      await writeJson(p, doc.data, doc.etag);
      return result;
    } catch (err) {
      const clash = err instanceof BlobPreconditionFailedError || (err instanceof Error && /already exists|precondition/i.test(err.message));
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
