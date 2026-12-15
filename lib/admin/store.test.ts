import { beforeEach, describe, expect, it, vi } from "vitest";

// a stand-in for the Blob store that counts trips and enforces ETags
const s = vi.hoisted(() => ({ body: null as string | null, tag: 0, trips: [] as string[] }));
vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => {
  class BlobNotFoundError extends Error {}
  class BlobPreconditionFailedError extends Error {}
  return {
    BlobNotFoundError, BlobPreconditionFailedError,
    head: async () => { s.trips.push("head"); if (s.body === null) throw new BlobNotFoundError(); return { etag: `"${s.tag}"` }; },
    get: async () => { s.trips.push("get"); return s.body === null ? null : { statusCode: 200, stream: new Response(s.body).body, blob: { etag: "x" } }; },
    put: async (_p: string, body: string, o: { ifMatch?: string; allowOverwrite?: boolean }) => {
      s.trips.push("put");
      if (s.body !== null && (o.ifMatch ? o.ifMatch !== `"${s.tag}"` : !o.allowOverwrite)) throw new BlobPreconditionFailedError();
      s.body = body; s.tag++;
      return { etag: `"${s.tag}"` };
    },
  };
});
process.env.BLOB_READ_WRITE_TOKEN = "test";
const { forgetCopies, readData, readRecent, update } = await import("./store");
type D = { n: string[] };
const P = "crm/leads.json", E: D = { n: [] };
const add = (v: string) => update<D>(P, E, (d) => void d.n.push(v));
const other = (v: string) => { const d = JSON.parse(s.body!) as D; d.n.push(v); s.body = JSON.stringify(d); s.tag++; }; // another server's save

describe("the store's copy", () => {
  beforeEach(() => { s.body = JSON.stringify({ n: ["a"] }); s.tag = 1; s.trips = []; forgetCopies(); });

  it("saves in one trip after the first, and the page after a save needs none", async () => {
    await add("b");
    expect(s.trips).toEqual(["head", "get", "put"]);
    s.trips = [];
    await add("c");
    expect((await readRecent<D>(P, E, 5000)).n).toEqual(["a", "b", "c"]);
    expect(s.trips).toEqual(["put"]);
  });
  it("never loses someone else's save", async () => {
    await add("b");
    other("theirs");
    await add("c");
    expect(JSON.parse(s.body!).n).toEqual(["a", "b", "theirs", "c"]);
  });
  it("won't show a copy from before your own last save, and never writes from a copy it has no ETag for", async () => {
    await readData<D>(P, E);
    other("theirs");
    expect((await readRecent<D>(P, E, 5000, Date.now() + 1)).n).toEqual(["a", "theirs"]);
    await add("b");
    expect(JSON.parse(s.body!).n).toEqual(["a", "theirs", "b"]);
  });
  it("starts an empty document, and changing what was read doesn't change the copy", async () => {
    s.body = null;
    (await readData<D>(P, E)).n.push("stray");
    expect((await readRecent<D>(P, E, 5000)).n).toEqual([]);
    await add("b");
    expect([JSON.parse(s.body!).n, E.n]).toEqual([["b"], []]);
  });
});
