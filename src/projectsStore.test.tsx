// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarSupabase } from "./testes/falsoSupabase";
import { comSupabase, lista, projeto } from "./testes/montar";

type Loja = typeof import("./projectsStore");
let loja: Loja;

describe("sem base de dados (localStorage)", () => {
  beforeEach(async () => {
    await comSupabase(null);
    loja = await import("./projectsStore");
  });

  const guardados = () => JSON.parse(localStorage.getItem("diogo-projects") ?? "[]") as { id: string; title: string; position?: number }[];

  it("começa com os projetos de exemplo", async () => {
    const { result } = renderHook(() => loja.useProjects());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.projects.map((p) => p.id)).toContain("deepsea");
  });

  it("cria no início, atualiza no lugar, reordena e apaga", async () => {
    await loja.upsertProject(projeto({ id: "a" }));
    expect(guardados()[0].id).toBe("a");
    const total = guardados().length;
    await loja.upsertProject(projeto({ id: "a", title: "Novo nome" }));
    expect(guardados()).toHaveLength(total);
    expect(guardados()[0].title).toBe("Novo nome");
    await loja.saveProjectOrder([projeto({ id: "b" }), projeto({ id: "a" })]);
    expect(guardados().map((p) => [p.id, p.position])).toEqual([["b", 0], ["a", 1]]);
    await loja.deleteProject("b");
    expect(guardados().map((p) => p.id)).toEqual(["a"]);
  });

  it("dados estragados no browser não partem o site", async () => {
    localStorage.setItem("diogo-projects", "{");
    localStorage.setItem("diogo-settings", "{");
    localStorage.setItem("diogo-messages", "{");
    const { result } = renderHook(() => ({ p: loja.useProjects(), s: loja.useSetting("percurso") }));
    await waitFor(() => expect(result.current.p.projects.length).toBeGreaterThan(0));
    expect(result.current.s.value).toBeNull();
    expect(await loja.fetchMessages()).toEqual([]);
  });

  it("grava, relê e apaga definições", async () => {
    await loja.setSetting("cor", "azul");
    const { result } = renderHook(() => loja.useSetting("cor"));
    await waitFor(() => expect(result.current.value).toBe("azul"));
    await loja.setSetting("cor", null);
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.value).toBeNull());
  });

  it("guarda mensagens por ler, a mais recente primeiro", async () => {
    await loja.addMessage({ name: "A", email: "a@a.pt", subject: "1", message: "x" });
    await loja.addMessage({ name: "B", email: "b@b.pt", subject: "2", message: "y" });
    expect((await loja.fetchMessages()).map((m) => [m.name, m.read])).toEqual([["B", false], ["A", false]]);
  });

  it("marca como lida, desmarca e apaga mensagens", async () => {
    await loja.addMessage({ name: "A", email: "a@a.pt", subject: "1", message: "x" });
    const msgs = await loja.fetchMessages();
    const id = msgs[0].id;
    expect(msgs[0].read).toBe(false);
    await loja.markMessageRead(id);
    expect((await loja.fetchMessages())[0].read).toBe(true);
    await loja.markMessageRead(id, false);
    expect((await loja.fetchMessages())[0].read).toBe(false);
    await loja.deleteMessage(id);
    expect(await loja.fetchMessages()).toEqual([]);
  });

  it("não há estatísticas, uploads nem confirmações", async () => {
    await loja.recordPageView("/");
    loja.sendConfirmation({ email: "a@a.pt", message: "x" });
    expect(await loja.fetchPageViews(7)).toEqual([]);
    expect(await loja.fetchTotalViews()).toBe(0);
    await expect(loja.uploadThumb(new File([], "a.png"), "a")).rejects.toThrow("requer Supabase");
  });
});

describe("com Supabase", () => {
  let bd: ReturnType<typeof criarSupabase>;
  beforeEach(async () => {
    bd = criarSupabase({ projects: lista().reverse(), settings: [{ key: "cor", value: "azul" }] });
    await comSupabase(bd.cliente);
    loja = await import("./projectsStore");
  });
  afterEach(() => vi.restoreAllMocks());

  it("lê os projetos pela ordem definida no admin", async () => {
    const { result } = renderHook(() => loja.useProjects());
    await waitFor(() => expect(result.current.projects.map((p) => p.id)).toEqual(["guia", "embebido", "video", "oculto"]));
  });

  it("se a base de dados falhar mostra os projetos de exemplo", async () => {
    bd.falhas.add("select:projects");
    const { result } = renderHook(() => loja.useProjects());
    await waitFor(() => expect(result.current.projects.map((p) => p.id)).toContain("deepsea"));
  });

  it("grava, reordena e apaga", async () => {
    await loja.upsertProject(projeto({ id: "novo" }));
    expect(bd.tabelas.projects).toHaveLength(5);
    await loja.saveProjectOrder([projeto({ id: "video" }), projeto({ id: "guia" })]);
    expect(bd.tabelas.projects.find((p) => p.id === "guia")?.position).toBe(1);
    await loja.deleteProject("novo");
    expect(bd.tabelas.projects.some((p) => p.id === "novo")).toBe(false);
    await loja.setSetting("cor", "verde");
    expect(bd.tabelas.settings).toEqual([{ key: "cor", value: "verde" }]);
    await loja.setSetting("cor", null);
    expect(bd.tabelas.settings).toEqual([]);
  });

  it("marca e apaga mensagens na base de dados", async () => {
    bd.tabelas.messages = [{ id: 1, name: "A", email: "a@a.pt", subject: "s", message: "m", read: false }];
    await loja.markMessageRead(1);
    expect(bd.tabelas.messages[0].read).toBe(true);
    await loja.markMessageRead(1, false);
    expect(bd.tabelas.messages[0].read).toBe(false);
    await loja.deleteMessage(1);
    expect(bd.tabelas.messages).toHaveLength(0);
  });

  it("uma recusa da base de dados chega a quem chamou", async () => {
    ["upsert:projects", "delete:projects", "upsert:settings", "delete:settings", "select:messages", "insert:messages", "update:messages", "delete:messages", "select:page_views", "upload"].forEach((f) => bd.falhas.add(f));
    await expect(loja.upsertProject(projeto({ id: "x" }))).rejects.toThrow("recusado");
    await expect(loja.saveProjectOrder([])).rejects.toThrow("recusado");
    await expect(loja.deleteProject("guia")).rejects.toThrow("recusado");
    await expect(loja.setSetting("cor", "x")).rejects.toThrow("recusado");
    await expect(loja.setSetting("cor", null)).rejects.toThrow("recusado");
    await expect(loja.fetchMessages()).rejects.toThrow("recusado");
    await expect(loja.addMessage({ name: "", email: "", subject: "", message: "" })).rejects.toThrow("recusado");
    await expect(loja.markMessageRead(1)).rejects.toThrow("recusado");
    await expect(loja.deleteMessage(1)).rejects.toThrow("recusado");
    await expect(loja.fetchPageViews(7)).rejects.toThrow("recusado");
    await expect(loja.fetchTotalViews()).rejects.toThrow("recusado");
    await expect(loja.uploadThumb(new File([], "a.png"), "a")).rejects.toThrow("bucket fechado");
  });

  it("carrega imagens com o tipo certo e devolve o endereço público", async () => {
    expect(await loja.uploadThumb(new File(["<svg/>"], "A.SVG"), "guia")).toMatch(/^https:\/\/bd\.example\/thumbs\/guia-\d+\.svg$/);
    expect(bd.upload.mock.calls[0][2]).toMatchObject({ contentType: "image/svg+xml" });
    await loja.uploadThumb(new File(["x"], "b.png", { type: "image/png" }), "guia");
    expect(bd.upload.mock.calls[1][2]).toMatchObject({ contentType: "image/png" });
  });

  it("conta visitas, sem repetir a mesma página nem contar o admin", async () => {
    await loja.recordPageView("/");
    await loja.recordPageView("/");
    await loja.recordPageView("/sobre");
    expect(bd.tabelas.page_views).toEqual([{ path: "/" }, { path: "/sobre" }]);
    await bd.cliente.auth.signInWithPassword({ email: "x", password: "certa" });
    await loja.recordPageView("/contacto");
    expect(await loja.fetchTotalViews()).toBe(2);
  });

  it("só devolve as visitas do período pedido", async () => {
    const ha = (dias: number) => new Date(Date.now() - dias * 86400000).toISOString();
    bd.tabelas.page_views = [{ path: "/novo", created_at: ha(1) }, { path: "/velho", created_at: ha(40) }];
    expect((await loja.fetchPageViews(30)).map((v) => v.path)).toEqual(["/novo"]);
  });

  it("mensagens da base de dados vêm da mais recente para a mais antiga", async () => {
    bd.tabelas.messages = [
      { id: 1, name: "A", created_at: "2026-01-01" },
      { id: 2, name: "B", created_at: "2026-02-01" },
    ];
    expect((await loja.fetchMessages()).map((m) => [m.id, m.date])).toEqual([[2, "2026-02-01"], [1, "2026-01-01"]]);
    await loja.addMessage({ name: "C", email: "c@c.pt", subject: "s", message: "m" });
    expect(bd.tabelas.messages).toHaveLength(3);
  });

  it("atualiza sozinho quando a base de dados muda", async () => {
    const { result } = renderHook(() => ({ p: loja.useProjects(), s: loja.useSetting("cor") }));
    await waitFor(() => expect(result.current.p.projects).toHaveLength(4));
    bd.tabelas.projects.pop();
    bd.tabelas.settings[0].value = "verde";
    act(() => {
      bd.emitir("projects", {});
      bd.emitir("settings", { key: "cor" });
    });
    await waitFor(() => expect(result.current.p.projects).toHaveLength(3));
    await waitFor(() => expect(result.current.s.value).toBe("verde"));
    // linha apagada sem chave: relê todas as definições
    bd.tabelas.settings[0].value = "roxo";
    act(() => bd.emitir("settings", null, null));
    await waitFor(() => expect(result.current.s.value).toBe("roxo"));
  });

  it("não troca os dados enquanto alguém está a editar", async () => {
    const { result, rerender } = renderHook(
      ({ aEditar }) => {
        loja.usePausarAtualizacoes(aEditar, "teste");
        return loja.useProjects();
      },
      { initialProps: { aEditar: true } }
    );
    await waitFor(() => expect(result.current.projects).toHaveLength(4));
    bd.tabelas.projects.pop();
    act(() => { window.dispatchEvent(new Event("online")); });
    await new Promise((r) => setTimeout(r, 500));
    expect(result.current.projects).toHaveLength(4);
    rerender({ aEditar: false });
    await waitFor(() => expect(result.current.projects).toHaveLength(3));
  });

  it("volta a ler quando o separador fica visível", async () => {
    const { result } = renderHook(() => loja.useProjects());
    await waitFor(() => expect(result.current.projects).toHaveLength(4));
    bd.tabelas.projects.pop();
    act(() => { document.dispatchEvent(new Event("visibilitychange")); });
    await waitFor(() => expect(result.current.projects).toHaveLength(3));
  });
});
