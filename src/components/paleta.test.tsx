// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { criarSupabase } from "../testes/falsoSupabase";
import { abrir, endereco, lista } from "../testes/montar";

const CVS = [
  { key: "cv_url_pt", value: "https://bd.example/pt.pdf" },
  { key: "cv_url_en", value: "https://bd.example/en.pdf" },
];
const caixa = () => screen.getByPlaceholderText("escreve um comando ou pesquisa…");
const tecla = (key: string, extra = {}) => fireEvent.keyDown(caixa(), { key, ...extra });
const procurar = (texto: string) => fireEvent.change(caixa(), { target: { value: texto } });
const alternar = () => fireEvent.keyDown(window, { key: "k", ctrlKey: true });

async function abrirPaleta(caminho = "/sobre", settings = CVS) {
  await abrir(caminho, criarSupabase({ projects: lista(), settings: structuredClone(settings) }).cliente);
  alternar();
  await screen.findByText("abrir · Projeto guia");
}

describe("paleta de comandos", () => {
  it("abre e fecha com Ctrl+K, Esc e clique fora, e trava o scroll por trás", async () => {
    await abrirPaleta();
    expect(document.documentElement.style.overflow).toBe("hidden");
    alternar();
    expect(document.documentElement.style.overflow).toBe("");
    alternar();
    tecla("Escape");
    expect(screen.queryByPlaceholderText(/escreve um comando/)).toBeNull();
    fireEvent.click(screen.getByTitle("Ctrl+K"));
    fireEvent.click(caixa());
    fireEvent.click(document.querySelector<HTMLElement>('[style*="z-index: 400"]')!);
    expect(screen.queryByPlaceholderText(/escreve um comando/)).toBeNull();
  });

  it("não mostra projetos ocultos", async () => {
    await abrirPaleta();
    expect(screen.queryByText("abrir · Projeto oculto")).toBeNull();
  });

  it("pesquisa sem ligar a acentos e abre com Enter", async () => {
    await abrirPaleta();
    procurar("formulario");
    expect(screen.queryByText("abrir · Projeto guia")).toBeNull();
    tecla("Enter");
    expect(endereco()).toBe("/contacto");
  });

  it("as setas escolhem a linha", async () => {
    await abrirPaleta();
    procurar("projeto");
    tecla("ArrowDown");
    tecla("ArrowDown");
    tecla("ArrowUp");
    tecla("Enter");
    expect(endereco()).toBe("/projeto/embebido");
  });

  it("Ctrl+Enter abre em separador novo", async () => {
    await abrirPaleta();
    procurar("projeto guia");
    tecla("Enter", { ctrlKey: true });
    expect(window.open).toHaveBeenCalledWith("/projeto/guia", "_blank", "noopener,noreferrer");
    expect(endereco()).toBe("/sobre");
    alternar();
    procurar("github");
    tecla("Enter", { ctrlKey: true });
    expect(window.open).toHaveBeenLastCalledWith("https://github.com/DiogoFSP", "_blank", "noopener,noreferrer");
  });

  it.each([
    ["ir para · sobre", () => expect(endereco()).toBe("/sobre")],
    ["abrir admin", () => expect(endereco()).toBe("/admin")],
    ["mudar para modo claro", () => expect(document.documentElement).toHaveAttribute("data-theme", "light")],
    ["switch to English", () => expect(document.documentElement.lang).toBe("en")],
    ["descarregar CV · inglês", () => expect(window.open).toHaveBeenCalledWith(expect.stringContaining("en.pdf"), "_blank", "noopener,noreferrer")],
    ["GitHub", () => expect(window.open).toHaveBeenCalledWith("https://github.com/DiogoFSP", "_blank", "noopener")],
    ["LinkedIn", () => expect(window.open).toHaveBeenCalledWith(expect.stringContaining("linkedin.com"), "_blank", "noopener")],
  ])("%s", async (nome, confirmar) => {
    await abrirPaleta("/contacto");
    const linha = screen.getAllByText(nome).at(-1)!;
    fireEvent.mouseMove(linha);
    fireEvent.click(linha);
    confirmar();
  });

  it("ir para os trabalhos, de outra página e da inicial", async () => {
    await abrirPaleta();
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    fireEvent.click(screen.getByText("ir para · trabalhos"));
    expect(endereco()).toBe("/");
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled());
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    alternar();
    fireEvent.click(screen.getByText("ir para · trabalhos"));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});

describe("terminal", () => {
  const linha = () => document.querySelector<HTMLInputElement>('input[type="text"], input')!;
  const escrever = (texto: string) => fireEvent.change(linha(), { target: { value: texto } });
  const teclar = (key: string, extra = {}) => fireEvent.keyDown(linha(), { key, ...extra });
  const correr = (texto: string) => { escrever(texto); teclar("Enter"); };
  const ecra = () => document.body.textContent;

  async function abrirTerminal(palavra = "sudo", settings = CVS) {
    await abrirPaleta("/sobre", settings);
    procurar(palavra);
    tecla("Enter");
    await screen.findByText(/Sessão iniciada/);
  }

  beforeEach(() => { vi.stubGlobal("open", vi.fn(() => window)); });

  it("a piada do sudo só aparece a quem escreve sudo", async () => {
    await abrirTerminal("terminal");
    expect(ecra()).toContain("Sessão iniciada em diogodev.pt.");
    correr("sudo rm -rf /");
    expect(ecra()).toContain("nada foi apagado");
  });

  it.each([
    ["help", "lista os projetos"],
    ["whoami", "Estudante de Engenharia Informática"],
    ["ls", "3 projetos"],
    ["cat guia", "tags: React, Vite, CSS, SQL"],
    ["cat", "falta o nome"],
    ["cat nada", "não existe nenhum projeto 'nada'"],
    ["open", "falta o nome"],
    ["open nada", "não existe nenhum projeto 'nada'"],
    ["cv en", "a descarregar o currículo (inglês)"],
    ["cv fr", "não há currículo em 'fr'"],
    ["theme light", "tema: light"],
    ["theme", "tema: light"],
    ["lang en", "language: english"],
    ["neofetch", "escola: ISEC"],
    ["coffee", "418"],
    ["xpto", "xpto: comando não encontrado"],
  ])("%s", async (comando, resposta) => {
    await abrirTerminal();
    correr(comando);
    expect(ecra()).toContain(resposta);
  });

  it("sem CV carregado avisa", async () => {
    await abrirTerminal("cmd", []);
    correr("cv");
    expect(ecra()).toContain("não há currículo carregado");
  });

  it("open abre a página do projeto e fecha o terminal", async () => {
    await abrirTerminal();
    correr("open guia");
    await waitFor(() => expect(endereco()).toBe("/projeto/guia"));
  });

  it("Tab completa comandos e projetos, ou mostra as hipóteses", async () => {
    await abrirTerminal();
    teclar("Tab");
    escrever("who");
    teclar("Tab");
    expect(linha().value).toBe("whoami ");
    escrever("cat gu");
    teclar("Tab");
    expect(linha().value).toBe("cat guia ");
    escrever("c");
    teclar("Tab");
    expect(ecra()).toContain("cat   cv   clear");
  });

  it("as setas percorrem o histórico", async () => {
    await abrirTerminal();
    teclar("ArrowUp");
    expect(linha().value).toBe("");
    correr("ls");
    correr("whoami");
    teclar("ArrowUp");
    teclar("ArrowUp");
    expect(linha().value).toBe("ls");
    teclar("ArrowDown");
    expect(linha().value).toBe("whoami");
    teclar("ArrowDown");
    expect(linha().value).toBe("");
  });

  it("limpa com clear e Ctrl+L, e sai com exit ou Esc", async () => {
    await abrirTerminal();
    correr("clear");
    expect(ecra()).not.toContain("Sessão iniciada");
    correr("whoami");
    teclar("l", { ctrlKey: true });
    expect(ecra()).not.toContain("Diogo Pinto\n");
    correr("");
    correr("exit");
    expect(screen.queryByText("diogo@diogodev:~$")).toBeNull();
    alternar();
    procurar("cmd");
    tecla("Enter");
    teclar("Escape");
    expect(document.documentElement.style.overflow).toBe("");
  });
});
