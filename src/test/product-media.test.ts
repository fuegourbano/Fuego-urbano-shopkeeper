import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ catalog: vi.fn(), download: vi.fn() }));
vi.mock("@/lib/public-client.server", () => ({ publicClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ contains: (_key: string, paths: string[]) => ({ limit: () => mocks.catalog(paths) }) }) }) }) }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { storage: { from: () => ({ download: mocks.download }) } } }));
import { Route } from "@/routes/api/public/product-images/$file";
import photos from "@/assets/product-image-variants.json";

const file = "12345678-1234-1234-1234-123456789abc.webp";
const handlers = Route.options.server?.handlers;
if (!handlers) throw new Error("Expected handlers");
if (typeof handlers === "function") throw new Error("Expected method handlers");
const get = handlers.GET as (ctx: { params: { file: string }; request: Request }) => Promise<Response>;
const handler = ({ params }: { params: { file: string } }, query = "", headers?: HeadersInit) => get({ params, request: new Request(`https://example.com/api/public/product-images/${params.file}${query}`, headers ? { headers } : {}) });
describe("public product media authorization", () => {
  beforeEach(() => vi.resetAllMocks());
  it("rejects invalid paths without reading storage", async () => {
    expect((await handler({ params: { file: "../private.webp" } })).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("denies unreferenced or unpublished files before privileged reads", async () => {
    mocks.catalog.mockResolvedValue({ data: [], error: null });
    expect((await handler({ params: { file } })).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("fails closed on catalog errors", async () => {
    mocks.catalog.mockResolvedValue({ data: null, error: new Error("denied") });
    expect((await handler({ params: { file } })).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("allows browser bytes to be stored only with publication revalidation", async () => {
    mocks.catalog.mockResolvedValue({ data: [{ id: "product" }], error: null });
    mocks.download.mockResolvedValue({ data: new Blob(["image"]), error: null });
    const response = await handler({ params: { file } });
    expect(response.status).toBe(200);
    expect(mocks.catalog).toHaveBeenCalledWith([`/api/public/product-images/${file}`]);
    expect(mocks.download).toHaveBeenCalledWith(file);
    expect(response.headers.get("cache-control")).toBe("private, no-cache, max-age=0, must-revalidate");
  });
  it("serves allowlisted responsive derivatives without accepting arbitrary storage paths", async () => {
    const [original, photo] = Object.entries(photos)[0] ?? [];
    if (!original || !photo) throw new Error("Expected optimized photo");
    const variant = photo.variants.find(v => v.width === 320);
    if (!variant) throw new Error("Expected mobile size");
    mocks.catalog.mockResolvedValue({ data: [{ id: "product" }], error: null });
    mocks.download.mockResolvedValue({ data: new Blob(["webp"]), error: null });
    expect((await handler({ params: { file: original } }, "?w=320")).status).toBe(200);
    expect(mocks.download).toHaveBeenCalledWith(variant.key);
    expect(mocks.catalog).toHaveBeenCalledWith([`/api/public/product-images/${original}`]);
    mocks.download.mockClear();
    expect((await handler({ params: { file: original } }, "?w=../private")).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("returns 304 only after reauthorizing publication, denying cached unpublished photos", async () => {
    const [original, photo] = Object.entries(photos)[0] ?? [];
    if (!original || !photo) throw new Error("Expected optimized photo");
    const variant = photo.variants.find(v => v.width === 320);
    if (!variant) throw new Error("Expected mobile size");
    const headers = { "If-None-Match": `"${variant.key.split("/").at(-1)}"` };
    mocks.catalog.mockResolvedValue({ data: [{ id: "product" }], error: null });
    expect((await handler({ params: { file: original } }, "?w=320", headers)).status).toBe(304);
    expect(mocks.download).not.toHaveBeenCalled();
    mocks.catalog.mockResolvedValue({ data: [], error: null });
    expect((await handler({ params: { file: original } }, "?w=320", headers)).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });
});