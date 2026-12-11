import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DRAFT_PREFIX, useDraft, userDraftKey } from "./useDraft";

const KEY = `${DRAFT_PREFIX}novo`;
const stored = () => JSON.parse(localStorage.getItem(KEY));

describe("useDraft", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("does not write until the value is edited, then saves after the debounce", () => {
    const { result } = renderHook(() => useDraft("novo", { produto: "" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(localStorage.getItem(KEY)).toBeNull();

    act(() => result.current.setValue((current) => ({ ...current, produto: "Soja" })));
    act(() => vi.advanceTimersByTime(399));
    expect(localStorage.getItem(KEY)).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(stored().value).toEqual({ produto: "Soja" });
    expect(typeof stored().savedAt).toBe("string");
  });

  it("exposes an existing draft without applying it until restore()", () => {
    localStorage.setItem(KEY, JSON.stringify({ value: { produto: "Milho" }, savedAt: "2026-03-01T10:00:00.000Z" }));
    const { result } = renderHook(() => useDraft("novo", { produto: "" }));
    expect(result.current.value).toEqual({ produto: "" });
    expect(result.current.savedDraft).toEqual({ value: { produto: "Milho" }, savedAt: "2026-03-01T10:00:00.000Z" });
    act(() => result.current.restore());
    expect(result.current.value).toEqual({ produto: "Milho" });
    expect(result.current.savedDraft).toBeNull();
  });

  it("autoRestore applies the draft immediately", () => {
    localStorage.setItem(KEY, JSON.stringify({ value: { produto: "Milho" }, savedAt: "x" }));
    const { result } = renderHook(() => useDraft("novo", { produto: "" }, { autoRestore: true }));
    expect(result.current.value).toEqual({ produto: "Milho" });
    expect(result.current.savedDraft).toBeNull();
  });

  it("discard() removes the stored draft and keeps the current value", () => {
    localStorage.setItem(KEY, JSON.stringify({ value: { produto: "Milho" }, savedAt: "x" }));
    const { result } = renderHook(() => useDraft("novo", { produto: "" }));
    act(() => result.current.discard());
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.savedDraft).toBeNull();
    expect(result.current.value).toEqual({ produto: "" });
  });

  it("clear() resets to the initial value and cancels pending saves", () => {
    const { result } = renderHook(() => useDraft("novo", { produto: "" }));
    act(() => result.current.setValue({ produto: "Trigo" }));
    act(() => result.current.clear());
    act(() => vi.advanceTimersByTime(1000));
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.value).toEqual({ produto: "" });
  });

  it("userDraftKey scopes keys by user id", () => {
    expect(userDraftKey("u1", "relatorio.novo")).toBe("u.u1.relatorio.novo");
    expect(userDraftKey("u2", "relatorio.novo")).not.toBe(userDraftKey("u1", "relatorio.novo"));
  });

  it("ignores corrupt storage", () => {
    localStorage.setItem(KEY, "{nope");
    const { result } = renderHook(() => useDraft("novo", 1));
    expect(result.current.savedDraft).toBeNull();
    expect(result.current.value).toBe(1);
  });
});
