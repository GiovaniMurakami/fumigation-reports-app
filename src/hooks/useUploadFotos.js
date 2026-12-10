import { useCallback, useRef, useState } from "react";
import { runPool } from "../lib/pool";
import { upload as uploadFoto } from "../services/uploadApi";

let keySeq = 0;

/**
 * Uploads photos with bounded concurrency and per-file status.
 *
 * `items`: `[{ key, file, status: "pending"|"uploading"|"done"|"error", result?, error? }]`
 * `upload(files)` / `retryFailed()` resolve to `{ ok, fotos, failed }` where
 * `fotos` are the uploaded descriptors (`{ url, chave, nome, contentType }`) in
 * the original file order and `failed` the number of files still in error.
 * `retryFailed()` only re-sends files whose status is "error".
 *
 * @param {{ concurrency?: number, uploader?: (file: File) => Promise<object> }} [options]
 * @returns {{
 *   items: Array<object>,
 *   upload: (files: File[]) => Promise<{ ok: boolean, fotos: object[], failed: number }>,
 *   retryFailed: () => Promise<{ ok: boolean, fotos: object[], failed: number }>,
 *   reset: () => void,
 *   isUploading: boolean,
 *   progress: { done: number, failed: number, total: number },
 * }}
 */
export function useUploadFotos({ concurrency = 4, uploader = uploadFoto } = {}) {
  const [items, setItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const itemsRef = useRef([]);

  const commit = useCallback((next) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const patch = useCallback((key, changes) => {
    commit(itemsRef.current.map((item) => (item.key === key ? { ...item, ...changes } : item)));
  }, [commit]);

  const summary = useCallback(() => {
    const current = itemsRef.current;
    const failed = current.filter((item) => item.status === "error").length;
    return {
      ok: failed === 0 && current.every((item) => item.status === "done"),
      fotos: current.filter((item) => item.status === "done").map((item) => item.result),
      failed,
    };
  }, []);

  const run = useCallback(async (targets) => {
    setIsUploading(true);
    try {
      await runPool(targets, concurrency, async (item) => {
        patch(item.key, { status: "uploading", error: undefined });
        try {
          const result = await uploader(item.file);
          patch(item.key, { status: "done", result });
        } catch (error) {
          patch(item.key, { status: "error", error });
        }
      });
    } finally {
      setIsUploading(false);
    }
    return summary();
  }, [concurrency, patch, summary, uploader]);

  const upload = useCallback((files) => {
    const next = Array.from(files || []).map((file) => ({ key: `up-${++keySeq}`, file, status: "pending" }));
    commit(next);
    if (!next.length) return Promise.resolve({ ok: true, fotos: [], failed: 0 });
    return run(next);
  }, [commit, run]);

  const retryFailed = useCallback(() => {
    const failed = itemsRef.current.filter((item) => item.status === "error");
    if (!failed.length) return Promise.resolve(summary());
    commit(itemsRef.current.map((item) => (item.status === "error" ? { ...item, status: "pending" } : item)));
    return run(failed);
  }, [commit, run, summary]);

  const reset = useCallback(() => commit([]), [commit]);

  const progress = {
    done: items.filter((item) => item.status === "done").length,
    failed: items.filter((item) => item.status === "error").length,
    total: items.length,
  };

  return { items, upload, retryFailed, reset, isUploading, progress };
}
