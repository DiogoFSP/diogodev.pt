import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// as máquinas da pipeline são lentas a abrir a primeira página
configure({ asyncUtilTimeout: 5000 });

// O jsdom não desenha páginas: falta-lhe o que depende de layout ou de janelas.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("sem rede nos testes"))));
  if (typeof window === "undefined") return;
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("diogo-lang", "pt");
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.open = vi.fn(() => window);
  window.confirm = vi.fn(() => true);
  window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
});

afterEach(() => {
  if (typeof window !== "undefined") cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
