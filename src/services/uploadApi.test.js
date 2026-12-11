import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { otimizarImagemParaWebp } from "../utils/optimizeImage";
import { request } from "./httpClient";
import { upload, UPLOAD_MAX_BYTES } from "./uploadApi";

vi.mock("../utils/optimizeImage", () => ({ otimizarImagemParaWebp: vi.fn() }));
vi.mock("./httpClient", async (importOriginal) => ({ ...(await importOriginal()), request: vi.fn() }));

const SIGNED = { uploadUrl: "https://bucket.s3.us-east-1.amazonaws.com/fumigacao/u1/a.webp?X-Amz-Signature=x", url: "https://bucket.s3.us-east-1.amazonaws.com/fumigacao/u1/a.webp", chave: "fumigacao/u1/a.webp" };
let fetchMock;

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  request.mockResolvedValue(SIGNED);
});

afterEach(() => vi.unstubAllGlobals());

describe("upload", () => {
  it("presigns with the byte size of the optimized Blob and PUTs that same Blob", async () => {
    const original = new File([new Uint8Array(5000)], "foto.jpg", { type: "image/jpeg" });
    const otimizado = new File([new Uint8Array(1234)], "foto.webp", { type: "image/webp" });
    otimizarImagemParaWebp.mockResolvedValue(otimizado);

    await expect(upload(original)).resolves.toEqual({ url: SIGNED.url, chave: SIGNED.chave, nome: "foto.webp", contentType: "image/webp" });
    const [path, init] = request.mock.calls[0];
    expect(path).toBe("/uploads/url");
    expect(JSON.parse(init.body)).toEqual({ nome: "foto.webp", contentType: "image/webp", tamanho: 1234 });
    expect(fetchMock).toHaveBeenCalledWith(SIGNED.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/webp" }, body: otimizado });
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty("Content-Length");
  });

  it("uses the original file size when it is kept as is", async () => {
    const original = new File([new Uint8Array(321)], "foto.png", { type: "image/png" });
    otimizarImagemParaWebp.mockResolvedValue(original);
    await upload(original);
    expect(JSON.parse(request.mock.calls[0][1].body).tamanho).toBe(321);
    expect(fetchMock.mock.calls[0][1].body).toBe(original);
  });

  it("rejects files above 10 MB before asking for a signed URL", async () => {
    const grande = { name: "grande.png", type: "image/png", size: UPLOAD_MAX_BYTES + 1 };
    otimizarImagemParaWebp.mockResolvedValue(grande);
    await expect(upload(grande)).rejects.toMatchObject({ status: 413 });
    expect(request).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails when S3 rejects the PUT", async () => {
    const original = new File([new Uint8Array(10)], "foto.webp", { type: "image/webp" });
    otimizarImagemParaWebp.mockResolvedValue(original);
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
    await expect(upload(original)).rejects.toMatchObject({ message: "Falha ao enviar foto.webp.", status: 403 });
  });
});
