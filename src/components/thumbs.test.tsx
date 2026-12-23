// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LangProvider } from "../lang";
import { ProjectThumb, THUMBS } from "./thumbs";

const desenhar = (id: string, largo: boolean, lingua: string) => {
  localStorage.setItem("diogo-lang", lingua);
  const { container, unmount } = render(<LangProvider><ProjectThumb id={id} largo={largo} /></LangProvider>);
  const svg = container.querySelector("svg");
  const html = container.innerHTML;
  unmount();
  return { svg, html };
};

describe("miniaturas", () => {
  it.each(Object.keys(THUMBS))("%s desenha-se nos dois tamanhos e línguas, sem valores partidos", (id) => {
    for (const largo of [false, true]) {
      for (const lingua of ["pt", "en"]) {
        const { svg, html } = desenhar(id, largo, lingua);
        expect(svg).toHaveAttribute("viewBox");
        expect(html).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it("uma imagem carregada ganha ao desenho, e sem nada fica um fundo", () => {
    render(<ProjectThumb id="deepsea" image="https://bd.example/a.png" alt="Capa" />);
    expect(screen.getByAltText("Capa")).toHaveAttribute("src", "https://bd.example/a.png");
    const { container } = render(<ProjectThumb id="novo" />);
    expect(container.querySelector("svg, img")).toBeNull();
  });
});
