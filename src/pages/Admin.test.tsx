// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Project } from "../data";
import { criarSupabase } from "../testes/falsoSupabase";
import { abrir, endereco, lista } from "../testes/montar";

let bd: ReturnType<typeof criarSupabase>;

const clicar = (nome: string | RegExp) => fireEvent.click(screen.getByRole("button", { name: nome }));
const mudar = (el: Element, value: string) => fireEvent.change(el, { target: { value } });
const escreverEm = (dica: string | RegExp, valor: string) => mudar(screen.getByPlaceholderText(dica), valor);
const linha = (titulo: string) => screen.getByText(titulo).closest<HTMLElement>(".admin-row")!;
const naLinha = (titulo: string, botao: string) => fireEvent.click(within(linha(titulo)).getByTitle(botao));
const seccao = (titulo: string) => within(screen.getByText(titulo).closest("section")!);
const guardado = (id: string) => bd.tabelas.projects.find((p) => p.id === id) as unknown as Project;
const ordem = () => [...bd.tabelas.projects].sort((a, b) => Number(a.position) - Number(b.position)).map((p) => p.id);
const png = (nome = "a.png", tamanho = 3) => {
  const f = new File(["png"], nome, { type: "image/png" });
  Object.defineProperty(f, "size", { value: tamanho });
  return f;
};
const escolher = (campo: Element, ...files: File[]) => fireEvent.change(campo, { target: { files } });
const ficheiros = () => [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')];

async function entrar() {
  await abrir("/admin", bd.cliente);
  await screen.findByText("Projeto guia");
}

beforeEach(() => {
  bd = criarSupabase({ projects: lista(), settings: [], messages: [{ id: 1, name: "A", email: "a@test.pt", subject: "Teste", message: "corpo", created_at: "2026-01-01", read: false }] }, { user: "diogo" });
});

describe("sessão", () => {
  it("sem sessão pede credenciais e recusa as erradas", async () => {
    bd = criarSupabase({ projects: lista() });
    await abrir("/admin", bd.cliente);
    mudar(await screen.findByLabelText("email"), "a@a.pt");
    mudar(screen.getByLabelText("password"), "errada");
    clicar("entrar");
    expect(await screen.findByText("Email ou password incorretos.")).toBeVisible();
    expect(screen.queryByText("Projeto guia")).toBeNull();
    mudar(screen.getByLabelText("password"), "certa");
    clicar("entrar");
    expect(await screen.findByText("Projeto guia")).toBeVisible();
    clicar("terminar sessão");
    expect(await screen.findByLabelText("password")).toBeVisible();
  });

  it("sem base de dados entra com a password local", async () => {
    // SHA-256 de "teste"
    vi.stubEnv("VITE_ADMIN_EMAIL", "a@a.pt");
    vi.stubEnv("VITE_ADMIN_PASSWORD_HASH", "46070d4bf934fb0d4b06d9e2c46e346944e322444900a435d7d9a95e6d7435f5");
    await abrir("/admin");
    mudar(await screen.findByLabelText("email"), "A@a.pt");
    mudar(screen.getByLabelText("password"), "outra");
    clicar("entrar");
    expect(await screen.findByText("Email ou password incorretos.")).toBeVisible();
    mudar(screen.getByLabelText("password"), "teste");
    clicar("entrar");
    expect(await screen.findByText(/Modo local — sem base de dados/)).toBeVisible();
    clicar("estatísticas");
    expect(screen.getByText(/as estatísticas precisam da base de dados/)).toBeVisible();
    clicar("terminar sessão");
    expect(screen.getByLabelText("password")).toBeVisible();
    expect(sessionStorage.getItem("diogo-admin-session")).toBeNull();
  });

  it("sem credenciais configuradas ninguém entra", async () => {
    vi.stubEnv("VITE_ADMIN_EMAIL", "");
    vi.stubEnv("VITE_ADMIN_PASSWORD_HASH", "");
    await abrir("/admin");
    await screen.findByLabelText("email");
    clicar("entrar");
    expect(await screen.findByText("O admin não está configurado nesta instalação.")).toBeVisible();
  });

  it("não aparece dentro de uma página alheia", async () => {
    const topo = vi.spyOn(window, "self", "get").mockReturnValue({} as Window & typeof globalThis);
    await abrir("/admin", bd.cliente);
    await act(async () => {});
    expect(screen.queryByText("Projeto guia")).toBeNull();
    topo.mockRestore();
  });
});

describe("lista de projetos", () => {
  beforeEach(entrar);

  it("mostra o estado da base de dados e as contagens", async () => {
    expect(await screen.findByText(/ligada/)).toBeVisible();
    expect(screen.getByText("4 projetos · 1 mensagem")).toBeVisible();
    expect(screen.getByRole("heading", { name: /4 projetos.*1 oculto/ })).toBeVisible();
  });

  it("filtra por título, por tag e por visibilidade", () => {
    escreverEm(/procurar/, "embeb");
    expect(screen.queryByText("Projeto guia")).toBeNull();
    escreverEm(/procurar/, "react");
    expect(screen.getByText("Projeto guia")).toBeVisible();
    escreverEm(/procurar/, "zzz");
    clicar("limpar filtro");
    fireEvent.click(screen.getByText("a mostrar ocultos"));
    expect(screen.queryByText("Projeto oculto")).toBeNull();
    expect(screen.getByText("Projeto video")).toBeVisible();
  });

  it("publica e oculta", async () => {
    naLinha("Projeto oculto", "publicar");
    expect(await screen.findByText(/agora publicado/)).toBeVisible();
    expect(guardado("oculto").status).toBe("published");
    naLinha("Projeto guia", "ocultar");
    expect(await screen.findByText(/agora oculto/)).toBeVisible();
    expect(guardado("guia").status).toBe("hidden");
  });

  it("reordena, sem passar dos limites", async () => {
    expect(within(linha("Projeto guia")).getByTitle("subir na grelha")).toBeDisabled();
    expect(within(linha("Projeto oculto")).getByTitle("descer na grelha")).toBeDisabled();
    naLinha("Projeto guia", "descer na grelha");
    await waitFor(() => expect(ordem()).toEqual(["embebido", "guia", "video", "oculto"]));
    naLinha("Projeto video", "subir na grelha");
    await waitFor(() => expect(bd.tabelas.projects.every((p) => p.position !== undefined)).toBe(true));
  });

  it("só apaga depois de confirmar", async () => {
    const lixo = within(linha("Projeto video")).getByTitle("eliminar");
    fireEvent.mouseEnter(linha("Projeto video"));
    fireEvent.mouseEnter(lixo);
    expect(lixo.style.color).toBe("var(--danger)");
    fireEvent.mouseLeave(lixo);
    fireEvent.mouseLeave(linha("Projeto video"));
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    fireEvent.click(lixo);
    expect(guardado("video")).toBeDefined();
    fireEvent.click(lixo);
    expect(await screen.findByText(/Eliminado/)).toBeVisible();
    expect(guardado("video")).toBeUndefined();
  });

  it("avisa quando a base de dados recusa", async () => {
    bd.falhas.add("upsert:projects").add("delete:projects");
    naLinha("Projeto guia", "ocultar");
    expect(await screen.findByText(/Não foi possível alterar/)).toBeVisible();
    naLinha("Projeto guia", "descer na grelha");
    expect(await screen.findByText(/Não foi possível reordenar/)).toBeVisible();
    naLinha("Projeto guia", "eliminar");
    expect(await screen.findByText(/Não foi possível eliminar/)).toBeVisible();
    expect(guardado("guia").status).toBe("published");
  });

  it("sair volta ao site", () => {
    const item = screen.getByRole("button", { name: "cv" });
    fireEvent.mouseEnter(item);
    expect(item.style.background).toBe("var(--bg-2)");
    fireEvent.mouseLeave(item);
    clicar("sair");
    expect(endereco()).toBe("/");
  });
});

describe("formulário", () => {
  beforeEach(entrar);

  it("cria um projeto oculto com todos os campos, nas duas línguas", async () => {
    clicar("novo projeto");
    clicar("criar como rascunho");
    expect(bd.tabelas.projects).toHaveLength(4);

    escreverEm("Deep Sea Mining", "Meu Projeto");
    escreverEm("2026", "2027");
    escreverEm("meu-projeto", "novo-slug");
    escreverEm("Solo · Trabalho universitário", "Grupo");
    escreverEm(/Programação Avançada/, "Sistemas · ISEC");
    escreverEm(/Mergulha, recolhe/, "Frase");
    mudar(screen.getByLabelText(/^resumo/), "Resumo PT");
    escreverEm("Java, JavaFX, MVC", "Go, SQL");
    escreverEm(/github\.com\/DiogoFSP/, "https://github.com/DiogoFSP/novo");
    escreverEm("https://… (opcional)", "https://demo.example");
    escreverEm(/Diogo Pinto, Rafael/, "Diogo Pinto, Ana");
    fireEvent.click(screen.getByText("largo", { selector: "button *" }));
    mudar(document.querySelector('input[type="color"]')!, "#112233");
    mudar(seccao("aparência do cartão").getAllByDisplayValue("#112233")[1], "#445566");

    const metricas = seccao("métricas do cartão");
    for (const b of metricas.queryAllByTitle("remover")) fireEvent.click(b);
    while (metricas.queryAllByTitle("remover").length) fireEvent.click(metricas.getAllByTitle("remover")[0]);
    fireEvent.click(metricas.getByText(/adicionar métrica/));
    escreverEm(/^rótulo/, "nota");
    escreverEm(/^valor/, "20");
    fireEvent.click(metricas.getByText(/adicionar métrica/));
    fireEvent.click(metricas.getAllByTitle("remover")[1]);

    const historia = seccao("história — página do projeto");
    while (historia.queryAllByTitle("remover passo").length) fireEvent.click(historia.getAllByTitle("remover passo")[0]);
    fireEvent.click(historia.getByText(/adicionar passo/));
    escreverEm(/^etiqueta \(ex/, "desafio");
    escreverEm("título do passo", "Começo");
    escreverEm("texto do passo", "Era uma vez");

    const feito = seccao("como está feito — página do projeto");
    while (feito.queryAllByTitle("remover ponto").length) fireEvent.click(feito.getAllByTitle("remover ponto")[0]);
    fireEvent.click(feito.getByText(/adicionar ponto/));
    escreverEm(/Máquina de estados/, "Camadas");
    escreverEm("descrição", "Três");

    fireEvent.click(screen.getByText("english"));
    escreverEm("Resumo PT", "Summary EN");
    clicar("criar como rascunho");

    expect(await screen.findByText(/Criado “Meu Projeto” · oculto/)).toBeVisible();
    expect(guardado("novo-slug")).toMatchObject({
      title: "Meu Projeto", year: "2027", status: "hidden", featured: "wide", accent: "#445566",
      summary: { pt: "Resumo PT", en: "Summary EN" }, tags: ["Go", "SQL"], team: ["Diogo Pinto", "Ana"],
      github: "https://github.com/DiogoFSP/novo", demo: "https://demo.example",
    });
    const p = guardado("novo-slug");
    expect([p.metrics.length, p.story?.length, p.build?.length]).toEqual([1, 1, 1]);
  });

  it("recusa um slug repetido e conta quando a gravação falha", async () => {
    clicar("novo projeto");
    escreverEm("Deep Sea Mining", "guia");
    fireEvent.click(screen.getByText("Publicado"));
    clicar("criar e publicar");
    expect(await screen.findByText(/Já existe um projeto com o slug/)).toBeVisible();
    escreverEm("Deep Sea Mining", "Outro");
    bd.falhas.add("upsert:projects");
    clicar("criar e publicar");
    expect(await screen.findByText(/Não foi possível guardar/)).toBeVisible();
    expect(bd.tabelas.projects).toHaveLength(4);
  });

  it("editar e guardar volta à lista", async () => {
    fireEvent.click(linha("Projeto guia"));
    escreverEm("Deep Sea Mining", "Guia novo");
    clicar("guardar alterações");
    expect(await screen.findByText("Guardado “Guia novo”")).toBeVisible();
    expect(guardado("guia")).toMatchObject({ title: "Guia novo", team: ["Diogo Pinto", "Ana"] });
  });

  it("avisa antes de perder alterações", () => {
    naLinha("Projeto guia", "editar");
    escreverEm("Deep Sea Mining", "Rascunho");
    const fechar = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(fechar);
    expect(fechar.defaultPrevented).toBe(true);
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    clicar("cancelar");
    expect(screen.getByDisplayValue("Rascunho")).toBeVisible();
    clicar("cancelar");
    expect(screen.getByText("Projeto guia")).toBeVisible();
    expect(guardado("guia").title).toBe("Projeto guia");
  });

  it("edita o guia de execução passo a passo", async () => {
    naLinha("Projeto guia", "editar");
    const demo = seccao("página de demo");
    fireEvent.click(demo.getAllByTitle("descer")[0]);
    fireEvent.click(demo.getAllByTitle("subir")[1]);
    fireEvent.click(demo.getAllByTitle("descer")[0]);
    mudar(demo.getByDisplayValue("Como executar"), "Correr isto");
    mudar(demo.getByDisplayValue("Introdução"), "Nova intro");
    mudar(demo.getByDisplayValue("Instalar"), "Preparar");
    mudar(demo.getByDisplayValue("Dependências"), "Tudo");
    mudar(demo.getAllByDisplayValue("bash")[0], "zsh");
    mudar(demo.getByDisplayValue("npm start"), "npm run dev");
    mudar(demo.getByDisplayValue("main.c"), "app.c");
    mudar(demo.getByDisplayValue("int main(void)"), "int x;");
    fireEvent.click(demo.getAllByText("bloco de comandos")[1]);
    fireEvent.click(demo.getAllByTitle("remover bloco")[2]);
    fireEvent.click(demo.getByText("passo"));
    fireEvent.click(demo.getAllByTitle("remover passo")[2]);
    clicar("guardar alterações");
    await screen.findByText(/^Guardado/);
    const config = guardado("guia").demo_config!;
    expect(config).toMatchObject({ tipo: "guia", titulo: { pt: "Correr isto", en: "How to run" } });
    expect(JSON.stringify(config)).toMatch(/zsh.*npm run dev.*Preparar.*app\.c/);
  });

  it("edita uma demo embebida e permite tirá-la", async () => {
    naLinha("Projeto embebido", "editar");
    escreverEm("https://…", "https://outra.example");
    escreverEm("/videos/….mp4", "/videos/x.mp4");
    escreverEm("JOGAR NO BROWSER", "VER");
    clicar("guardar alterações");
    await screen.findByText(/^Guardado/);
    expect(guardado("embebido").demo_config).toMatchObject({ url: "https://outra.example", video: "/videos/x.mp4" });
    naLinha("Projeto embebido", "editar");
    fireEvent.click(screen.getByText("sem página /demo"));
    clicar("guardar alterações");
    await waitFor(() => expect(guardado("embebido").demo_config).toBeNull());
  });

  it("carrega a miniatura, ou explica porque não", async () => {
    naLinha("Projeto guia", "editar");
    escolher(ficheiros()[0]);
    escolher(ficheiros()[0], png("grande.png", 5 * 1024 * 1024));
    expect(await screen.findByText("Máximo 4 MB.")).toBeVisible();
    bd.falhas.add("upload");
    escolher(ficheiros()[0], png());
    expect(await screen.findByText("Não foi possível carregar: bucket fechado")).toBeVisible();
    bd.falhas.clear();
    escolher(ficheiros()[0], png());
    fireEvent.click(await screen.findByText(/volta à ilustração em código/));
    expect(screen.queryByText(/volta à ilustração em código/)).toBeNull();
  });

  it("aceita código SVG colado", async () => {
    naLinha("Projeto guia", "editar");
    clicar("colar código SVG");
    escreverEm(/^<svg/, "olá");
    clicar("usar este SVG");
    expect(await screen.findByText("O código tem de começar por <svg.")).toBeVisible();
    escreverEm(/^<svg/, "<svg></svg>");
    clicar("usar este SVG");
    expect(await screen.findByRole("button", { name: "colar código SVG" })).toBeVisible();
    expect(bd.upload.mock.calls[0][0]).toMatch(/\.svg$/);
  });

  it("gere a galeria", async () => {
    naLinha("Projeto guia", "editar");
    const galeria = seccao("galeria — página do projeto");
    fireEvent.click(galeria.getAllByTitle("mover para a frente")[0]);
    fireEvent.click(galeria.getAllByTitle("mover para trás")[1]);
    fireEvent.click(galeria.getAllByTitle("mover para a frente")[0]);
    fireEvent.click(galeria.getAllByTitle("remover")[0]);
    escolher(ficheiros()[1]);
    escolher(ficheiros()[1], png("g.png", 5 * 1024 * 1024));
    expect(await screen.findByText("Máximo 4 MB por imagem.")).toBeVisible();
    bd.falhas.add("upload");
    escolher(ficheiros()[1], png());
    expect(await screen.findByText(/confirmar a migração da galeria/)).toBeVisible();
    bd.falhas.clear();
    escolher(ficheiros()[1], png());
    await waitFor(() => expect(galeria.getAllByRole("img")).toHaveLength(2));
    clicar("guardar alterações");
    await screen.findByText(/^Guardado/);
    expect(guardado("guia").gallery).toEqual(["https://bd.example/1.png", expect.stringMatching(/guia-galeria-\d+\.png$/)]);
  });
});

describe("pré-visualização editável", () => {
  const texto = (nome: string, valor: string) => screen.getAllByRole("textbox", { name: nome }).find((e) => e.textContent === valor)!;
  const reescrever = (el: HTMLElement, valor: string) => { el.textContent = valor; fireEvent.input(el); };
  const estado = () => screen.getByRole("status").textContent;

  async function abrirPreview(titulo = "Projeto guia") {
    await entrar();
    naLinha(titulo, "pré-visualizar e editar na página");
  }

  it("escreve-se na própria página e guarda-se com Ctrl+S sem sair", async () => {
    await abrirPreview();
    expect(estado()).toBe("tudo guardado");
    const titulo = texto("título", "Projeto guia");
    reescrever(titulo, "Nome\n novo");
    fireEvent.keyDown(titulo, { key: "Enter" });
    expect(estado()).toBe("alterações por guardar");
    fireEvent.keyDown(window, { key: "s", ctrlKey: true });
    await waitFor(() => expect(estado()).toBe("tudo guardado"));
    expect(guardado("guia").title).toBe("Nome novo");
  });

  it("em inglês só muda o inglês", async () => {
    await abrirPreview();
    clicar("EN");
    reescrever(texto("resumo do projeto", "Summary"), "New summary");
    clicar("guardar");
    await waitFor(() => expect(guardado("guia").summary).toEqual({ pt: "Resumo", en: "New summary" }));
  });

  it("junta e remove partes, muda a cor e a visibilidade", async () => {
    await abrirPreview();
    clicar("tag");
    reescrever(screen.getAllByRole("textbox", { name: "tag" }).at(-1)!, "Nova");
    clicar("pessoa");
    fireEvent.click(screen.getAllByRole("button", { name: "remover pessoa" }).at(-1)!);
    fireEvent.click(screen.getAllByRole("button", { name: "remover imagem" })[0]);
    mudar(screen.getByLabelText("cor de destaque"), "#010203");
    clicar("publicado");
    clicar("guardar");
    await waitFor(() => expect(guardado("guia")).toMatchObject({
      tags: ["React", "Vite", "CSS", "SQL", "Nova"], team: ["Diogo Pinto", "Ana"],
      gallery: ["https://bd.example/2.png"], accent: "#010203", status: "hidden",
    }));
  });

  it("troca imagens na página", async () => {
    await abrirPreview();
    const [capa, galeria] = ficheiros();
    escolher(capa);
    escolher(capa, png());
    await waitFor(() => expect(bd.upload).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(galeria).toBeEnabled());
    escolher(galeria, png());
    await waitFor(() => expect(bd.upload).toHaveBeenCalledTimes(2));
    clicar("guardar");
    await waitFor(() => expect(guardado("guia").gallery).toHaveLength(3));
    expect(guardado("guia").image).toMatch(/guia-\d+\.png$/);
  });

  it("os links não saem do editor, mas trocam entre página e demo", async () => {
    await abrirPreview();
    fireEvent.click(screen.getByRole("link", { name: "código no GitHub" }));
    fireEvent.click(screen.getByRole("link", { name: "ver demo" }));
    expect(texto("comandos", "npm install")).toBeVisible();
    reescrever(texto("comandos", "npm install"), "npm ci\nnpm test");
    fireEvent.click(screen.getByRole("link", { name: "voltar ao projeto" }));
    expect(texto("título", "Projeto guia")).toBeVisible();
    expect(endereco()).toBe("/admin");
    clicar("guardar");
    await waitFor(() => expect(JSON.stringify(guardado("guia").demo_config)).toContain("npm ci\\nnpm test"));
  });

  it("mostra o cartão e volta ao formulário ou à lista", async () => {
    await abrirPreview("Projeto embebido");
    clicar("cartão");
    expect(screen.getByText(/O cartão alto mostra o resumo/)).toBeVisible();
    clicar("demo");
    expect(screen.getByTitle("Projeto embebido — Demo")).toBeVisible();
    clicar("formulário");
    clicar("pré-visualizar");
    clicar("voltar aos projetos");
    expect(screen.getByText("Projeto video")).toBeVisible();
  });
});

describe("outras áreas do admin", () => {
  beforeEach(entrar);
  const valor = (chave: string) => bd.tabelas.settings.find((s) => s.key === chave)?.value as string | undefined;

  it("carrega, substitui e remove o CV", async () => {
    clicar("cv");
    await waitFor(() => expect(screen.getAllByText("sem CV")).toHaveLength(2));
    const pdf = (tamanho = 3) => { const f = new File(["%PDF"], "cv.pdf", { type: "application/pdf" }); Object.defineProperty(f, "size", { value: tamanho }); return f; };
    escolher(ficheiros()[0]);
    escolher(ficheiros()[0], png());
    expect(screen.getByText("O CV tem de ser um PDF.")).toBeVisible();
    escolher(ficheiros()[0], pdf(9 * 1024 * 1024));
    expect(screen.getByText("Máximo 8 MB.")).toBeVisible();
    bd.falhas.add("upload");
    escolher(ficheiros()[0], pdf());
    expect(await screen.findByText(/confirmar a migração do CV/)).toBeVisible();
    bd.falhas.clear();
    escolher(ficheiros()[0], pdf());
    expect(await screen.findByText("carregado")).toBeVisible();
    expect(valor("cv_url_pt")).toMatch(/cv-pt-\d+\.pdf$/);

    vi.mocked(window.confirm).mockReturnValueOnce(false);
    clicar("remover");
    expect(valor("cv_url_pt")).toBeDefined();
    bd.falhas.add("delete:settings");
    clicar("remover");
    expect(await screen.findByText(/Não foi possível remover/)).toBeVisible();
    bd.falhas.clear();
    clicar("remover");
    await waitFor(() => expect(screen.getAllByText("sem CV")).toHaveLength(2));
  });

  it("edita o percurso", async () => {
    clicar("percurso");
    await screen.findByRole("heading", { name: "Percurso" });
    while (screen.queryAllByTitle("remover").length) fireEvent.click(screen.getAllByTitle("remover")[0]);
    clicar("marco");
    clicar("marco");
    const campos = () => [...document.querySelectorAll<HTMLInputElement>(".admin-main input")];
    ["2030", "Mestrado", "ISEC"].forEach((v, i) => mudar(campos()[i], v));
    clicar("english");
    mudar(campos()[1], "Master's");
    bd.falhas.add("upsert:settings");
    clicar("guardar");
    expect(await screen.findByText(/Não foi possível guardar/)).toBeVisible();
    bd.falhas.clear();
    clicar("guardar");
    expect(await screen.findByText("guardado")).toBeVisible();
    // o segundo marco ficou vazio e não é gravado
    expect(JSON.parse(valor("percurso")!)).toEqual([{ ano: "2030", titulo: { pt: "Mestrado", en: "Master's" }, detalhe: "ISEC" }]);
  });

  it("edita todas as secções da página sobre", async () => {
    clicar("sobre");
    await screen.findByRole("heading", { name: "Página sobre" });
    const bloco = (nome: string) => within(screen.getByRole("heading", { name: nome }).closest("section")!);
    const caixas = (nome: string) => bloco(nome).getAllByRole<HTMLInputElement>("textbox");
    const recomecar = (nome: string, adicionar: string, valores: string[]) => {
      while (bloco(nome).queryAllByTitle("remover").length) fireEvent.click(bloco(nome).getAllByTitle("remover")[0]);
      fireEvent.click(bloco(nome).getByRole("button", { name: adicionar }));
      valores.forEach((v, i) => mudar(caixas(nome)[i], v));
    };
    mudar(caixas("Entrada")[0], "Entrada nova");
    recomecar("Bio", "parágrafo", ["Bio nova"]);
    recomecar("Disponível para", "linha", ["Estágio"]);
    recomecar("Em resumo", "linha", ["cidade", "Coimbra"]);
    recomecar("Competências", "grupo", ["web", "React, Vite"]);
    recomecar("Experiência", "entrada", ["Empresa", "Programador", "2025", "Fiz coisas"]);
    fireEvent.click(bloco("Experiência").getByRole("button", { name: "ponto" }));
    fireEvent.click(bloco("Experiência").getAllByTitle("remover").at(-1)!);
    recomecar("Formação", "curso", ["Licenciatura", "18/20", "ISEC", "2027"]);
    clicar("english");
    mudar(caixas("Entrada")[0], "New intro");

    bd.falhas.add("upsert:settings");
    clicar("guardar");
    expect(await screen.findByText(/Não foi possível guardar/)).toBeVisible();
    bd.falhas.clear();
    clicar("guardar");
    expect(await screen.findByText("guardado")).toBeVisible();
    expect(JSON.parse(valor("sobre")!)).toMatchObject({
      intro: { pt: "Entrada nova", en: "New intro" }, bio: ["Bio nova"], disponivel: ["Estágio"],
      resumo: [{ rotulo: "cidade", valor: "Coimbra" }], competencias: [{ rotulo: "web", itens: ["React", "Vite"] }],
      experiencia: [{ empresa: "Empresa", pontos: ["Fiz coisas"] }], formacao: [{ curso: "Licenciatura", nota: "18/20" }],
    });
    mudar(caixas("Entrada")[0], "Asneira");
    clicar("descartar alterações");
    expect(caixas("Entrada")[0]).toHaveValue("New intro");
  });

  it("conta as visitas e filtra por dia", async () => {
    const ha = (dias: number) => new Date(Date.now() - dias * 86400000).toISOString();
    bd.tabelas.page_views = [
      { path: "/", created_at: ha(0) }, { path: "/", created_at: ha(0) }, { path: "/sobre", created_at: ha(3) }, { path: "/velha", created_at: ha(90) },
    ];
    clicar("estatísticas");
    expect(await screen.findByText("/ (início)")).toBeVisible();
    const numero = (nome: string) => screen.getByText(nome).nextElementSibling?.textContent;
    expect([numero("hoje"), numero("últimos 7 dias"), numero("desde sempre")]).toEqual(["2", "3", "4"]);
    fireEvent.click(screen.getByTitle(/^1 visita ·/));
    expect(screen.queryByText("/ (início)")).toBeNull();
    expect(screen.getByText("/sobre")).toBeVisible();
    fireEvent.click(screen.getByText(/ver todos/));
    const barraVazia = screen.getAllByTitle(/^0 visitas ·/)[0];
    fireEvent.click(barraVazia);
    expect(screen.getByText("Sem visitas registadas neste dia.")).toBeVisible();
    fireEvent.click(barraVazia);
    fireEvent.click(barraVazia.parentElement!.nextElementSibling!.firstElementChild!);
    expect(screen.getByText(/^filtro:/)).toBeVisible();
    bd.falhas.add("select:page_views");
    clicar("atualizar");
    expect(await screen.findByText(/Sem acesso às visitas/)).toBeVisible();
  });

  it("abre o inbox e lê uma mensagem", async () => {
    clicar("mensagens");
    expect(await screen.findByText("1 mensagem")).toBeVisible();
    fireEvent.click(screen.getByText("A"));
    await waitFor(() => expect(bd.tabelas.messages[0].read).toBe(true));
    expect(screen.getByText("corpo")).toBeVisible();
    expect(screen.getByText("Teste")).toBeVisible();
  });
});
