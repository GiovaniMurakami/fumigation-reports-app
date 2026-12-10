import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { runPool } from "../lib/pool";
import { useUploadFotos } from "./useUploadFotos";

const file = (name) => new File(["x"], name, { type: "image/jpeg" });

describe("runPool", () => {
  it("respects the concurrency limit and keeps result order", async () => {
    let running = 0;
    let peak = 0;
    const results = await runPool([30, 10, 20, 5], 2, async (ms) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, ms));
      running -= 1;
      if (ms === 20) throw new Error("boom");
      return ms * 2;
    });
    expect(peak).toBe(2);
    expect(results.map((result) => result.status)).toEqual(["fulfilled", "fulfilled", "rejected", "fulfilled"]);
    expect(results[0].value).toBe(60);
  });
});

describe("useUploadFotos", () => {
  it("uploads files, reports failures and retries only the failed ones", async () => {
    const uploader = vi.fn(async (f) => {
      if (f.name === "b.jpg" && uploader.mock.calls.filter(([x]) => x.name === "b.jpg").length === 1) throw new Error("rede");
      return { url: `u/${f.name}`, chave: f.name, nome: f.name, contentType: "image/webp" };
    });
    const { result } = renderHook(() => useUploadFotos({ uploader, concurrency: 2 }));

    let summary;
    await act(async () => { summary = await result.current.upload([file("a.jpg"), file("b.jpg"), file("c.jpg")]); });
    expect(summary).toMatchObject({ ok: false, failed: 1 });
    expect(summary.fotos.map((foto) => foto.chave)).toEqual(["a.jpg", "c.jpg"]);
    expect(result.current.progress).toEqual({ done: 2, failed: 1, total: 3 });
    expect(result.current.items[1].status).toBe("error");

    await act(async () => { summary = await result.current.retryFailed(); });
    expect(summary.ok).toBe(true);
    expect(summary.fotos.map((foto) => foto.chave)).toEqual(["a.jpg", "b.jpg", "c.jpg"]);
    expect(uploader).toHaveBeenCalledTimes(4);
    expect(result.current.isUploading).toBe(false);
  });

  it("resolves immediately for an empty selection", async () => {
    const { result } = renderHook(() => useUploadFotos({ uploader: vi.fn() }));
    await expect(result.current.upload([])).resolves.toEqual({ ok: true, fotos: [], failed: 0 });
  });
});
