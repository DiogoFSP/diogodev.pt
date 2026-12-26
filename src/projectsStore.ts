import { useCallback, useEffect, useState } from "react";
import { PROJECTS, type Project } from "./data";
import { supabase } from "./supabase";

// Camada de dados: Supabase quando configurado no .env.local,
// senão localStorage.

const PROJECTS_KEY = "diogo-projects";
const MESSAGES_KEY = "diogo-messages";

export type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  date: string;
  read: boolean;
};

// ---------------- projetos ----------------

function loadLocalProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (raw) return JSON.parse(raw) as Project[];
  } catch { /* sem storage */ }
  return PROJECTS;
}

function saveLocalProjects(list: Project[]) {
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(list)); } catch { /* sem storage */ }
}

async function fetchProjects(): Promise<Project[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("position", { ascending: true });
    if (error) throw error;
    return (data ?? []) as Project[];
  }
  return loadLocalProjects();
}

export async function upsertProject(p: Project): Promise<void> {
  invalidarProjetos();
  if (supabase) {
    const { error } = await supabase.from("projects").upsert(p);
    if (error) throw error;
    return;
  }
  const list = loadLocalProjects();
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p;
  else list.unshift(p);
  saveLocalProjects(list);
}

// upload de imagem para o bucket "thumbs"; devolve o URL público
export async function uploadThumb(file: File, slug: string): Promise<string> {
  if (!supabase) throw new Error("upload requer Supabase configurado");
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const path = `${slug}-${Date.now()}.${ext}`;
  const contentType = ext === "svg" ? "image/svg+xml" : file.type || undefined;
  const { error } = await supabase.storage.from("thumbs").upload(path, file, {
    upsert: true,
    contentType,
  });
  if (error) throw error;
  return supabase.storage.from("thumbs").getPublicUrl(path).data.publicUrl;
}

// grava a ordem atual dos projetos (position = índice na lista)
export async function saveProjectOrder(list: Project[]): Promise<void> {
  invalidarProjetos();
  const ordered = list.map((p, i) => ({ ...p, position: i }));
  if (supabase) {
    const { error } = await supabase.from("projects").upsert(ordered);
    if (error) throw error;
    return;
  }
  saveLocalProjects(ordered);
}

export async function deleteProject(id: string): Promise<void> {
  invalidarProjetos();
  if (supabase) {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  saveLocalProjects(loadLocalProjects().filter((x) => x.id !== id));
}

let cacheProjetos: Project[] | null = null;
let pedidoEmCurso: Promise<Project[]> | null = null;
const ouvintes = new Set<(lista: Project[]) => void>();

function invalidarProjetos() {
  cacheProjetos = null;
}

function carregarProjetos(forcar = false): Promise<Project[]> {
  if (!forcar) {
    if (cacheProjetos) return Promise.resolve(cacheProjetos);
    if (pedidoEmCurso) return pedidoEmCurso;
  }
  pedidoEmCurso = fetchProjects()
    // em erro de rede/BD, usa os dados originais
    .catch(() => PROJECTS)
    .then((lista) => {
      cacheProjetos = lista;
      ouvintes.forEach((avisar) => avisar(lista));
      return lista;
    })
    .finally(() => { pedidoEmCurso = null; });
  return pedidoEmCurso;
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>(() => cacheProjetos ?? []);
  const [loading, setLoading] = useState(cacheProjetos === null);

  useEffect(() => {
    ouvintes.add(setProjects);
    ligarTempoReal();
    carregarProjetos().finally(() => setLoading(false));
    return () => { ouvintes.delete(setProjects); };
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    carregarProjetos(true).finally(() => setLoading(false));
  }, []);

  return { projects, loading, refresh };
}

// ---------------- estatísticas de visitas ----------------

export type PageView = { path: string; created_at: string };

let lastViewPath = "";
let lastViewAt = 0;

// regista uma visita; falha em silêncio (estatística não é crítica)
export async function recordPageView(path: string): Promise<void> {
  if (!supabase) return;
  // ignora repetições da mesma página em menos de 30s (refresh, StrictMode)
  if (path === lastViewPath && Date.now() - lastViewAt < 30000) return;
  lastViewPath = path;
  lastViewAt = Date.now();
  const { data } = await supabase.auth.getSession();
  if (data.session) return; // visitas com sessão de admin iniciada não contam
  await supabase.from("page_views").insert({ path });
}

export async function fetchPageViews(days: number): Promise<PageView[]> {
  if (!supabase) return [];
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data, error } = await supabase
    .from("page_views")
    .select("path, created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(10000);
  if (error) throw error;
  return (data ?? []) as PageView[];
}

export async function fetchTotalViews(): Promise<number> {
  if (!supabase) return 0;
  const { count, error } = await supabase.from("page_views").select("id", { head: true, count: "exact" });
  if (error) throw error;
  return count ?? 0;
}

// ---------------- definições do site (chave/valor) ----------------

const SETTINGS_KEY = "diogo-settings";

function loadLocalSettings(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

async function fetchSetting(key: string): Promise<string | null> {
  if (supabase) {
    const { data, error } = await supabase.from("settings").select("value").eq("key", key).maybeSingle();
    if (error) throw error;
    return data?.value ?? null;
  }
  return loadLocalSettings()[key] ?? null;
}

export async function setSetting(key: string, value: string | null): Promise<void> {
  invalidarDefinicao(key);
  if (supabase) {
    if (value === null) {
      const { error } = await supabase.from("settings").delete().eq("key", key);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("settings").upsert({ key, value });
      if (error) throw error;
    }
    return;
  }
  const s = loadLocalSettings();
  if (value === null) delete s[key];
  else s[key] = value;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* sem storage */ }
}

const cacheDefinicoes = new Map<string, string | null>();
const pedidosDefinicoes = new Map<string, Promise<string | null>>();
const ouvintesDefinicoes = new Map<string, Set<(v: string | null) => void>>();

function invalidarDefinicao(key: string) {
  cacheDefinicoes.delete(key);
}

function carregarDefinicao(key: string, forcar = false): Promise<string | null> {
  if (!forcar) {
    if (cacheDefinicoes.has(key)) return Promise.resolve(cacheDefinicoes.get(key) ?? null);
    const emCurso = pedidosDefinicoes.get(key);
    if (emCurso) return emCurso;
  }
  const p = fetchSetting(key)
    .catch(() => null)
    .then((v) => {
      cacheDefinicoes.set(key, v);
      ouvintesDefinicoes.get(key)?.forEach((avisar) => avisar(v));
      return v;
    })
    .finally(() => { pedidosDefinicoes.delete(key); });
  pedidosDefinicoes.set(key, p);
  return p;
}

export function useSetting(key: string) {
  const [value, setValue] = useState<string | null>(() => cacheDefinicoes.get(key) ?? null);
  const [loading, setLoading] = useState(!cacheDefinicoes.has(key));

  useEffect(() => {
    let conjunto = ouvintesDefinicoes.get(key);
    if (!conjunto) { conjunto = new Set(); ouvintesDefinicoes.set(key, conjunto); }
    conjunto.add(setValue);
    ligarTempoReal();
    carregarDefinicao(key).finally(() => setLoading(false));
    return () => { conjunto?.delete(setValue); };
  }, [key]);

  const refresh = useCallback(() => {
    setLoading(true);
    carregarDefinicao(key, true).finally(() => setLoading(false));
  }, [key]);

  return { value, loading, refresh };
}

// ---------------- atualização em direto ----------------

type Pausa = { motivo: string };

const pausas = new Set<Pausa>();
const definicoesPendentes = new Set<string>();
let projetosPendentes = false;
let temporizador: ReturnType<typeof setTimeout> | null = null;
let emDireto = false;

function aplicarPendentes() {
  if (pausas.size > 0) return;
  if (projetosPendentes) {
    projetosPendentes = false;
    carregarProjetos(true);
  }
  if (definicoesPendentes.size > 0) {
    const chaves = [...definicoesPendentes];
    definicoesPendentes.clear();
    chaves.forEach((chave) => carregarDefinicao(chave, true));
  }
}

function agendarAtualizacao() {
  if (temporizador !== null) return;
  temporizador = setTimeout(() => {
    temporizador = null;
    aplicarPendentes();
  }, 400);
}

function marcarTudoPendente() {
  projetosPendentes = true;
  cacheDefinicoes.forEach((_, chave) => definicoesPendentes.add(chave));
  agendarAtualizacao();
}

function pausarAtualizacoes(motivo: string): () => void {
  const pausa: Pausa = { motivo };
  pausas.add(pausa);
  return () => {
    if (!pausas.delete(pausa)) return;
    aplicarPendentes();
  };
}

export function usePausarAtualizacoes(ativo: boolean, motivo: string) {
  useEffect(() => {
    if (!ativo) return;
    return pausarAtualizacoes(motivo);
  }, [ativo, motivo]);
}

function ligarTempoReal() {
  if (emDireto || !supabase) return;
  emDireto = true;

  supabase
    .channel("site-em-direto")
    .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => {
      projetosPendentes = true;
      agendarAtualizacao();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, (payload) => {
      const nova = payload.new as { key?: string } | null;
      const antiga = payload.old as { key?: string } | null;
      const chave = nova?.key ?? antiga?.key ?? null;
      if (chave) definicoesPendentes.add(chave);
      else cacheDefinicoes.forEach((_, k) => definicoesPendentes.add(k));
      agendarAtualizacao();
    })
    .subscribe();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") marcarTudoPendente();
  });
  window.addEventListener("online", marcarTudoPendente);
}

// ---------------- mensagens ----------------

function loadLocalMessages(): Message[] {
  try {
    return JSON.parse(localStorage.getItem(MESSAGES_KEY) || "[]") as Message[];
  } catch {
    return [];
  }
}

function saveLocalMessages(list: Message[]) {
  try { localStorage.setItem(MESSAGES_KEY, JSON.stringify(list.slice(0, 200))); } catch { /* sem storage */ }
}

export async function fetchMessages(): Promise<Message[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    type Row = { id: number; name: string; email: string; subject: string; message: string; read: boolean; created_at: string };
    return ((data ?? []) as Row[]).map((r) => ({
      id: r.id, name: r.name, email: r.email, subject: r.subject,
      message: r.message, read: r.read, date: r.created_at,
    }));
  }
  return loadLocalMessages();
}

export async function addMessage(m: { name: string; email: string; subject: string; message: string }): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("messages").insert(m);
    if (error) throw error;
    return;
  }
  const inbox = loadLocalMessages();
  inbox.unshift({ ...m, id: Date.now(), date: new Date().toISOString(), read: false });
  saveLocalMessages(inbox);
}

export async function markMessageRead(id: number, read = true): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("messages").update({ read }).eq("id", id);
    if (error) throw error;
    return;
  }
  const inbox = loadLocalMessages();
  const msg = inbox.find((m) => m.id === id);
  if (msg) { msg.read = read; saveLocalMessages(inbox); }
}

export async function deleteMessage(id: number): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  saveLocalMessages(loadLocalMessages().filter((m) => m.id !== id));
}

// pede o email de confirmação ao visitante; nunca falha para quem chama
// (a confirmação é um extra — o formulário não pode partir por causa dela)
export function sendConfirmation(payload: { email: string; message: string }): void {
  if (!supabase) return;
  supabase.functions.invoke("confirmar-mensagem", { body: payload }).catch(() => {});
}
