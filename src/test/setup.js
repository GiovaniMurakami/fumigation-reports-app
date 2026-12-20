import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { clearViewMemory } from "../lib/viewMemory";

afterEach(() => {
  cleanup();
  clearViewMemory();
  window.localStorage?.clear?.();
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverMock;

if (typeof globalThis.PointerEvent === "undefined") {
  globalThis.PointerEvent = class PointerEvent extends MouseEvent {};
}
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
});

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(String(key)) ? store.get(String(key)) : null),
    setItem: (key, value) => store.set(String(key), String(value)),
    removeItem: (key) => store.delete(String(key)),
    clear: () => store.clear(),
    key: (index) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
  };
}

function installStorage(target, name) {
  try {
    if (typeof target[name]?.clear === "function" && typeof target[name]?.setItem === "function") return;
  } catch {
    // Node >= 25 exposes a stub storage that throws without --localstorage-file.
  }
  Object.defineProperty(target, name, { configurable: true, value: createMemoryStorage() });
}

installStorage(window, "localStorage");
installStorage(window, "sessionStorage");
if (globalThis !== window) {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: window.localStorage });
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: window.sessionStorage });
}
