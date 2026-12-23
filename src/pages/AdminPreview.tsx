import { useEffect, useState, type ReactNode } from "react";
import Icon from "../components/Icon";
import ThemeToggle from "../components/ThemeToggle";
import type { Project } from "../data";
import { temPaginaDemo } from "../demoForm";
import { EdicaoContext, type Edicao } from "../edicao";
import { LangFixo, type Lang } from "../lang";
import { BentoCard } from "./Home";
import { ProjectPage } from "./Project";
import { DemoPage } from "./ProjectDemo";

type Pagina = "cartao" | "projeto" | "demo";

export default function AdminPreview({ project, edicao, lang, setLang, setAccent, setStatus, porGuardar, aGuardar, erro, onGuardar, onFormulario, onFechar }: {
  project: Project;
  edicao: Edicao;
  lang: Lang;
  setLang: (l: Lang) => void;
  setAccent: (cor: string) => void;
  setStatus: (s: Project["status"]) => void;
  porGuardar: boolean;
  aGuardar: boolean;
  erro: string | null;
  onGuardar: () => void;
  onFormulario: () => void;
  onFechar: () => void;
}) {
  const [escolhida, setPagina] = useState<Pagina>("projeto");
  const temDemo = temPaginaDemo(project.demo_config);
  const pagina = escolhida === "demo" && !temDemo ? "projeto" : escolhida;
  const oculto = project.status === "hidden";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onGuardar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onGuardar]);

  // os links não saem daqui; os que ligam o projeto à demo trocam de separador
  const travarLinks = (e: React.MouseEvent) => {
    const link = (e.target as Element).closest("a");
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    const destino = link.getAttribute("href");
    if (temDemo && destino === `/projeto/${project.slug}/demo`) setPagina("demo");
    else if (destino === `/projeto/${project.slug}`) setPagina("projeto");
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 210, background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <div className="preview-barra">
        <button type="button" className="btn btn-ghost" onClick={onFormulario}>
          <Icon name="chevronLeft" size={13} /> formulário
        </button>

        <Grupo>
          <Opcao ativa={pagina === "projeto"} onClick={() => setPagina("projeto")}>página</Opcao>
          <Opcao ativa={pagina === "cartao"} onClick={() => setPagina("cartao")}>cartão</Opcao>
          {temDemo && <Opcao ativa={pagina === "demo"} onClick={() => setPagina("demo")}>demo</Opcao>}
        </Grupo>

        <Grupo>
          <Opcao ativa={lang === "pt"} onClick={() => setLang("pt")}>PT</Opcao>
          <Opcao ativa={lang === "en"} onClick={() => setLang("en")}>EN</Opcao>
        </Grupo>

        <input type="color" value={project.accent} onChange={(e) => setAccent(e.target.value)} title="cor de destaque" aria-label="cor de destaque" style={{ width: 34, height: 30, padding: 2, background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", cursor: "pointer" }} />
        <ThemeToggle />

        <span className="mono" role="status" style={{ marginLeft: "auto", fontSize: 11, color: erro ? "var(--danger)" : porGuardar ? "var(--warn)" : "var(--fg-4)" }}>
          {erro ?? (porGuardar ? "alterações por guardar" : "tudo guardado")}
        </span>

        <button type="button" className="btn mono" style={{ fontSize: 11 }} onClick={() => setStatus(oculto ? "published" : "hidden")} title="muda a visibilidade, mas só depois de guardar">
          <span style={{ width: 7, height: 7, borderRadius: 999, background: oculto ? "var(--warn)" : "var(--success)" }} />
          {oculto ? "oculto" : "publicado"}
        </button>
        <button type="button" className="btn btn-primary" onClick={onGuardar} disabled={aGuardar || !project.title} title={oculto ? "Ctrl+S" : "Ctrl+S · fica logo visível no site"}>
          <Icon name="check" size={14} /> {aGuardar ? "a guardar…" : "guardar"}
        </button>
        <button type="button" className="btn btn-icon" onClick={onFechar} title="voltar aos projetos" aria-label="voltar aos projetos">
          <Icon name="close" size={14} />
        </button>
      </div>

      <div key={pagina} onClickCapture={travarLinks} style={{ flex: 1, minHeight: 0, overflow: "auto", position: "relative" }}>
        <LangFixo lang={lang}>
          <EdicaoContext.Provider value={edicao}>
            {pagina === "projeto" && <ProjectPage project={project} />}
            {pagina === "demo" && project.demo_config && <DemoPage project={project} demo={project.demo_config} />}
            {pagina === "cartao" && (
              <div className="container" style={{ paddingTop: 48, paddingBottom: 48 }}>
                <div className="projects-grid" style={{ "--cols": 3 } as React.CSSProperties}>
                  <BentoCard project={project} size={project.featured} />
                </div>
                {project.featured === "tall" && (
                  <p style={{ fontSize: 13, color: "var(--fg-3)" }}>
                    O cartão alto mostra o resumo. A frase curta aparece em «a seguir», nas outras páginas, e edita-se no formulário.
                  </p>
                )}
              </div>
            )}
          </EdicaoContext.Provider>
        </LangFixo>
      </div>
    </div>
  );
}

function Grupo({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", border: "1px solid var(--line)", borderRadius: "var(--r-md)", overflow: "hidden" }}>{children}</div>;
}

function Opcao({ ativa, onClick, children }: { ativa: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="mono" aria-pressed={ativa} onClick={onClick} style={{ border: 0, padding: "7px 12px", fontSize: 11, cursor: "pointer", background: ativa ? "var(--bg-3)" : "transparent", color: ativa ? "var(--fg)" : "var(--fg-3)" }}>
      {children}
    </button>
  );
}
