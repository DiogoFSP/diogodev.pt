import type { Project } from "./data";
import { BLOCO_VAZIO, PASSO_VAZIO, fromDemoForm, temPaginaDemo, temTexto, toDemoForm, toLoc, toPair } from "./demoForm";
import type { Lang } from "./lang";

// Estado do editor de projetos: conversão entre a linha da base de dados e o
// formulário, e as alterações feitas diretamente na pré-visualização.

export type DadosProjeto = Omit<Project, "id" | "position" | "github" | "demo" | "image"> & {
  github: string;
  demo: string;
  image: string | null;
};

// caminho de um campo dentro do formulário, ex.: ["story", 0, "title"]
export type Campo = readonly (string | number)[];

export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function toForm(project: Project | null, isNew: boolean) {
  return {
    title: project?.title || "",
    slug: project?.slug || "",
    year: project?.year || String(new Date().getFullYear()),
    role: project ? toPair(project.role) : { pt: "Solo", en: "" },
    tagline: toPair(project?.tagline),
    summary: toPair(project?.summary),
    tags: project?.tags?.join(", ") || "",
    github: project?.github || "",
    demo: project?.demo || "",
    course: toPair(project?.course),
    status: (project?.status || (isNew ? "hidden" : "published")) as Project["status"],
    featured: (project?.featured || "small") as Project["featured"],
    accent: project?.accent || "#E5E5E7",
    image: (project?.image ?? null) as string | null,
    gallery: (project?.gallery || []) as string[],
    team: project?.team?.join(", ") || "",
    metrics: (project?.metrics || []).map((m) => ({ label: toPair(m.label), value: toPair(m.value) })),
    story: (project?.story || []).map((s) => ({ kind: toPair(s.kind), title: toPair(s.title), body: toPair(s.body) })),
    build: (project?.build || []).map((b) => ({ title: toPair(b.title), body: toPair(b.body) })),
    demo_config: toDemoForm(project?.demo_config),
  };
}

type ProjetoForm = ReturnType<typeof toForm>;

export const slugDoForm = (f: ProjetoForm) => slugify(f.slug) || slugify(f.title) || "projeto";

// separa por vírgulas mantendo os vazios, para os índices não saltarem durante a edição
const separar = (s: string) => (s.trim() ? s.split(",").map((x) => x.trim()) : []);

// o que é gravado: linhas por preencher ficam de fora
export function paraGravar(f: ProjetoForm): DadosProjeto {
  const slug = slugDoForm(f);
  const metrics = f.metrics
    .filter((m) => temTexto(m.label) && temTexto(m.value))
    .map((m) => ({ label: toLoc(m.label), value: toLoc(m.value) }));
  const story = f.story
    .filter((s) => temTexto(s.title) || temTexto(s.body))
    .map((s) => ({ kind: toLoc(s.kind), title: toLoc(s.title), body: toLoc(s.body) }));
  const build = f.build
    .filter((b) => temTexto(b.title) || temTexto(b.body))
    .map((b) => ({ title: toLoc(b.title), body: toLoc(b.body) }));
  const team = separar(f.team).filter(Boolean);

  // com página de demo configurada, o botão do site aponta para ela;
  // sem ela, vale o link escrito à mão (ex.: um site já publicado)
  const demo_config = fromDemoForm(f.demo_config);
  const demo = temPaginaDemo(demo_config) ? `/projeto/${slug}/demo` : demo_config ? "" : f.demo.trim();

  return {
    title: f.title.trim(),
    slug,
    year: f.year.trim(),
    status: f.status,
    github: f.github.trim(),
    demo,
    demo_config,
    featured: f.featured,
    accent: f.accent,
    image: f.image,
    gallery: f.gallery.length ? f.gallery : null,
    tags: separar(f.tags).filter(Boolean),
    role: toLoc(f.role),
    tagline: toLoc(f.tagline),
    summary: toLoc(f.summary),
    course: toLoc(f.course),
    metrics,
    team: team.length ? team : null,
    story: story.length ? story : null,
    build: build.length ? build : null,
  };
}

// o que a pré-visualização mostra: nada é filtrado, para cada elemento no ecrã
// ter o mesmo índice que tem no formulário
export function paraPreview(f: ProjetoForm, id: string): Project {
  const d = f.demo_config;
  const gravado = paraGravar(f);
  const comum = { titulo: toLoc(d.titulo), intro: toLoc(d.intro) };
  const bloco = (b: { label: { pt: string; en: string }; cmd: { pt: string; en: string } }) => ({ label: toLoc(b.label), cmd: toLoc(b.cmd) });
  return {
    ...gravado,
    id,
    github: gravado.github || null,
    demo: gravado.demo || null,
    tags: separar(f.tags),
    team: separar(f.team),
    gallery: f.gallery,
    metrics: f.metrics.map((m) => ({ label: toLoc(m.label), value: toLoc(m.value) })),
    story: f.story.map((s) => ({ kind: toLoc(s.kind), title: toLoc(s.title), body: toLoc(s.body) })),
    build: f.build.map((b) => ({ title: toLoc(b.title), body: toLoc(b.body) })),
    demo_config:
      d.tipo === "nenhuma"
        ? null
        : d.tipo === "embebido"
          ? { tipo: "embebido", ...comum, etiqueta: toLoc(d.etiqueta), url: d.url, ...(d.video.trim() ? { video: d.video.trim() } : {}) }
          : {
              tipo: "guia",
              ...comum,
              passos: d.passos.map((p) => ({ ...p, titulo: toLoc(p.titulo), descricao: toLoc(p.descricao), blocos: p.blocos.map(bloco) })),
              fonte: temTexto(d.fonte.cmd) ? bloco(d.fonte) : null,
            },
  };
}

function mudar<T>(alvo: T, campo: Campo, fn: (v: unknown) => unknown): T {
  if (campo.length === 0) return fn(alvo) as T;
  const [chave, ...resto] = campo;
  if (Array.isArray(alvo)) return alvo.map((v, i) => (i === chave ? mudar(v, resto, fn) : v)) as T;
  const obj = alvo as Record<string, unknown>;
  return { ...obj, [chave]: mudar(obj[chave], resto, fn) } as T;
}

const emTexto = (campo: Campo): campo is readonly ["tags" | "team", ...number[]] => campo[0] === "tags" || campo[0] === "team";

export function alterar(f: ProjetoForm, campo: Campo, lang: Lang, valor: string): ProjetoForm {
  if (emTexto(campo)) {
    const lista = separar(f[campo[0]]);
    lista[campo[1]] = valor.replace(/,/g, " ").trim();
    return { ...f, [campo[0]]: lista.join(", ") };
  }
  return mudar(f, campo, (atual) => (atual !== null && typeof atual === "object" ? { ...atual, [lang]: valor } : valor));
}

const par = () => ({ pt: "", en: "" });
const NOVO: Record<string, (i: number) => unknown> = {
  metrics: () => ({ label: par(), value: par() }),
  story: () => ({ kind: par(), title: par(), body: par() }),
  build: () => ({ title: par(), body: par() }),
  passos: PASSO_VAZIO,
  blocos: BLOCO_VAZIO,
};

export function adicionar(f: ProjetoForm, lista: Campo): ProjetoForm {
  if (emTexto(lista)) {
    const novo = lista[0] === "tags" ? "nova tag" : "nome";
    return { ...f, [lista[0]]: [...separar(f[lista[0]]), novo].join(", ") };
  }
  const criar = NOVO[String(lista[lista.length - 1])];
  return mudar(f, lista, (v) => [...(v as unknown[]), criar((v as unknown[]).length)]);
}

export function remover(f: ProjetoForm, item: Campo): ProjetoForm {
  const i = item[item.length - 1];
  if (emTexto(item)) return { ...f, [item[0]]: separar(f[item[0]]).filter((_, j) => j !== i).join(", ") };
  return mudar(f, item.slice(0, -1), (v) => (v as unknown[]).filter((_, j) => j !== i));
}
