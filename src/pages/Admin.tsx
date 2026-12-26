import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import { type Project } from "../data";
import { lerMarcos } from "../percurso";
import AdminPreview from "./AdminPreview";
import SobreView from "./AdminSobre";
import { BLOCO_VAZIO, PASSO_VAZIO, pickPt, toLoc, toPair, type DemoForm, type LocPair } from "../demoForm";
import { type Edicao } from "../edicao";
import { adicionar, alterar, paraGravar, paraPreview, remover, slugDoForm, toForm, type DadosProjeto } from "../projetoForm";
import { CHAVE_CV } from "../cv";
import { type Lang } from "../lang";
import { useTitulo } from "../seo";
import {
  deleteProject as deleteProjectRemote,
  deleteMessage,
  fetchMessages,
  fetchPageViews,
  fetchTotalViews,
  markMessageRead,
  saveProjectOrder,
  setSetting,
  type PageView,
  uploadThumb,
  upsertProject,
  useProjects,
  usePausarAtualizacoes,
  useSetting,
  type Message,
} from "../projectsStore";
import { ProjectThumb } from "../components/thumbs";
import { sanitizeExternalUrl } from "../security/url";
import { supabase, supabaseConfigured } from "../supabase";

// Admin: projetos via projectsStore; auth Supabase quando configurado,
// senão fallback local. As mensagens são lidas por email; aqui só contam.

type View = "list" | "edit" | "new" | "cv" | "percurso" | "sobre" | "stats" | "mensagens";

// ---------- login ----------
// fallback local: hash SHA-256 das credenciais do .env.local
// (sem .env.local, ex. build de produção, o admin fica inacessível)
const ADMIN_EMAIL = String(import.meta.env.VITE_ADMIN_EMAIL || "").toLowerCase();
const ADMIN_HASH = String(import.meta.env.VITE_ADMIN_PASSWORD_HASH || "");
const SESSION_KEY = "diogo-admin-session";

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function Admin() {
  useTitulo("Admin");
  // sessão: Supabase quando configurado, senão sessionStorage
  const [authed, setAuthed] = useState<boolean | null>(() =>
    supabaseConfigured ? null : sessionStorage.getItem(SESSION_KEY) === "1"
  );

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setAuthed(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setAuthed(!!session));
    return () => sub.subscription.unsubscribe();
  }, []);

  // dentro de um iframe alheio o admin não aparece (clickjacking)
  if (window.top !== window.self) return null;

  if (authed === null) return null; // a verificar a sessão do Supabase

  if (!authed) {
    return (
      <AdminLogin
        onSuccess={() => {
          if (!supabaseConfigured) {
            sessionStorage.setItem(SESSION_KEY, "1");
            setAuthed(true);
          }
          // no modo Supabase, o onAuthStateChange trata da entrada
        }}
      />
    );
  }
  return (
    <AdminPanel
      onLogout={async () => {
        if (supabase) await supabase.auth.signOut();
        else {
          sessionStorage.removeItem(SESSION_KEY);
          setAuthed(false);
        }
      }}
    />
  );
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setError(null);

    if (supabase) {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setChecking(false);
      if (authError) setError("Email ou password incorretos.");
      else onSuccess();
      return;
    }

    if (!ADMIN_EMAIL || !ADMIN_HASH) {
      setChecking(false);
      setError("O admin não está configurado nesta instalação.");
      return;
    }
    const ok = email.trim().toLowerCase() === ADMIN_EMAIL && (await sha256Hex(password)) === ADMIN_HASH;
    setChecking(false);
    if (ok) onSuccess();
    else setError("Email ou password incorretos.");
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 220ms var(--ease-out)" }}>
      <form onSubmit={submit} style={{ width: 360, maxWidth: "90vw", background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }} className="mono">
          <Link to="/" title="voltar ao site" style={{ display: "flex", alignItems: "center", color: "inherit", textDecoration: "none" }}>
            <Logo size={22} />
          </Link>
          <span style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>admin</span>
        </div>
        <AField label="email">
          <input className="input mono" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus autoComplete="username" />
        </AField>
        <AField label="password">
          <input className="input mono" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </AField>
        {error && <div style={{ color: "var(--danger)", fontSize: 12.5 }}>{error}</div>}
        <button type="submit" className="btn btn-primary" disabled={checking} style={{ justifyContent: "center", opacity: checking ? 0.7 : 1 }}>
          <Icon name="arrowRight" size={14} /> entrar
        </button>
        <Link to="/" className="btn btn-ghost mono" style={{ justifyContent: "center", fontSize: 11, textDecoration: "none" }}>
          <Icon name="chevronLeft" size={12} /> voltar ao site
        </Link>
      </form>
    </div>
  );
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const navigate = useNavigate();
  const [view, setView] = useState<View>("list");
  const [editing, setEditing] = useState<Project | null>(null);
  const [abrirPreview, setAbrirPreview] = useState(false);
  const { projects, refresh } = useProjects();
  const [search, setSearch] = useState("");
  const [showHidden, setShowHidden] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  usePausarAtualizacoes(view === "edit" || view === "new", "editor do admin aberto");
  const unreadCount = messages.filter((m) => !m.read).length;

  // carrega as mensagens (inbox do admin + contagem na sidebar)
  const loadMessages = useCallback(() => {
    fetchMessages().then(setMessages).catch(() => {});
  }, []);
  useEffect(() => {
    loadMessages();
    const id = setInterval(loadMessages, 30000);
    return () => clearInterval(id);
  }, [loadMessages]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const startEdit = (p: Project, preview = false) => { setEditing(p); setAbrirPreview(preview); setView("edit"); };
  const startNew = () => { setEditing(null); setAbrirPreview(false); setView("new"); };

  // devolve o projeto gravado, ou null se falhou; com "ficar" o editor continua aberto
  const save = async (data: DadosProjeto, ficar = false): Promise<Project | null> => {
    if (projects.some((p) => p.slug === data.slug && p.id !== editing?.id)) {
      showToast(`Já existe um projeto com o slug “${data.slug}”`);
      return null;
    }
    let gravado: Project | null = null;
    try {
      if (view === "new") {
        const np: Project = {
          id: data.slug,
          title: data.title,
          slug: data.slug,
          year: data.year,
          role: data.role,
          summary: data.summary,
          tagline: data.tagline,
          tags: data.tags,
          metrics: data.metrics,
          accent: data.accent,
          featured: data.featured,
          status: data.status,
          github: data.github || null,
          demo: data.demo || null,
          course: data.course,
          image: data.image,
          gallery: data.gallery,
          team: data.team,
          story: data.story,
          build: data.build,
          demo_config: data.demo_config,
        };
        await upsertProject(np);
        gravado = np;
        showToast(`Criado “${data.title}” · ${data.status === "hidden" ? "oculto" : "publicado"}`);
      } else if (editing) {
        gravado = { ...editing, ...data, github: data.github || null, demo: data.demo || null };
        await upsertProject(gravado);
        showToast(`Guardado “${data.title}”`);
      }
      refresh();
      if (ficar) {
        setEditing(gravado);
        setView("edit");
      } else {
        setView("list");
      }
      return gravado;
    } catch {
      showToast("Não foi possível guardar — tentar novamente");
      return null;
    }
  };

  const toggleVisibility = async (p: Project) => {
    const next = p.status === "hidden" ? "published" : "hidden";
    try {
      await upsertProject({ ...p, status: next });
      refresh();
      showToast(next === "hidden" ? `“${p.title}” agora oculto` : `“${p.title}” agora publicado`);
    } catch {
      showToast("Não foi possível alterar — tentar novamente");
    }
  };

  // troca o projeto com o vizinho e grava a ordem completa (position = índice)
  const move = async (p: Project, dir: -1 | 1) => {
    const i = projects.findIndex((x) => x.id === p.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= projects.length) return;
    const next = [...projects];
    [next[i], next[j]] = [next[j], next[i]];
    try {
      await saveProjectOrder(next);
      refresh();
    } catch {
      showToast("Não foi possível reordenar — tentar novamente");
    }
  };

  const remove = async (p: Project) => {
    if (!confirm(`Eliminar “${p.title}”? Esta ação não pode ser revertida.`)) return;
    try {
      await deleteProjectRemote(p.id);
      refresh();
      showToast(`Eliminado “${p.title}”`);
    } catch {
      showToast("Não foi possível eliminar — tentar novamente");
    }
  };

  const filtered = projects.filter((p) => {
    if (!showHidden && p.status === "hidden") return false;
    if (!search) return true;
    return (
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
    );
  });
  const hiddenCount = projects.filter((p) => p.status === "hidden").length;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "var(--bg)", display: "flex", flexDirection: "column", animation: "fadeIn 220ms var(--ease-out)" }}>
      {/* chrome do topo */}
      <div style={{ background: "var(--bg-1)", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", height: 52, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }} className="mono">
          <Link to="/" title="voltar ao site" style={{ display: "flex", alignItems: "center", color: "inherit", textDecoration: "none" }}>
            <Logo size={22} />
          </Link>
          <span className="hide-sm" style={{ fontSize: 12, color: "var(--fg-4)" }}>
            admin / {view === "list" ? "projetos" : view === "new" ? "novo projeto" : view === "cv" ? "cv" : view === "percurso" ? "percurso" : view === "sobre" ? "sobre" : view === "stats" ? "estatísticas" : view === "mensagens" ? "mensagens" : `a editar · ${editing?.slug}`}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="mono hide-sm" style={{ fontSize: 11, color: "var(--fg-3)", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: supabaseConfigured ? "var(--success)" : "var(--warn)" }} />
            {supabaseConfigured ? "supabase · central" : "local · este browser"}
          </span>
          <ThemeToggle />
          <button className="btn btn-ghost mono" onClick={onLogout} style={{ fontSize: 11 }} title="fechar sessão do admin">
            terminar sessão
          </button>
          <button className="btn btn-ghost" onClick={() => navigate("/")}>
            <Icon name="close" size={14} /> sair
          </button>
        </div>
      </div>

      <div className="admin-shell">
        {/* sidebar */}
        <aside className="admin-side">
          <SidebarItem icon="layers" label="projetos" count={projects.length} active={view === "list" || view === "edit" || view === "new"} onClick={() => setView("list")} />
          <SidebarItem icon="mail" label="mensagens" count={unreadCount || undefined} active={view === "mensagens"} onClick={() => setView("mensagens")} highlight={unreadCount > 0} />
          <SidebarItem icon="download" label="cv" active={view === "cv"} onClick={() => setView("cv")} />
          <SidebarItem icon="clock" label="percurso" active={view === "percurso"} onClick={() => setView("percurso")} />
          <SidebarItem icon="edit" label="sobre" active={view === "sobre"} onClick={() => setView("sobre")} />
          <SidebarItem icon="zap" label="estatísticas" active={view === "stats"} onClick={() => setView("stats")} />

          <DbStatus projects={projects.length} messages={messages.length} />
        </aside>

        {/* conteúdo */}
        <main className="admin-main">
          {view === "list" && (
            <ListView projects={filtered} totalCount={projects.length} hiddenCount={hiddenCount} showHidden={showHidden} setShowHidden={setShowHidden} search={search} setSearch={setSearch} onEdit={startEdit} onPreview={(p) => startEdit(p, true)} onNew={startNew} onDelete={remove} onToggleVisibility={toggleVisibility} onMove={move} canReorder={!search} />
          )}
          {(view === "edit" || view === "new") && (
            <EditView project={editing} onSave={save} onCancel={() => setView("list")} isNew={view === "new"} previewInicial={abrirPreview} />
          )}
          {view === "mensagens" && <MessagesView messages={messages} onRefresh={loadMessages} />}
          {view === "cv" && <CvView />}
          {view === "percurso" && <PercursoView />}
          {view === "sobre" && <SobreView />}
          {view === "stats" && <StatsView />}
        </main>
      </div>

      {toast && (
        <div style={{ position: "absolute", zIndex: 320, bottom: 28, left: "50%", transform: "translateX(-50%)", background: "var(--bg-2)", border: "1px solid var(--line-strong)", borderRadius: "var(--r-md)", padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 12px 32px rgba(0,0,0,0.5)", animation: "fadeUp 220ms var(--ease-out)", fontSize: 13 }}>
          <Icon name="check" size={14} style={{ color: "var(--success)" }} /> {toast}
        </div>
      )}
    </div>
  );
}

// ---------- mensagens ----------

function MessagesView({ messages, onRefresh }: { messages: Message[]; onRefresh: () => void }) {
  const [selected, setSelected] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const unread = messages.filter((m) => !m.read).length;

  const open = async (m: Message) => {
    setSelected(m);
    if (!m.read) {
      try {
        await markMessageRead(m.id);
        onRefresh();
      } catch { /* silêncio */ }
    }
  };

  const remove = async (m: Message) => {
    if (!confirm(`Eliminar a mensagem de "${m.name}"?`)) return;
    setBusy(true);
    try {
      await deleteMessage(m.id);
      if (selected?.id === m.id) setSelected(null);
      onRefresh();
    } catch { /* silêncio */ }
    setBusy(false);
  };

  const toggleRead = async (m: Message) => {
    setBusy(true);
    try {
      await markMessageRead(m.id, !m.read);
      onRefresh();
    } catch { /* silêncio */ }
    setBusy(false);
  };

  if (selected) {
    const d = new Date(selected.date);
    return (
      <div style={{ maxWidth: 720 }}>
        <button onClick={() => setSelected(null)} className="mono" style={{ background: "none", border: 0, color: "var(--fg-3)", cursor: "pointer", fontSize: 12, padding: 0, display: "flex", alignItems: "center", gap: 6, marginBottom: 20 }}>
          <Icon name="chevronLeft" size={12} /> todas as mensagens
        </button>
        <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 400, letterSpacing: "-0.02em" }}>{selected.subject}</h2>
              <div className="mono" style={{ fontSize: 12, color: "var(--fg-3)", marginTop: 6 }}>
                {selected.name} · <a href={`mailto:${selected.email}`} style={{ color: "var(--accent)", textDecoration: "none" }}>{selected.email}</a>
              </div>
              <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", marginTop: 4 }}>
                {d.toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric" })} às {d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <a className="btn btn-ghost mono" style={{ fontSize: 11, textDecoration: "none" }} href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}>
                <Icon name="arrowRight" size={12} /> responder
              </a>
              <button className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={() => toggleRead(selected)} disabled={busy}>
                {selected.read ? "marcar como não lida" : "marcar como lida"}
              </button>
              <button className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={() => remove(selected)} disabled={busy}>
                <Icon name="trash" size={12} />
              </button>
            </div>
          </div>
          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 16, fontSize: 14, lineHeight: 1.7, color: "var(--fg-2)", whiteSpace: "pre-wrap" }}>
            {selected.message}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>/mensagens</div>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em" }}>
            {messages.length} mensage{messages.length === 1 ? "m" : "ns"}
            {unread > 0 && <span style={{ color: "var(--accent)", fontSize: 16, marginLeft: 12 }}>· {unread} por ler</span>}
          </h2>
        </div>
        <button className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={onRefresh}>
          atualizar
        </button>
      </div>

      {messages.length === 0 ? (
        <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: 60, textAlign: "center", color: "var(--fg-3)" }}>
          <div style={{ fontSize: 14 }}>Ainda não há mensagens.</div>
        </div>
      ) : (
        <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", overflow: "hidden" }}>
          {messages.map((m, i) => {
            const d = new Date(m.date);
            return (
              <div
                key={m.id}
                onClick={() => open(m)}
                style={{
                  padding: "16px 20px",
                  borderBottom: i < messages.length - 1 ? "1px solid var(--line)" : "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  background: "transparent",
                  transition: "background 120ms var(--ease-out)",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-2)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <span style={{ width: 8, height: 8, borderRadius: 999, background: m.read ? "transparent" : "var(--accent)", border: m.read ? "1px solid var(--line)" : "none", flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: m.read ? 400 : 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</span>
                    <span className="mono" style={{ fontSize: 11, color: "var(--fg-4)", flexShrink: 0 }}>
                      {d.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: m.read ? 400 : 500, color: "var(--fg-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.subject}</div>
                  <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.message}</div>
                </div>
                <button
                  className="btn btn-icon"
                  onClick={(e) => { e.stopPropagation(); remove(m); }}
                  title="eliminar"
                  style={{ opacity: 0.4, flexShrink: 0 }}
                  onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.color = "var(--danger)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.opacity = "0.4"; e.currentTarget.style.color = "var(--fg)"; }}
                  disabled={busy}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- estatísticas ----------

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function StatsView() {
  const [total, setTotal] = useState<number | null>(null);
  const [views, setViews] = useState<PageView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    Promise.all([fetchTotalViews(), fetchPageViews(30)])
      .then(([t, v]) => { if (alive) { setTotal(t); setViews(v); } })
      .catch(() => { if (alive) setError(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [tick]);

  // agregações: por dia (14 dias), últimos 7 dias, hoje e páginas mais vistas
  const days: { key: string; label: string; fullDate: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const fullDate = d.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" });
    days.push({ key, label: String(d.getDate()), fullDate, count: 0 });
  }
  const byDay = new Map(days.map((d) => [d.key, d]));
  const todayKey = dayKey(new Date());
  const since7 = Date.now() - 7 * 86400000;
  let last7 = 0;
  let today = 0;

  const byPath = new Map<string, number>();
  for (const v of views) {
    const dt = new Date(v.created_at);
    const k = dayKey(dt);
    const slot = byDay.get(k);
    if (slot) slot.count++;
    if (dt.getTime() >= since7) last7++;
    if (k === todayKey) today++;

    if (!selectedDay || k === selectedDay) {
      byPath.set(v.path, (byPath.get(v.path) || 0) + 1);
    }
  }

  const topPages = [...byPath.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxDay = Math.max(1, ...days.map((d) => d.count));
  const maxPath = Math.max(1, ...topPages.map(([, c]) => c));
  const selectedDayObj = days.find((d) => d.key === selectedDay);

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>/estatísticas</div>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em" }}>Visitas</h2>
        </div>
        <button className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={() => setTick(tick + 1)} disabled={loading}>
          {loading ? "a atualizar…" : "atualizar"}
        </button>
      </div>

      {!supabaseConfigured && (
        <div style={{ color: "var(--fg-2)", fontSize: 14 }}>Modo local — as estatísticas precisam da base de dados.</div>
      )}
      {supabaseConfigured && error && (
        <div style={{ color: "var(--danger)", fontSize: 13 }}>
          Sem acesso às visitas — confirmar a migração de estatísticas no Supabase.
        </div>
      )}

      {supabaseConfigured && !error && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {([["hoje", today], ["últimos 7 dias", last7], ["desde sempre", total ?? 0]] as const).map(([label, value]) => (
              <div key={label} style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: "18px 20px" }}>
                <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
                <div style={{ fontSize: 30, fontWeight: 300, letterSpacing: "-0.02em" }}>{loading ? "…" : value}</div>
              </div>
            ))}
          </div>

          <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: "18px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                visitas por dia — últimos 14 dias
              </div>
              {selectedDayObj && (
                <button
                  className="mono"
                  onClick={() => setSelectedDay(null)}
                  style={{ background: "var(--accent-soft)", border: "1px solid var(--accent)", color: "var(--accent)", borderRadius: "var(--r-sm)", padding: "3px 8px", fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                >
                  filtro: {selectedDayObj.fullDate} ✕ (ver todos)
                </button>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 120 }}>
              {days.map((d) => {
                const isSelected = selectedDay === d.key;
                const isDimmed = selectedDay !== null && !isSelected;
                return (
                  <div
                    key={d.key}
                    onClick={() => setSelectedDay(isSelected ? null : d.key)}
                    title={`${d.count} visita${d.count === 1 ? "" : "s"} · ${d.fullDate} ${isSelected ? "(clique para ver todos os dias)" : "(clique para filtrar este dia)"}`}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      height: "100%",
                      cursor: "pointer",
                      opacity: isDimmed ? 0.35 : 1,
                      transition: "opacity 160ms var(--ease-out)",
                      padding: "4px 2px",
                      borderRadius: "4px 4px 0 0",
                      background: isSelected ? "var(--accent-soft)" : "transparent",
                    }}
                  >
                    <div
                      style={{
                        height: `${Math.max(4, (d.count / maxDay) * 100)}%`,
                        minHeight: 4,
                        background: isSelected ? "var(--accent)" : d.count > 0 ? "var(--fg-2)" : "var(--bg-3)",
                        boxShadow: isSelected ? "0 0 10px var(--accent-glow)" : "none",
                        borderRadius: "3px 3px 0 0",
                        transition: "all 200ms var(--ease-out)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
              {days.map((d, i) => {
                const isSelected = selectedDay === d.key;
                return (
                  <div
                    key={d.key}
                    className="mono"
                    onClick={() => setSelectedDay(isSelected ? null : d.key)}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      fontSize: 9,
                      color: isSelected ? "var(--accent)" : "var(--fg-4)",
                      fontWeight: isSelected ? 600 : 400,
                      cursor: "pointer",
                    }}
                  >
                    {i % 2 === 0 || isSelected ? d.label : ""}
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: "18px 20px" }}>
            <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>
              {selectedDayObj
                ? `páginas mais vistas — dia ${selectedDayObj.fullDate} (${selectedDayObj.count} visita${selectedDayObj.count === 1 ? "" : "s"})`
                : "páginas mais vistas — últimos 30 dias"}
            </div>
            {topPages.length === 0 && !loading && (
              <div style={{ fontSize: 13, color: "var(--fg-3)" }}>
                {selectedDayObj ? "Sem visitas registadas neste dia." : "Ainda sem visitas registadas."}
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {topPages.map(([path, count]) => (
                <div key={path} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "center" }}>
                  <div>
                    <div className="mono" style={{ fontSize: 12, color: "var(--fg-2)", marginBottom: 4 }}>{path === "/" ? "/ (início)" : path}</div>
                    <div style={{ height: 4, background: "var(--bg-3)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ width: `${(count / maxPath) * 100}%`, height: "100%", background: "var(--accent)", borderRadius: 2 }} />
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: "var(--fg)" }}>{count}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mono" style={{ fontSize: 10.5, color: "var(--fg-4)", lineHeight: 1.5 }}>
            sem cookies nem dados pessoais — cada página vista é uma linha (caminho + data);
            visitas com sessão de admin iniciada não contam
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Percurso ----------

function PercursoView() {
  const { value, loading, refresh } = useSetting("percurso");
  const [marcos, setMarcos] = useState<{ ano: LocPair; titulo: LocPair; detalhe: LocPair }[] | null>(null);
  const [editLang, setEditLang] = useState<"pt" | "en">("pt");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const lista =
    marcos ??
    lerMarcos(value).map((m) => ({ ano: toPair(m.ano), titulo: toPair(m.titulo), detalhe: toPair(m.detalhe) }));

  const alterar = (novos: typeof lista) => { setMarcos(novos); setGuardado(false); };
  const lv = (p: LocPair) => p[editLang];
  const comLingua = (p: LocPair, v: string): LocPair => ({ ...p, [editLang]: v });

  const guardar = async () => {
    setBusy(true);
    setErro(null);
    try {
      const limpos = lista
        .filter((m) => m.ano.pt.trim() && m.titulo.pt.trim())
        .map((m) => ({ ano: toLoc(m.ano), titulo: toLoc(m.titulo), detalhe: toLoc(m.detalhe) }));
      await setSetting("percurso", limpos.length ? JSON.stringify(limpos) : null);
      refresh();
      setMarcos(null);
      setGuardado(true);
    } catch {
      setErro("Não foi possível guardar — tentar novamente.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div style={{ color: "var(--fg-3)" }}>a carregar…</div>;

  return (
    <div style={{ maxWidth: 640 }}>
      <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>/percurso</div>
      <h2 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em" }}>Percurso</h2>
      <p style={{ color: "var(--fg-3)", fontSize: 13, marginTop: 0, marginBottom: 24 }}>
        Formação e outros marcos que aparecem na linha do tempo da página inicial, misturados com os projetos por ano.
        Os projetos entram sozinhos.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        {([["pt", "português"], ["en", "english"]] as const).map(([v, label]) => (
          <button key={v} type="button" onClick={() => setEditLang(v)} style={{ background: editLang === v ? "var(--bg-2)" : "var(--bg-1)", border: `1px solid ${editLang === v ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--r-md)", padding: "10px", cursor: "pointer", color: editLang === v ? "var(--fg)" : "var(--fg-3)", fontSize: 13 }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {lista.map((m, i) => (
          <div key={i} style={{ border: "1px solid var(--line)", borderRadius: "var(--r-md)", padding: 14, display: "flex", flexDirection: "column", gap: 8, background: "var(--bg-1)" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input mono" style={{ maxWidth: 150 }} value={lv(m.ano)} onChange={(e) => alterar(lista.map((x, j) => (j === i ? { ...x, ano: comLingua(x.ano, e.target.value) } : x)))} placeholder={editLang === "en" && m.ano.pt ? m.ano.pt : "Julho 2024"} />
              <input className="input" value={lv(m.titulo)} onChange={(e) => alterar(lista.map((x, j) => (j === i ? { ...x, titulo: comLingua(x.titulo, e.target.value) } : x)))} placeholder={editLang === "en" && m.titulo.pt ? m.titulo.pt : "Entrada em Engenharia Informática"} />
              <button type="button" className="btn btn-icon" title="remover" onClick={() => alterar(lista.filter((_, j) => j !== i))}>
                <Icon name="trash" size={13} />
              </button>
            </div>
            <input className="input" value={lv(m.detalhe)} onChange={(e) => alterar(lista.map((x, j) => (j === i ? { ...x, detalhe: comLingua(x.detalhe, e.target.value) } : x)))} placeholder={editLang === "en" && m.detalhe.pt ? m.detalhe.pt : "ISEC · Coimbra"} />
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={() => alterar([...lista, { ano: { pt: "", en: "" }, titulo: { pt: "", en: "" }, detalhe: { pt: "", en: "" } }])}>
          <Icon name="plus" size={12} /> marco
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={guardar}>
          <Icon name="check" size={14} /> {busy ? "a guardar…" : "guardar"}
        </button>
        {guardado && <span className="mono" style={{ fontSize: 12, color: "var(--ok, #27C93F)", alignSelf: "center" }}>guardado</span>}
        {erro && <span className="mono" style={{ fontSize: 12, color: "var(--danger)", alignSelf: "center" }}>{erro}</span>}
      </div>
    </div>
  );
}

// ---------- CV ----------

function CvView() {
  return (
    <div style={{ maxWidth: 560 }}>
      <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>/cv</div>
      <h2 style={{ margin: "0 0 24px", fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em" }}>Currículo</h2>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <SlotCv lang="pt" titulo="Português" />
        <SlotCv lang="en" titulo="Inglês" />
      </div>

      <div className="mono" style={{ fontSize: 10.5, color: "var(--fg-4)", lineHeight: 1.6, marginTop: 14 }}>
        pdf até 8 MB — fica no Supabase Storage. O botão no site aparece com pelo menos um CV;
        com os dois, passa a menu de escolha da língua
      </div>
    </div>
  );
}

function SlotCv({ lang, titulo }: { lang: Lang; titulo: string }) {
  const chave = CHAVE_CV[lang];
  const { value: cvUrl, loading, refresh } = useSetting(chave);
  const cvSeguro = cvUrl ? sanitizeExternalUrl(cvUrl) : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") { setError("O CV tem de ser um PDF."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("Máximo 8 MB."); return; }
    setBusy(true);
    setError(null);
    try {
      const url = await uploadThumb(file, `cv-${lang}`);
      await setSetting(chave, url);
      refresh();
    } catch {
      setError("Não foi possível carregar — confirmar a migração do CV no Supabase.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Remover o CV em ${titulo.toLowerCase()}?`)) return;
    setBusy(true);
    setError(null);
    try {
      await setSetting(chave, null);
      refresh();
    } catch {
      setError("Não foi possível remover — tentar novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: loading ? "var(--fg-4)" : cvUrl ? "var(--success)" : "var(--warn)", boxShadow: cvUrl ? "0 0 8px var(--success)" : "none" }} />
        <span style={{ fontSize: 14 }}>{titulo}</span>
        <span className="mono" style={{ fontSize: 10, color: "var(--fg-4)", textTransform: "uppercase", letterSpacing: "0.1em" }}>{lang}</span>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--fg-3)" }}>
          {loading ? "a verificar…" : cvSeguro ? "carregado" : cvUrl ? "ficheiro inválido" : "sem CV"}
        </span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label className="btn" style={{ cursor: busy ? "wait" : "pointer", opacity: busy ? 0.7 : 1 }}>
          <Icon name="upload" size={14} /> {busy ? "a carregar…" : cvSeguro ? "substituir" : "carregar"}
          <input type="file" accept="application/pdf" style={{ display: "none" }} onChange={onPick} disabled={busy} />
        </label>
        {cvSeguro && (
          <>
            <a className="btn btn-ghost" href={cvSeguro} target="_blank" rel="noopener noreferrer">
              <Icon name="external" size={13} /> abrir
            </a>
            <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={remove} disabled={busy}>
              <Icon name="trash" size={12} /> remover
            </button>
          </>
        )}
      </div>
      {error && <div style={{ color: "var(--danger)", fontSize: 12 }}>{error}</div>}
    </div>
  );
}

// estado da BD medido com uma query real (latência incluída), a cada 30s
function DbStatus({ projects, messages }: { projects: number; messages: number }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const check = async () => {
      const t0 = performance.now();
      const { error } = await supabase!.from("projects").select("id", { head: true, count: "exact" });
      if (!alive) return;
      setOk(!error);
      setPing(error ? null : Math.round(performance.now() - t0));
    };
    check();
    const id = setInterval(check, 30000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <div style={{ marginTop: "auto", padding: 12, background: "var(--bg-2)", border: "1px solid var(--line)", borderRadius: "var(--r-md)" }}>
      <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: !supabaseConfigured ? "var(--warn)" : ok === false ? "var(--danger)" : ok ? "var(--success)" : "var(--fg-4)", boxShadow: ok ? "0 0 8px var(--success)" : "none" }} />
        base de dados
      </div>
      {supabaseConfigured ? (
        <div className="mono" style={{ fontSize: 11.5, color: "var(--fg-2)", lineHeight: 2 }}>
          <div>{ok === null ? "a verificar…" : ok ? <>ligada · <span style={{ color: "var(--success)" }}>{ping} ms</span></> : <span style={{ color: "var(--danger)" }}>sem ligação</span>}</div>
          <div>{projects} projeto{projects === 1 ? "" : "s"} · {messages} mensage{messages === 1 ? "m" : "ns"}</div>
        </div>
      ) : (
        <div style={{ fontSize: 12.5, color: "var(--fg-2)", lineHeight: 1.5 }}>
          Modo local — sem base de dados configurada.
        </div>
      )}
    </div>
  );
}

function SidebarItem({ icon, label, count, active, onClick, highlight }: { icon: string; label: string; count?: number; active: boolean; onClick: () => void; highlight?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: "var(--r-sm)", cursor: "pointer", background: active ? "var(--bg-2)" : "transparent", border: 0, color: active ? "var(--fg)" : "var(--fg-2)", fontFamily: "var(--font-display)", fontSize: 13, transition: "background 140ms var(--ease-out), color 140ms var(--ease-out)" }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "var(--bg-2)"; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Icon name={icon} size={14} /> {label}
      </span>
      {count != null && count !== 0 && (
        highlight ? (
          <span className="mono" style={{ fontSize: 10, fontWeight: 600, color: "var(--on-accent)", background: "var(--accent)", borderRadius: 999, minWidth: 18, height: 18, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 5px" }}>{count}</span>
        ) : (
          <span className="mono" style={{ fontSize: 11, color: "var(--fg-4)" }}>{count}</span>
        )
      )}
    </button>
  );
}

// ---------- lista de projetos ----------

function ListView({ projects, totalCount, hiddenCount, showHidden, setShowHidden, search, setSearch, onEdit, onPreview, onNew, onDelete, onToggleVisibility, onMove, canReorder }: {
  projects: Project[]; totalCount: number; hiddenCount: number;
  showHidden: boolean; setShowHidden: (v: boolean) => void;
  search: string; setSearch: (v: string) => void;
  onEdit: (p: Project) => void; onPreview: (p: Project) => void; onNew: () => void; onDelete: (p: Project) => void;
  onToggleVisibility: (p: Project) => void;
  onMove: (p: Project, dir: -1 | 1) => void; canReorder: boolean;
}) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 }}>/projetos</div>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em" }}>
            {totalCount} projeto{totalCount === 1 ? "" : "s"}
            {hiddenCount > 0 && <span style={{ color: "var(--fg-3)", fontSize: 16, marginLeft: 12 }}>· {hiddenCount} oculto{hiddenCount === 1 ? "" : "s"}</span>}
          </h2>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "8px 12px", border: `1px solid ${showHidden ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--r-md)", background: showHidden ? "var(--accent-soft)" : "var(--bg-1)" }}
            onClick={() => setShowHidden(!showHidden)}
          >
            <Icon name="eye" size={13} style={{ color: showHidden ? "var(--accent)" : "var(--fg-3)" }} />
            <span className="mono" style={{ fontSize: 11, color: showHidden ? "var(--fg)" : "var(--fg-3)" }}>
              {showHidden ? "a mostrar ocultos" : "mostrar ocultos"}
            </span>
          </label>
          <div style={{ position: "relative" }}>
            <Icon name="search" size={14} style={{ position: "absolute", left: 12, top: 12, color: "var(--fg-4)", pointerEvents: "none" }} />
            <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="procurar título ou tag…" style={{ paddingLeft: 36, width: 240, fontFamily: "var(--font-mono)", fontSize: 12 }} />
          </div>
          <button className="btn btn-primary" onClick={onNew}>
            <Icon name="plus" size={14} /> novo projeto
          </button>
        </div>
      </div>

      <div style={{ background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)", overflow: "hidden" }}>
        <div className="mono admin-row" style={{ padding: "12px 18px", borderBottom: "1px solid var(--line)", color: "var(--fg-4)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" }}>
          <span></span>
          <span>título</span>
          <span>ano · função</span>
          <span>stack</span>
          <span>estado</span>
          <span></span>
        </div>
        {projects.map((p, i) => (
          <ProjectRow key={p.id} project={p} onEdit={onEdit} onPreview={onPreview} onDelete={onDelete} onToggleVisibility={onToggleVisibility} last={i === projects.length - 1} onMove={onMove} canReorder={canReorder} isFirst={i === 0} isLast={i === projects.length - 1} />
        ))}
        {projects.length === 0 && (
          <div style={{ padding: 60, textAlign: "center", color: "var(--fg-3)" }}>
            <div className="mono" style={{ fontSize: 12, marginBottom: 8 }}>sem resultados</div>
            <div style={{ fontSize: 14 }}>
              tentar outra pesquisa, ou <button onClick={() => setSearch("")} style={{ background: "none", border: 0, color: "var(--accent)", cursor: "pointer", textDecoration: "underline" }}>limpar filtro</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ProjectRow({ project, onEdit, onPreview, onDelete, onToggleVisibility, last, onMove, canReorder, isFirst, isLast }: { project: Project; onEdit: (p: Project) => void; onPreview: (p: Project) => void; onDelete: (p: Project) => void; onToggleVisibility: (p: Project) => void; last: boolean; onMove: (p: Project, dir: -1 | 1) => void; canReorder: boolean; isFirst: boolean; isLast: boolean }) {
  const [hover, setHover] = useState(false);
  const isHidden = project.status === "hidden";
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onEdit(project)}
      className="admin-row"
      style={{ padding: "16px 18px", borderBottom: last ? "none" : "1px solid var(--line)", background: hover ? "var(--bg-2)" : "transparent", cursor: "pointer", transition: "background 120ms var(--ease-out)", opacity: isHidden ? 0.62 : 1 }}
    >
      <div style={{ width: 24, height: 24, borderRadius: 4, background: "var(--bg-2)", border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: project.accent, boxShadow: `0 0 8px ${project.accent}` }} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}>
          {project.title}
          {isHidden && <span className="mono" style={{ fontSize: 9, color: "var(--warn)", border: "1px solid var(--warn)", padding: "1px 5px", borderRadius: 3, letterSpacing: "0.08em", textTransform: "uppercase" }}>oculto</span>}
        </div>
        <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)" }}>{pickPt(project.tagline)}</div>
      </div>
      <div className="mono" style={{ fontSize: 12, color: "var(--fg-2)" }}>{project.year} · {pickPt(project.role)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {project.tags.slice(0, 3).map((t) => <span key={t} className="tag">{t}</span>)}
        {project.tags.length > 3 && <span className="mono" style={{ fontSize: 11, color: "var(--fg-4)", alignSelf: "center" }}>+{project.tags.length - 3}</span>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 6, height: 6, borderRadius: 999, background: isHidden ? "var(--warn)" : "var(--success)" }} />
        <span className="mono" style={{ fontSize: 11, color: "var(--fg-2)" }}>{isHidden ? "oculto" : "publicado"}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 4, opacity: hover ? 1 : 0.5, transition: "opacity 140ms var(--ease-out)" }}>
        {canReorder && (
          <>
            <button className="btn btn-icon" disabled={isFirst} style={{ opacity: isFirst ? 0.3 : 1 }} onClick={(e) => { e.stopPropagation(); onMove(project, -1); }} title="subir na grelha">
              <Icon name="chevronLeft" size={13} style={{ transform: "rotate(90deg)" }} />
            </button>
            <button className="btn btn-icon" disabled={isLast} style={{ opacity: isLast ? 0.3 : 1 }} onClick={(e) => { e.stopPropagation(); onMove(project, 1); }} title="descer na grelha">
              <Icon name="chevronLeft" size={13} style={{ transform: "rotate(-90deg)" }} />
            </button>
          </>
        )}
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); onToggleVisibility(project); }} title={isHidden ? "publicar" : "ocultar"}>
          <Icon name="eye" size={13} />
        </button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); onPreview(project); }} title="pré-visualizar e editar na página">
          <Icon name="globe" size={13} />
        </button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); onEdit(project); }} title="editar">
          <Icon name="edit" size={13} />
        </button>
        <button
          className="btn btn-icon"
          onClick={(e) => { e.stopPropagation(); onDelete(project); }}
          title="eliminar"
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--danger)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--fg)")}
        >
          <Icon name="trash" size={13} />
        </button>
      </div>
    </div>
  );
}

// ---------- formulário de edição ----------

function EditView({ project, onSave, onCancel, isNew, previewInicial }: { project: Project | null; onSave: (d: DadosProjeto, ficar?: boolean) => Promise<Project | null>; onCancel: () => void; isNew: boolean; previewInicial: boolean }) {
  const [form, setForm] = useState(() => toForm(project, isNew));
  const [guardado, setGuardado] = useState(form);
  const [preview, setPreview] = useState(previewInicial);
  const [aGuardar, setAGuardar] = useState(false);
  const porGuardar = JSON.stringify(form) !== JSON.stringify(guardado);

  useEffect(() => {
    if (!porGuardar) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [porGuardar]);

  const sair = () => {
    if (porGuardar && !confirm("Há alterações por guardar. Sair sem guardar?")) return;
    onCancel();
  };

  const update = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const soVideo = form.demo_config.tipo === "embebido" && !form.demo_config.url.trim() && !!form.demo_config.video.trim();
  const updateDemo = (patch: Partial<DemoForm>) => setForm((f) => ({ ...f, demo_config: { ...f.demo_config, ...patch } }));

  // idioma ativo no editor; os campos de texto alternam entre PT e EN
  const [editLang, setEditLang] = useState<"pt" | "en">("pt");
  const withLang = (p: LocPair, v: string): LocPair => ({ ...p, [editLang]: v });
  const lv = (p: LocPair) => p[editLang];
  const ph = (p: LocPair, fallback: string) => (editLang === "en" && p.pt ? p.pt : fallback);
  const disp = (p: LocPair) => (lv(p).trim() ? lv(p) : p.pt);

  const [uploading, setUploading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [svgOpen, setSvgOpen] = useState(false);
  const [svgCode, setSvgCode] = useState("");

  const slugAtual = () => slugDoForm(form);

  const enviarFicheiro = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) { setImgError("Máximo 4 MB."); return false; }
    setUploading(true);
    setImgError(null);
    try {
      const url = await uploadThumb(file, slugAtual());
      update("image", url);
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setImgError(`Não foi possível carregar: ${msg}`);
      return false;
    } finally {
      setUploading(false);
    }
  };

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await enviarFicheiro(file);
  };

  const [galUploading, setGalUploading] = useState(false);
  const [galError, setGalError] = useState<string | null>(null);

  const onPickGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    enviarGaleria(files);
  };

  const enviarGaleria = async (files: File[]) => {
    if (files.length === 0) return;
    if (files.some((f) => f.size > 4 * 1024 * 1024)) { setGalError("Máximo 4 MB por imagem."); return; }
    setGalUploading(true);
    setGalError(null);
    try {
      const urls: string[] = [];
      for (const file of files) urls.push(await uploadThumb(file, `${slugAtual()}-galeria`));
      setForm((f) => ({ ...f, gallery: [...f.gallery, ...urls] }));
    } catch {
      setGalError("Não foi possível carregar — confirmar a migração da galeria no Supabase.");
    } finally {
      setGalUploading(false);
    }
  };

  // código SVG colado -> guardado como ficheiro .svg no Storage e servido
  // como <img> (animações funcionam; scripts nunca correm nesse contexto)
  const usarSvgColado = async () => {
    const code = svgCode.trim();
    if (!code.toLowerCase().startsWith("<svg")) { setImgError("O código tem de começar por <svg."); return; }
    const file = new File([code], `${slugAtual()}.svg`, { type: "image/svg+xml" });
    if (await enviarFicheiro(file)) {
      setSvgCode("");
      setSvgOpen(false);
    }
  };

  // helpers para as listas dinâmicas
  const updRow = <T,>(list: T[], i: number, patch: Partial<T>): T[] =>
    list.map((row, j) => (j === i ? { ...row, ...patch } : row));
  const delRow = <T,>(list: T[], i: number): T[] => list.filter((_, j) => j !== i);
  const moveRow = <T,>(list: T[], i: number, dir: -1 | 1): T[] => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  };

  const submit = async (ficar = false) => {
    if (!form.title.trim() || aGuardar) return;
    const enviado = form;
    setAGuardar(true);
    const gravado = await onSave(paraGravar(enviado), ficar);
    if (gravado) setGuardado(enviado);
    setAGuardar(false);
  };

  if (preview) {
    const edicao: Edicao = {
      alterar: (campo, valor) => setForm((f) => alterar(f, campo, editLang, valor)),
      adicionar: (lista) => setForm((f) => adicionar(f, lista)),
      remover: (item) => setForm((f) => remover(f, item)),
      enviarImagem: enviarFicheiro,
      enviarGaleria,
      ocupado: uploading || galUploading,
    };
    return (
      <AdminPreview
        project={paraPreview(form, project?.id || slugAtual())}
        edicao={edicao}
        lang={editLang}
        setLang={setEditLang}
        setAccent={(cor) => update("accent", cor)}
        setStatus={(s) => update("status", s)}
        porGuardar={porGuardar}
        aGuardar={aGuardar}
        erro={imgError ?? galError}
        onGuardar={() => submit(true)}
        onFormulario={() => setPreview(false)}
        onFechar={sair}
      />
    );
  }

  return (
    <div style={{ maxWidth: 880, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <button onClick={sair} className="mono" style={{ background: "none", border: 0, color: "var(--fg-3)", cursor: "pointer", fontSize: 12, padding: 0, display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
            <Icon name="chevronLeft" size={12} /> todos os projetos
          </button>
          <h2 style={{ margin: 0, fontSize: 28, fontWeight: 400, letterSpacing: "-0.02em", display: "flex", alignItems: "center", gap: 12 }}>
            {isNew ? "Novo projeto" : `A editar · ${project?.title}`}
            {form.status === "hidden" && <span className="mono" style={{ fontSize: 11, color: "var(--warn)", border: "1px solid var(--warn)", padding: "3px 8px", borderRadius: 4, letterSpacing: "0.08em", textTransform: "uppercase" }}>oculto</span>}
          </h2>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={sair}>cancelar</button>
          <button className="btn" onClick={() => setPreview(true)}>
            <Icon name="globe" size={14} /> pré-visualizar
          </button>
          <button className="btn btn-primary" onClick={() => submit()} disabled={aGuardar}>
            <Icon name="check" size={14} /> {isNew ? (form.status === "hidden" ? "criar como rascunho" : "criar e publicar") : "guardar alterações"}
          </button>
        </div>
      </div>

      <div className="admin-edit">
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <FormSection title="idioma dos textos">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {([["pt", "português", "textos principais do site"], ["en", "english", "tradução — vazio usa o PT"]] as const).map(([v, label, sub]) => {
                const active = editLang === v;
                return (
                  <button key={v} type="button" onClick={() => setEditLang(v)} style={{ background: active ? "var(--bg-2)" : "var(--bg-1)", border: `1px solid ${active ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--r-md)", padding: "12px 10px", cursor: "pointer", color: active ? "var(--fg)" : "var(--fg-3)", textAlign: "center", transition: "all 140ms var(--ease-out)" }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", marginTop: 4 }}>{sub}</div>
                  </button>
                );
              })}
            </div>
          </FormSection>

          <FormSection title="visibilidade">
            <VisibilityToggle value={form.status} onChange={(v) => update("status", v)} />
          </FormSection>

          <FormSection title="básicos">
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
              <AField label="título">
                <input className="input" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Deep Sea Mining" />
              </AField>
              <AField label="ano">
                <input className="input mono" value={form.year} onChange={(e) => update("year", e.target.value)} placeholder="2026" />
              </AField>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
              <AField label="slug" hint="auto se vazio">
                <input className="input mono" value={form.slug} onChange={(e) => update("slug", e.target.value)} placeholder={form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")} />
              </AField>
              <AField label="função">
                <input className="input" value={lv(form.role)} onChange={(e) => update("role", withLang(form.role, e.target.value))} placeholder={ph(form.role, "Solo · Trabalho universitário")} />
              </AField>
            </div>
            <AField label="cadeira / contexto" hint="opcional">
              <input className="input" value={lv(form.course)} onChange={(e) => update("course", withLang(form.course, e.target.value))} placeholder={ph(form.course, "Programação Avançada · ISEC")} />
            </AField>
            <AField label="tagline" hint="uma linha, vista no cartão">
              <input className="input" value={lv(form.tagline)} onChange={(e) => update("tagline", withLang(form.tagline, e.target.value))} placeholder={ph(form.tagline, "Mergulha, recolhe, sobrevive…")} />
            </AField>
            <AField label="resumo" hint="2–3 frases">
              <textarea className="textarea" value={lv(form.summary)} onChange={(e) => update("summary", withLang(form.summary, e.target.value))} rows={4} style={{ fontFamily: "var(--font-display)", fontSize: 13 }} placeholder={ph(form.summary, "")} />
            </AField>
          </FormSection>

          <FormSection title="stack tecnológica">
            <AField label="tags" hint="separadas por vírgulas">
              <input className="input mono" value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="Java, JavaFX, MVC" />
            </AField>
            {form.tags.trim() && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                {form.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                  <span key={t} className="tag">{t}</span>
                ))}
              </div>
            )}
          </FormSection>

          <FormSection title="links">
            <AField label="github" icon="github">
              <input className="input mono" value={form.github} onChange={(e) => update("github", e.target.value)} placeholder="https://github.com/DiogoFSP/…" />
            </AField>
            {form.demo_config.tipo === "nenhuma" ? (
              <AField label="demo / live" icon="external">
                <input className="input mono" value={form.demo} onChange={(e) => update("demo", e.target.value)} placeholder="https://… (opcional)" />
              </AField>
            ) : (
              <AField label="demo / live" hint="automático" icon="external">
                <input className="input mono" value={soVideo ? "sem página, o vídeo aparece no projeto" : `/projeto/${slugAtual()}/demo`} disabled style={{ opacity: 0.6 }} />
              </AField>
            )}
          </FormSection>

          <FormSection title="página de demo">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              {([
                ["nenhuma", "nenhuma", "sem página /demo"],
                ["embebido", "mostrar algo", "corre dentro do site"],
                ["guia", "comandos", "guia de execução"],
              ] as const).map(([v, label, sub]) => {
                const active = form.demo_config.tipo === v;
                return (
                  <button key={v} type="button" onClick={() => updateDemo({ tipo: v })} style={{ background: active ? "var(--bg-2)" : "var(--bg-1)", border: `1px solid ${active ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--r-md)", padding: "12px 10px", cursor: "pointer", color: active ? "var(--fg)" : "var(--fg-3)", textAlign: "center", transition: "all 140ms var(--ease-out)" }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", marginTop: 4 }}>{sub}</div>
                  </button>
                );
              })}
            </div>

            {form.demo_config.tipo !== "nenhuma" && (
              <>
                <AField label="título da página">
                  <input className="input" value={lv(form.demo_config.titulo)} onChange={(e) => updateDemo({ titulo: withLang(form.demo_config.titulo, e.target.value) })} placeholder={ph(form.demo_config.titulo, form.demo_config.tipo === "guia" ? "ex.: Como Executar" : "ex.: Jogar")} />
                </AField>
                <AField label="introdução" hint="primeiro parágrafo da página">
                  <textarea className="textarea" rows={3} value={lv(form.demo_config.intro)} onChange={(e) => updateDemo({ intro: withLang(form.demo_config.intro, e.target.value) })} style={{ fontFamily: "var(--font-display)", fontSize: 13 }} placeholder={ph(form.demo_config.intro, "o que é, e o que o visitante precisa de saber antes de começar")} />
                </AField>
              </>
            )}

            {form.demo_config.tipo === "embebido" && (
              <>
                <AField label="url a embeber" hint="tem de permitir iframe">
                  <input className="input mono" value={form.demo_config.url} onChange={(e) => updateDemo({ url: e.target.value })} placeholder="https://…" />
                </AField>
                <AField label="vídeo" hint="aparece na página do projeto e pode ir sem url">
                  <input className="input mono" value={form.demo_config.video} onChange={(e) => updateDemo({ video: e.target.value })} placeholder="/videos/….mp4" />
                </AField>
                <AField label="etiqueta" hint="por cima do título, em maiúsculas">
                  <input className="input mono" value={lv(form.demo_config.etiqueta)} onChange={(e) => updateDemo({ etiqueta: withLang(form.demo_config.etiqueta, e.target.value) })} placeholder={ph(form.demo_config.etiqueta, "JOGAR NO BROWSER")} />
                </AField>
              </>
            )}

            {form.demo_config.tipo === "guia" && (
              <>
                {form.demo_config.passos.map((passo, i) => (
                  <div key={i} style={{ border: "1px solid var(--line)", borderRadius: "var(--r-md)", padding: 16, position: "relative", background: "var(--bg-1)" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                      <span className="mono" style={{ fontSize: 11, color: "var(--fg-3)", display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 18, height: 18, borderRadius: "50%", background: `color-mix(in srgb, ${passo.cor} 14%, transparent)`, color: passo.cor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>{i + 1}</span>
                        passo {i + 1}
                      </span>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button type="button" className="btn btn-icon" title="subir" disabled={i === 0} style={{ opacity: i === 0 ? 0.3 : 1 }} onClick={() => updateDemo({ passos: moveRow(form.demo_config.passos, i, -1) })}><Icon name="chevronLeft" size={13} style={{ transform: "rotate(90deg)" }} /></button>
                        <button type="button" className="btn btn-icon" title="descer" disabled={i === form.demo_config.passos.length - 1} style={{ opacity: i === form.demo_config.passos.length - 1 ? 0.3 : 1 }} onClick={() => updateDemo({ passos: moveRow(form.demo_config.passos, i, 1) })}><Icon name="chevronLeft" size={13} style={{ transform: "rotate(-90deg)" }} /></button>
                        <button type="button" className="btn btn-icon" title="remover passo" onClick={() => updateDemo({ passos: delRow(form.demo_config.passos, i) })}><Icon name="trash" size={13} /></button>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <input className="input" value={lv(passo.titulo)} onChange={(e) => updateDemo({ passos: updRow(form.demo_config.passos, i, { titulo: withLang(passo.titulo, e.target.value) }) })} placeholder={ph(passo.titulo, "título do passo (ex.: PASSO 1: Clonar e compilar)")} />
                      <textarea className="textarea" rows={2} value={lv(passo.descricao)} onChange={(e) => updateDemo({ passos: updRow(form.demo_config.passos, i, { descricao: withLang(passo.descricao, e.target.value) }) })} style={{ fontFamily: "var(--font-display)", fontSize: 13 }} placeholder={ph(passo.descricao, "o que este passo faz")} />

                      {passo.blocos.map((b, j) => (
                        <div key={j} style={{ border: "1px solid var(--line)", borderRadius: "var(--r-sm)", padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                          <div style={{ display: "flex", gap: 8 }}>
                            <input className="input mono" style={{ fontSize: 11 }} value={lv(b.label)} onChange={(e) => updateDemo({ passos: updRow(form.demo_config.passos, i, { blocos: updRow(passo.blocos, j, { label: withLang(b.label, e.target.value) }) }) })} placeholder={ph(b.label, "etiqueta (ex.: Ubuntu / Debian)")} />
                            <button type="button" className="btn btn-icon" title="remover bloco" onClick={() => updateDemo({ passos: updRow(form.demo_config.passos, i, { blocos: delRow(passo.blocos, j) }) })}><Icon name="trash" size={13} /></button>
                          </div>
                          <textarea className="textarea mono" rows={3} value={lv(b.cmd)} onChange={(e) => updateDemo({ passos: updRow(form.demo_config.passos, i, { blocos: updRow(passo.blocos, j, { cmd: withLang(b.cmd, e.target.value) }) }) })} style={{ fontSize: 12 }} placeholder={ph(b.cmd, "os comandos, um por linha")} />
                        </div>
                      ))}

                      <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11, alignSelf: "flex-start" }} onClick={() => updateDemo({ passos: updRow(form.demo_config.passos, i, { blocos: [...passo.blocos, BLOCO_VAZIO()] }) })}>
                        <Icon name="plus" size={12} /> bloco de comandos
                      </button>
                    </div>
                  </div>
                ))}

                <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11, alignSelf: "flex-start" }} onClick={() => updateDemo({ passos: [...form.demo_config.passos, PASSO_VAZIO(form.demo_config.passos.length)] })}>
                  <Icon name="plus" size={12} /> passo
                </button>

                <AField label="bloco de código-fonte" hint="opcional, aparece no fim">
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <input className="input mono" style={{ fontSize: 11 }} value={lv(form.demo_config.fonte.label)} onChange={(e) => updateDemo({ fonte: { ...form.demo_config.fonte, label: withLang(form.demo_config.fonte.label, e.target.value) } })} placeholder={ph(form.demo_config.fonte.label, "etiqueta (ex.: COMPILAR A PARTIR DO CÓDIGO-FONTE)")} />
                    <textarea className="textarea mono" rows={3} value={lv(form.demo_config.fonte.cmd)} onChange={(e) => updateDemo({ fonte: { ...form.demo_config.fonte, cmd: withLang(form.demo_config.fonte.cmd, e.target.value) } })} style={{ fontSize: 12 }} placeholder={ph(form.demo_config.fonte.cmd, "vazio = sem bloco")} />
                  </div>
                </AField>
              </>
            )}
          </FormSection>

          <FormSection title="aparência do cartão">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              {([["tall", "alto", "1 col × 2 linhas"], ["wide", "largo", "2 colunas"], ["small", "pequeno", "1 × 1"]] as const).map(([v, label, sub]) => {
                const active = form.featured === v;
                return (
                  <button key={v} type="button" onClick={() => update("featured", v)} style={{ background: active ? "var(--bg-2)" : "var(--bg-1)", border: `1px solid ${active ? "var(--accent)" : "var(--line)"}`, borderRadius: "var(--r-md)", padding: "12px 10px", cursor: "pointer", color: active ? "var(--fg)" : "var(--fg-3)", textAlign: "center", transition: "all 140ms var(--ease-out)" }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{label}</div>
                    <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", marginTop: 4 }}>{sub}</div>
                  </button>
                );
              })}
            </div>
            <AField label="cor de destaque" hint="brilho e detalhes do cartão">
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input type="color" value={form.accent} onChange={(e) => update("accent", e.target.value)} style={{ width: 42, height: 34, padding: 2, background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", cursor: "pointer" }} />
                <input className="input mono" value={form.accent} onChange={(e) => update("accent", e.target.value)} style={{ width: 120 }} />
              </div>
            </AField>
          </FormSection>

          <FormSection title="imagem">
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div style={{ width: 128, height: 92, borderRadius: "var(--r-md)", overflow: "hidden", border: "1px solid var(--line)", background: "var(--bg-1)", flexShrink: 0 }}>
                <ProjectThumb id={project?.id || ""} image={form.image} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <label className="btn" style={{ cursor: uploading ? "wait" : "pointer", opacity: uploading ? 0.7 : 1 }}>
                    <Icon name="upload" size={14} /> {uploading ? "a carregar…" : "carregar imagem"}
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" style={{ display: "none" }} onChange={onPickImage} disabled={uploading} />
                  </label>
                  <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11 }} onClick={() => setSvgOpen(!svgOpen)}>
                    <Icon name="code" size={12} /> {svgOpen ? "fechar editor SVG" : "colar código SVG"}
                  </button>
                </div>
                {svgOpen && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <textarea
                      className="textarea"
                      value={svgCode}
                      onChange={(e) => setSvgCode(e.target.value)}
                      rows={6}
                      placeholder={'<svg viewBox="0 0 180 160" xmlns="http://www.w3.org/2000/svg">…</svg>'}
                    />
                    <button type="button" className="btn" style={{ alignSelf: "flex-start" }} onClick={usarSvgColado} disabled={uploading || !svgCode.trim()}>
                      <Icon name="check" size={13} /> usar este SVG
                    </button>
                  </div>
                )}
                {form.image && (
                  <button type="button" className="btn btn-ghost mono" style={{ alignSelf: "flex-start", fontSize: 11 }} onClick={() => update("image", null)}>
                    <Icon name="trash" size={12} /> remover (volta à ilustração em código)
                  </button>
                )}
                {imgError && <div style={{ color: "var(--danger)", fontSize: 12 }}>{imgError}</div>}
                <div className="mono" style={{ fontSize: 10.5, color: "var(--fg-4)", lineHeight: 1.5 }}>
                  png · jpg · webp · svg até 4 MB — fica no Supabase Storage. Os SVG mantêm animações
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection title="galeria — página do projeto">
            {form.gallery.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {form.gallery.map((src, i) => (
                  <div key={src} style={{ position: "relative", width: 132 }}>
                    <div style={{ width: 132, height: 84, borderRadius: "var(--r-md)", overflow: "hidden", border: "1px solid var(--line)", background: "var(--bg-1)" }}>
                      <img src={src} alt={`galeria ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                      <button type="button" className="btn btn-icon" title="mover para trás" disabled={i === 0} style={{ opacity: i === 0 ? 0.3 : 1 }} onClick={() => update("gallery", moveRow(form.gallery, i, -1))}>
                        <Icon name="chevronLeft" size={12} />
                      </button>
                      <button type="button" className="btn btn-icon" title="remover" onClick={() => update("gallery", delRow(form.gallery, i))}>
                        <Icon name="trash" size={12} />
                      </button>
                      <button type="button" className="btn btn-icon" title="mover para a frente" disabled={i === form.gallery.length - 1} style={{ opacity: i === form.gallery.length - 1 ? 0.3 : 1 }} onClick={() => update("gallery", moveRow(form.gallery, i, 1))}>
                        <Icon name="chevronLeft" size={12} style={{ transform: "rotate(180deg)" }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <label className="btn" style={{ cursor: galUploading ? "wait" : "pointer", opacity: galUploading ? 0.7 : 1, alignSelf: "flex-start" }}>
              <Icon name="upload" size={14} /> {galUploading ? "a carregar…" : "carregar imagens"}
              <input type="file" multiple accept="image/png,image/jpeg,image/webp" style={{ display: "none" }} onChange={onPickGallery} disabled={galUploading} />
            </label>
            {galError && <div style={{ color: "var(--danger)", fontSize: 12 }}>{galError}</div>}
            <div className="mono" style={{ fontSize: 10.5, color: "var(--fg-4)", lineHeight: 1.5 }}>
              prints do projeto, mostrados por esta ordem na página: png · jpg · webp até 4 MB cada
            </div>
          </FormSection>

          <FormSection title="métricas do cartão">
            {form.metrics.map((m, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 34px", gap: 10, alignItems: "center" }}>
                <input className="input" value={lv(m.label)} onChange={(e) => update("metrics", updRow(form.metrics, i, { label: withLang(m.label, e.target.value) }))} placeholder={ph(m.label, "rótulo (ex.: nota final)")} />
                <input className="input mono" value={lv(m.value)} onChange={(e) => update("metrics", updRow(form.metrics, i, { value: withLang(m.value, e.target.value) }))} placeholder={ph(m.value, "valor (ex.: 94 / 100)")} />
                <button type="button" className="btn btn-icon" title="remover" onClick={() => update("metrics", delRow(form.metrics, i))}>
                  <Icon name="trash" size={13} />
                </button>
              </div>
            ))}
            {form.metrics.length < 3 && (
              <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11, alignSelf: "flex-start" }} onClick={() => update("metrics", [...form.metrics, { label: { pt: "", en: "" }, value: { pt: "", en: "" } }])}>
                <Icon name="plus" size={12} /> adicionar métrica
              </button>
            )}
          </FormSection>

          <FormSection title="equipa">
            <AField label="membros" hint="nomes separados por vírgulas, vazio = sem secção">
              <input className="input" value={form.team} onChange={(e) => update("team", e.target.value)} placeholder="Diogo Pinto, Rafael Marques" />
            </AField>
          </FormSection>

          <FormSection title="história — página do projeto">
            {form.story.map((s, i) => (
              <div key={i} style={{ border: "1px solid var(--line)", borderRadius: "var(--r-md)", padding: 14, display: "flex", flexDirection: "column", gap: 10, position: "relative" }}>
                <button type="button" className="btn btn-icon" title="remover passo" onClick={() => update("story", delRow(form.story, i))} style={{ position: "absolute", top: 10, right: 10 }}>
                  <Icon name="trash" size={13} />
                </button>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10, paddingRight: 40 }}>
                  <input className="input mono" value={lv(s.kind)} onChange={(e) => update("story", updRow(form.story, i, { kind: withLang(s.kind, e.target.value) }))} placeholder={ph(s.kind, "etiqueta (ex.: o desafio)")} />
                  <input className="input" value={lv(s.title)} onChange={(e) => update("story", updRow(form.story, i, { title: withLang(s.title, e.target.value) }))} placeholder={ph(s.title, "título do passo")} />
                </div>
                <textarea className="textarea" value={lv(s.body)} onChange={(e) => update("story", updRow(form.story, i, { body: withLang(s.body, e.target.value) }))} rows={3} style={{ fontFamily: "var(--font-display)", fontSize: 13 }} placeholder={ph(s.body, "texto do passo")} />
              </div>
            ))}
            <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11, alignSelf: "flex-start" }} onClick={() => update("story", [...form.story, { kind: { pt: "", en: "" }, title: { pt: "", en: "" }, body: { pt: "", en: "" } }])}>
              <Icon name="plus" size={12} /> adicionar passo
            </button>
          </FormSection>

          <FormSection title="como está feito — página do projeto">
            {form.build.map((b, i) => (
              <div key={i} style={{ border: "1px solid var(--line)", borderRadius: "var(--r-md)", padding: 14, display: "flex", flexDirection: "column", gap: 10, position: "relative" }}>
                <button type="button" className="btn btn-icon" title="remover ponto" onClick={() => update("build", delRow(form.build, i))} style={{ position: "absolute", top: 10, right: 10 }}>
                  <Icon name="trash" size={13} />
                </button>
                <input className="input" value={lv(b.title)} onChange={(e) => update("build", updRow(form.build, i, { title: withLang(b.title, e.target.value) }))} placeholder={ph(b.title, "título (ex.: Máquina de estados)")} style={{ marginRight: 40 }} />
                <textarea className="textarea" value={lv(b.body)} onChange={(e) => update("build", updRow(form.build, i, { body: withLang(b.body, e.target.value) }))} rows={3} style={{ fontFamily: "var(--font-display)", fontSize: 13 }} placeholder={ph(b.body, "descrição")} />
              </div>
            ))}
            <button type="button" className="btn btn-ghost mono" style={{ fontSize: 11, alignSelf: "flex-start" }} onClick={() => update("build", [...form.build, { title: { pt: "", en: "" }, body: { pt: "", en: "" } }])}>
              <Icon name="plus" size={12} /> adicionar ponto
            </button>
          </FormSection>

          <div className="mono" style={{ fontSize: 11, color: "var(--fg-4)", lineHeight: 1.6 }}>
            nota: o seletor de idioma no topo alterna os textos entre PT e EN;
            campos EN vazios mostram o texto PT no site.
          </div>
        </div>

        {/* pré-visualização do cartão */}
        <aside style={{ position: "sticky", top: 32, alignSelf: "start" }}>
          <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>pré-visualização do cartão</div>
          {(() => {
            const metricsFilled = form.metrics.filter((m) => m.label.pt.trim() && m.value.pt.trim());
            const teamNames = form.team.split(",").map((t) => t.trim()).filter(Boolean);
            return (
              <div style={{ background: "var(--bg-1)", border: `1px solid ${form.status === "hidden" ? "var(--warn)" : "var(--line)"}`, borderRadius: "var(--r-lg)", overflow: "hidden", opacity: form.status === "hidden" ? 0.7 : 1, boxShadow: `0 0 0 1px ${form.accent}22, 0 0 24px ${form.accent}18` }}>
                <div style={{ height: 110, borderBottom: "1px solid var(--line)", position: "relative", background: "var(--bg-2)" }}>
                  <ProjectThumb id={project?.id || ""} image={form.image} largo={form.featured === "wide"} />
                  <span className="mono" style={{ position: "absolute", top: 8, right: 8, fontSize: 9, padding: "2px 6px", borderRadius: 4, background: "var(--glass)", backdropFilter: "blur(6px)", border: "1px solid var(--line)", color: "var(--fg-2)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {form.featured === "tall" ? "alto" : form.featured === "wide" ? "largo" : "pequeno"}
                  </span>
                  {form.status === "hidden" && (
                    <span className="mono" style={{ position: "absolute", top: 8, left: 8, fontSize: 9, padding: "2px 6px", borderRadius: 4, background: "var(--glass)", border: "1px solid var(--warn)", color: "var(--warn)", textTransform: "uppercase", letterSpacing: "0.08em" }}>oculto</span>
                  )}
                </div>
                <div style={{ padding: 14 }}>
                  <div className="mono" style={{ fontSize: 10, color: "var(--fg-3)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 5, height: 5, borderRadius: 999, background: form.accent, boxShadow: `0 0 6px ${form.accent}` }} />
                    {form.year || "—"} · {disp(form.role) || "—"}
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 500, letterSpacing: "-0.02em" }}>{form.title || "Sem título"}</div>
                  <div style={{ fontSize: 12, color: "var(--fg-2)", marginTop: 5, marginBottom: 10 }}>{disp(form.tagline) || "—"}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {form.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 4).map((t) => (
                      <span key={t} className="tag">{t}</span>
                    ))}
                  </div>
                  {metricsFilled.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: `repeat(${metricsFilled.length}, 1fr)`, gap: 8, marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
                      {metricsFilled.map((m, i) => (
                        <div key={i}>
                          <div className="mono" style={{ fontSize: 13, color: "var(--fg)" }}>{disp(m.value)}</div>
                          <div className="mono" style={{ fontSize: 9, color: "var(--fg-4)", textTransform: "uppercase", letterSpacing: "0.08em", marginTop: 2 }}>{disp(m.label)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {teamNames.length > 0 && (
                    <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", marginTop: 10 }}>
                      equipa: {teamNames.join(" · ")}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
          <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", marginTop: 12, lineHeight: 1.6 }}>
            história: {form.story.filter((s) => s.title.pt.trim() || s.body.pt.trim()).length} passo(s) ·
            arquitetura: {form.build.filter((b) => b.title.pt.trim() || b.body.pt.trim()).length} ponto(s) ·
            galeria: {form.gallery.length} imagem(ns)
          </div>
        </aside>
      </div>
    </div>
  );
}

function VisibilityToggle({ value, onChange }: { value: "published" | "hidden"; onChange: (v: "published" | "hidden") => void }) {
  const opts = [
    { v: "published" as const, label: "Publicado", sub: "Visível na página inicial.", color: "var(--success)" },
    { v: "hidden" as const, label: "Oculto", sub: "Apenas visível no admin.", color: "var(--warn)" },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      {opts.map((o) => {
        const active = value === o.v;
        return (
          <button key={o.v} type="button" onClick={() => onChange(o.v)} style={{ background: active ? "var(--bg-2)" : "var(--bg-1)", border: `1px solid ${active ? o.color : "var(--line)"}`, borderRadius: "var(--r-md)", padding: 14, textAlign: "left", color: "var(--fg)", cursor: "pointer", transition: "all 140ms var(--ease-out)", boxShadow: active ? `0 0 0 3px ${o.color === "var(--success)" ? "rgba(110,231,168,0.13)" : "rgba(255,180,84,0.13)"}` : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: o.color, boxShadow: active ? `0 0 8px ${o.color}` : "none" }} />
              <span style={{ fontSize: 14, fontWeight: 500 }}>{o.label}</span>
              {active && <Icon name="check" size={13} style={{ marginLeft: "auto", color: o.color }} />}
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-3)", lineHeight: 1.4 }}>{o.sub}</div>
          </button>
        );
      })}
    </div>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mono" style={{ fontSize: 10, color: "var(--fg-4)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{children}</div>
    </section>
  );
}

function AField({ label, hint, icon, children }: { label: string; hint?: string; icon?: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: "var(--fg-2)", display: "flex", alignItems: "center", gap: 6 }}>
          {icon && <Icon name={icon} size={11} />} {label}
        </span>
        {hint && <span className="mono" style={{ fontSize: 10, color: "var(--fg-4)" }}>{hint}</span>}
      </div>
      {children}
    </label>
  );
}
