import { useLayoutEffect, useRef } from "react";
import { loc, type Localized } from "../data";
import { useEdicao } from "../edicao";
import { useLang } from "../lang";
import type { Campo } from "../projetoForm";
import Icon from "./Icon";

// Texto do site. Na pré-visualização do admin passa a poder ser escrito no sítio.
export default function Editavel({ campo, valor, vazio = "escrever…", linhas = false }: { campo: Campo; valor: Localized; vazio?: string; linhas?: boolean }) {
  const { lang } = useLang();
  const edicao = useEdicao();
  const texto = loc(valor, lang);
  if (!edicao) return <>{texto}</>;
  return <CampoEditavel texto={texto} vazio={vazio} linhas={linhas} onChange={(v) => edicao.alterar(campo, v)} />;
}

function CampoEditavel({ texto, vazio, linhas, onChange }: { texto: string; vazio: string; linhas: boolean; onChange: (v: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);

  // enquanto se escreve quem manda é o browser; reescrever o texto aqui punha
  // o cursor no início a cada tecla
  const sincronizar = () => {
    const el = ref.current;
    if (el && el.textContent !== texto) el.textContent = texto;
  };
  useLayoutEffect(() => {
    if (document.activeElement !== ref.current) sincronizar();
  });

  return (
    <span
      ref={ref}
      className="editavel"
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={vazio}
      data-vazio={vazio}
      spellCheck
      onInput={(e) => {
        const v = e.currentTarget.textContent ?? "";
        onChange(linhas ? v : v.replace(/\s*\n\s*/g, " "));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" || (e.key === "Enter" && !linhas)) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onBlur={sincronizar}
    />
  );
}

export function BotaoAdicionar({ lista, children }: { lista: Campo; children: string }) {
  const edicao = useEdicao();
  if (!edicao) return null;
  return (
    <button type="button" className="btn btn-ghost mono editar-acao" onClick={() => edicao.adicionar(lista)}>
      <Icon name="plus" size={12} /> {children}
    </button>
  );
}

export function BotaoRemover({ item, title, fora = false }: { item: Campo; title: string; fora?: boolean }) {
  const edicao = useEdicao();
  if (!edicao) return null;
  return (
    <button type="button" className={`editar-remover${fora ? " fora" : ""}`} title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); edicao.remover(item); }}>
      <Icon name="close" size={10} />
    </button>
  );
}

export function BotaoImagem({ galeria = false }: { galeria?: boolean }) {
  const edicao = useEdicao();
  if (!edicao) return null;
  return (
    <label className="btn mono editar-acao" style={{ cursor: edicao.ocupado ? "wait" : "pointer" }}>
      <Icon name="upload" size={12} /> {edicao.ocupado ? "a carregar…" : galeria ? "juntar imagens" : "trocar imagem"}
      <input
        type="file"
        multiple={galeria}
        accept="image/png,image/jpeg,image/webp"
        disabled={edicao.ocupado}
        style={{ display: "none" }}
        onChange={(e) => {
          const ficheiros = Array.from(e.target.files || []);
          e.target.value = "";
          if (ficheiros.length === 0) return;
          if (galeria) edicao.enviarGaleria(ficheiros);
          else edicao.enviarImagem(ficheiros[0]);
        }}
      />
    </label>
  );
}

// linha com um endereço, que no site só existe como destino de um botão
export function LinkEditavel({ campo, valor, rotulo }: { campo: Campo; valor: string; rotulo: string }) {
  if (!useEdicao()) return null;
  return (
    <div className="mono" style={{ fontSize: 11, color: "var(--fg-3)", marginTop: 8, overflowWrap: "anywhere" }}>
      {rotulo}: <Editavel campo={campo} valor={valor} vazio="sem link, clicar para escrever" />
    </div>
  );
}
