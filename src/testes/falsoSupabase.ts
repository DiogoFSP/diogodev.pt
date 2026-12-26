import type { SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

type Linha = Record<string, unknown>;
type Aviso = (payload: { new: unknown; old: unknown }) => void;
type Sessao = { user: string } | null;

// Supabase em memória, só com o que o site usa. "falhas" recebe operações como
// "upsert:projects" para simular a base de dados a recusar.
export function criarSupabase(tabelas: Record<string, Linha[]> = {}, sessaoInicial: Sessao = null) {
  const falhas = new Set<string>();
  const avisos = new Map<string, Aviso>();
  let sessao = sessaoInicial;
  let avisarSessao: (evento: string, s: Sessao) => void = () => {};
  const chave = (tabela: string) => (tabela === "settings" ? "key" : "id");
  const linhas = (tabela: string) => (tabelas[tabela] ??= []);

  const consulta = (tabela: string) => {
    const filtros: ((l: Linha) => boolean)[] = [];
    let op = "select";
    let valores: Linha[] = [];
    let ordem: { coluna: string; sentido: 1 | -1 } | null = null;
    let unico = false;

    const executar = () => {
      if (falhas.has(`${op}:${tabela}`)) return { data: null, error: new Error("recusado"), count: null };
      const passa = (l: Linha) => filtros.every((f) => f(l));
      if (op === "delete") tabelas[tabela] = linhas(tabela).filter((l) => !passa(l));
      if (op === "update") for (const l of linhas(tabela)) { if (passa(l)) Object.assign(l, valores[0]); }
      if (op === "insert") linhas(tabela).push(...valores);
      if (op === "upsert") {
        for (const v of valores) {
          const i = linhas(tabela).findIndex((l) => l[chave(tabela)] === v[chave(tabela)]);
          if (i >= 0) linhas(tabela)[i] = { ...linhas(tabela)[i], ...v };
          else linhas(tabela).push(v);
        }
      }
      const data = linhas(tabela).filter(passa);
      if (ordem) {
        const { coluna, sentido } = ordem;
        data.sort((a, b) => ((a[coluna] as number) > (b[coluna] as number) ? sentido : -sentido));
      }
      return { data: unico ? data[0] ?? null : data, error: null, count: data.length };
    };

    const escrever = (nome: string) => (v: Linha | Linha[]) => {
      op = nome;
      valores = Array.isArray(v) ? v : [v];
      return cadeia;
    };
    const cadeia = {
      select: () => cadeia,
      order: (coluna: string, { ascending }: { ascending: boolean }) => { ordem = { coluna, sentido: ascending ? 1 : -1 }; return cadeia; },
      gte: (coluna: string, v: string) => { filtros.push((l) => (l[coluna] as string) >= v); return cadeia; },
      eq: (coluna: string, v: unknown) => { filtros.push((l) => l[coluna] === v); return cadeia; },
      limit: () => cadeia,
      maybeSingle: () => { unico = true; return cadeia; },
      insert: escrever("insert"),
      upsert: escrever("upsert"),
      update: escrever("update"),
      delete: () => { op = "delete"; return cadeia; },
      then: (ok: (r: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve().then(executar).then(ok, ko),
    };
    return cadeia;
  };

  const mudarSessao = (s: Sessao) => { sessao = s; avisarSessao("mudou", s); };
  const upload = vi.fn(async (_caminho: string, _ficheiro: File, _opcoes: object) => ({
    error: falhas.has("upload") ? new Error("bucket fechado") : null,
  }));
  const invoke = vi.fn(async (_funcao: string, _opcoes: object) => ({ data: null, error: null }));

  const canal = {
    on: (_tipo: string, { table }: { table: string }, aviso: Aviso) => { avisos.set(table, aviso); return canal; },
    subscribe: () => canal,
  };

  const cliente = {
    from: consulta,
    channel: () => canal,
    functions: { invoke },
    storage: { from: () => ({ upload, getPublicUrl: (c: string) => ({ data: { publicUrl: `https://bd.example/thumbs/${c}` } }) }) },
    auth: {
      getSession: async () => ({ data: { session: sessao } }),
      onAuthStateChange: (cb: typeof avisarSessao) => {
        avisarSessao = cb;
        return { data: { subscription: { unsubscribe: () => { avisarSessao = () => {}; } } } };
      },
      signInWithPassword: async ({ password }: { password: string }) => {
        if (password !== "certa") return { error: new Error("credenciais") };
        mudarSessao({ user: "diogo" });
        return { error: null };
      },
      signOut: async () => mudarSessao(null),
    },
  };

  return {
    cliente: cliente as unknown as SupabaseClient,
    tabelas,
    falhas,
    upload,
    invoke,
    emitir: (tabela: string, novo: unknown, antigo: unknown = null) => avisos.get(tabela)?.({ new: novo, old: antigo }),
  };
}
