import { describe, expect, it } from "vitest";
import { paginar, paginaValida } from "./paginas";

const cartoes = (n: number, featured: "tall" | "wide" | "small") => Array.from({ length: n }, () => ({ featured }));
const tamanhos = (lista: Parameters<typeof paginar>[0]) => paginar(lista).map((p) => p.length);

describe("paginar", () => {
  it("põe no máximo 6 altos, 6 largos ou 12 pequenos em cada página", () => {
    expect(tamanhos(cartoes(6, "tall"))).toEqual([6]);
    expect(tamanhos(cartoes(10, "tall"))).toEqual([6, 4]);
    expect(tamanhos(cartoes(7, "wide"))).toEqual([6, 1]);
    expect(tamanhos(cartoes(13, "small"))).toEqual([12, 1]);
  });

  it("mistura tamanhos sem passar dos 12 lugares nem trocar a ordem", () => {
    const lista = [...cartoes(5, "tall"), ...cartoes(1, "small"), ...cartoes(2, "tall")];
    expect(tamanhos(lista)).toEqual([6, 2]);
    expect(paginar(lista).flat()).toEqual(lista);
  });

  it("sem projetos há uma página vazia", () => {
    expect(paginar([])).toEqual([[]]);
  });
});

describe("paginaValida", () => {
  it("aceita só páginas que existem", () => {
    expect(["2", null, "0", "-3", "99", "abc", "1.5"].map((v) => paginaValida(v, 2))).toEqual([2, 1, 1, 1, 2, 1, 1]);
  });
});
