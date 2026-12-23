import { describe, expect, it } from "vitest";
import { PROJECTS, type Project } from "./data";
import { adicionar, alterar, paraGravar, paraPreview, remover, slugify, toForm } from "./projetoForm";

// textos iguais nos dois idiomas são gravados como um só; no site dá o mesmo
const juntar = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(juntar);
  if (v === null || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  if ("pt" in o && o.pt === o.en) return o.pt;
  return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, juntar(x)]));
};

const projeto = PROJECTS[0];
const form = toForm(projeto, false);

const embebido: Project = {
  ...projeto,
  demo_config: { tipo: "embebido", etiqueta: "ver", titulo: "Demo", intro: "x", url: "https://exemplo.pt/", video: "/videos/a.mp4" },
};
const guia: Project = {
  ...projeto,
  demo_config: { tipo: "guia", titulo: "Guia", intro: "x", passos: [{ cor: "#fff", titulo: "A", descricao: "B", blocos: [{ label: "l", cmd: "ls" }] }], fonte: null },
};

describe("ida e volta", () => {
  it.each(PROJECTS.map((p) => [p.slug, p] as const))("gravar %s sem mexer não muda os textos", (_slug, p) => {
    const g = paraGravar(toForm(p, false));
    for (const k of ["title", "slug", "year", "role", "summary", "tagline", "course", "tags", "metrics"] as const) {
      expect(g[k]).toEqual(juntar(p[k]));
    }
    expect(g.story).toEqual(juntar(p.story ?? null));
    expect(g.build).toEqual(juntar(p.build ?? null));
    expect(g.team).toEqual(p.team ?? null);
  });

  it("mantém a página de demo", () => {
    expect(paraGravar(toForm(embebido, false)).demo_config).toEqual(embebido.demo_config);
    expect(paraGravar(toForm(guia, false)).demo_config).toEqual(guia.demo_config);
  });

  it("só com vídeo guarda o vídeo e não deixa link para uma página de demo", () => {
    const soVideo: Project = {
      ...projeto,
      demo: "/projeto/x/demo",
      demo_config: { tipo: "embebido", etiqueta: "vídeo", titulo: "Resumo", intro: "x", url: "", video: "/videos/a.mp4" },
    };
    const g = paraGravar(toForm(soVideo, false));
    expect(g.demo_config).toEqual(soVideo.demo_config);
    expect(g.demo).toBe("");
    expect(paraPreview(toForm(soVideo, false), "x").demo).toBeNull();
  });
});

describe("alterar", () => {
  it("muda só o idioma ativo", () => {
    const f = alterar(form, ["story", 1, "title"], "en", "New title");
    expect(f.story[1].title).toEqual({ pt: form.story[1].title.pt, en: "New title" });
    expect(f.story[0]).toBe(form.story[0]);
    expect(form.story[1].title.en).not.toBe("New title");
  });

  it("muda campos sem idioma, tags e textos dentro da demo", () => {
    expect(alterar(form, ["title"], "en", "Outro").title).toBe("Outro");
    expect(alterar(form, ["tags", 1], "pt", "Kotlin, x").tags.split(", ")[1]).toBe("Kotlin  x");
    const f = alterar(toForm(guia, false), ["demo_config", "passos", 0, "blocos", 0, "cmd"], "pt", "pwd");
    expect(f.demo_config.passos[0].blocos[0].cmd.pt).toBe("pwd");
  });
});

describe("adicionar e remover", () => {
  it("uma linha vazia aparece na pré-visualização mas não é gravada", () => {
    const f = adicionar(form, ["story"]);
    expect(paraPreview(f, "x").story).toHaveLength(form.story.length + 1);
    expect(paraGravar(f).story).toHaveLength(form.story.length);
  });

  it("um passo escrito só em inglês é gravado e serve para os dois idiomas", () => {
    const i = form.story.length;
    const f = alterar(adicionar(form, ["story"]), ["story", i, "title"], "en", "Only English");
    expect(paraGravar(f).story?.[i].title).toBe("Only English");
  });

  it("remove a linha certa", () => {
    expect(remover(form, ["build", 0]).build[0]).toBe(form.build[1]);
    expect(paraGravar(remover(form, ["tags", 0])).tags).toEqual(projeto.tags.slice(1));
    expect(remover(toForm(guia, false), ["demo_config", "passos", 0, "blocos", 0]).demo_config.passos[0].blocos).toHaveLength(0);
  });

  it("apagar o texto de uma tag tira-a do que é gravado sem trocar as outras", () => {
    const f = alterar(form, ["tags", 0], "pt", "");
    expect(paraPreview(f, "x").tags[1]).toBe(projeto.tags[1]);
    expect(paraGravar(f).tags).toEqual(projeto.tags.slice(1));
  });
});

describe("slugify", () => {
  it("dá sempre um slug que o build aceita", () => {
    expect(slugify("Gestão de Horários!")).toBe("gestao-de-horarios");
    expect(slugify("../../etc")).toBe("etc");
    expect(slugify("4-in-line")).toBe("4-in-line");
  });
});
