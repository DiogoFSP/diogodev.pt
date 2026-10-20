import type { FC, ReactElement } from "react";
import { useLang } from "../lang";


// a caixa da miniatura num cartao largo mede cerca de 777x123 (racio 6,3)
// em ecra grande e 550x123 (4,5) em ecra medio, por isso a versao larga e
// uma faixa fina: 320x58 fica no meio dos dois e quase nao corta.
const FAIXA_W = 320;
const FAIXA_H = 58;

function Thumb4inlineLargo() {
  const cells = [];
  const preenchidas: Record<string, "y" | "r"> = {
    "1-1": "y", "2-1": "r", "3-1": "y", "3-0": "r",
    "4-1": "y", "4-0": "y", "5-1": "r", "6-1": "y",
  };
  const dx = (FAIXA_W - 7 * 22) / 2;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 7; c++) {
      const f = preenchidas[`${c}-${r}`];
      cells.push(
        <circle key={`${c}-${r}`} cx={dx + 11 + c * 22} cy={24 + r * 20} r="8"
          fill={f === "y" ? "#FFB454" : f === "r" ? "#FF6B6B" : "transparent"}
          stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${FAIXA_W} ${FAIXA_H}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="g4iL" cx="0.7" cy="0.4" r="0.9">
          <stop offset="0" stopColor="#FFB454" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FFB454" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={FAIXA_W} height={FAIXA_H} fill="url(#g4iL)" />
      <g>{cells}</g>
      <circle cx={dx + 11 + 5 * 22} cy="-8" r="8" fill="#FFB454">
        <animate attributeName="cy" values="-8;-8;24;24" keyTimes="0;0.35;0.75;1" dur="3.2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

function Thumb4inline({ largo }: { largo?: boolean }) {
  if (largo) return <Thumb4inlineLargo />;
  const filled: Record<string, "y" | "r"> = {
    "1-5": "y", "2-5": "r", "3-5": "y", "3-4": "r",
    "4-5": "y", "4-4": "y", "4-3": "r", "5-5": "r",
  };
  const cells = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const k = `${c}-${r}`;
      const f = filled[k];
      cells.push(
        <circle key={k} cx={20 + c * 22} cy={20 + r * 22} r="8"
          fill={f === "y" ? "#FFB454" : f === "r" ? "#FF6B6B" : "transparent"}
          stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      );
    }
  }
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="g4iN" cx="0.7" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFB454" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FFB454" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="180" height="160" fill="url(#g4iN)" />
      <g>{cells}</g>
      <circle cx="130" cy="-4" r="8" fill="#FFB454">
        <animate attributeName="cy" values="-4;42;42;42" keyTimes="0;0.4;0.6;1" dur="3s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

function ThumbDeepSeaLargo() {
  const tile = 20;
  const cols = FAIXA_W / tile;
  const rochas: [number, number][] = [
    [0, 0], [0, 2], [1, 1],
    [cols - 1, 0], [cols - 1, 1], [cols - 2, 2],
    [6, 0], [9, 2], [12, 0],
  ];
  const linhas = [];
  for (let i = 1; i < cols; i++) linhas.push(<line key={`v${i}`} x1={i * tile} y1="0" x2={i * tile} y2={FAIXA_H} />);
  for (let i = 1; i < 3; i++) linhas.push(<line key={`h${i}`} x1="0" y1={i * tile} x2={FAIXA_W} y2={i * tile} />);
  return (
    <svg viewBox={`0 0 ${FAIXA_W} ${FAIXA_H}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <rect width={FAIXA_W} height={FAIXA_H} fill="#3E5F7E" />
      <g stroke="rgba(255,255,255,0.08)" strokeWidth="1">{linhas}</g>
      {rochas.map(([c, r]) => (
        <rect key={`${c}-${r}`} x={c * tile} y={r * tile} width={tile} height={tile}
          fill="#232E28" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      ))}

      <g transform="translate(58,4)">
        <animateTransform attributeName="transform" type="translate" values="58,4; 58,7; 58,4" dur="2.8s" repeatCount="indefinite" />
        <circle cx="0" cy="18" r="8" fill="#F2789B" />
        <circle cx="-3" cy="16" r="1.4" fill="#2B2B33" />
        <circle cx="3" cy="16" r="1.4" fill="#2B2B33" />
        <g stroke="#F2789B" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M-6 24 q-3 5 1 8" /><path d="M-1 26 q-1 5 2 8" /><path d="M3 26 q2 5 -1 8" /><path d="M7 24 q4 4 1 8" />
        </g>
      </g>

      <g stroke="#E8F1F8" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M126 20 q3 -3 6 0 t6 0" /><path d="M126 26 q3 -3 6 0 t6 0" /><path d="M126 32 q3 -3 6 0 t6 0" />
      </g>

      <g transform="translate(84,0)">
        <animateTransform attributeName="transform" type="translate" values="84,0; 84,-3; 84,0" dur="3.4s" repeatCount="indefinite" />
        <rect x="106" y="20" width="26" height="15" rx="5" fill="#D7DDE3" stroke="#5EBFFF" strokeWidth="0.8" />
        <circle cx="119" cy="27" r="4.5" fill="#5EBFFF" opacity="0.9" />
        <rect x="102" y="24" width="5" height="8" rx="2" fill="#3A4A5A" />
        <rect x="131" y="24" width="5" height="8" rx="2" fill="#3A4A5A" />
      </g>

      <g transform="translate(244,20)">
        <path d="M6 0 L14 2 L18 9 L14 16 L5 17 L0 10 L2 3 Z" fill="#C9A23F" stroke="#8A6D25" strokeWidth="0.8" />
        <path d="M6 4 L9 6 L7 9 Z" fill="#FFE08A" />
        <circle cx="16" cy="3" r="1.2" fill="#FFF3C4">
          <animate attributeName="opacity" values="1;0;1" dur="2s" repeatCount="indefinite" />
        </circle>
      </g>

      <g transform="translate(276,22)">
        <rect x="0" y="0" width="36" height="4" rx="2" fill="#2B2B33" />
        <rect x="0" y="0" width="24" height="4" rx="2" fill="#F0A63C" />
        <rect x="0" y="7" width="36" height="4" rx="2" fill="#2B2B33" />
        <rect x="0" y="7" width="33" height="4" rx="2" fill="#57C785" />
      </g>
    </svg>
  );
}

function ThumbDeepSea({ largo }: { largo?: boolean }) {
  if (largo) return <ThumbDeepSeaLargo />;
  const tile = 20;
  const rocks: [number, number][] = [
    [0, 0], [0, 1], [0, 3], [0, 4], [0, 6], [0, 7],
    [1, 0], [1, 2], [1, 5], [1, 7],
    [7, 0], [7, 3], [7, 6],
    [8, 0], [8, 1], [8, 2], [8, 4], [8, 5], [8, 7],
  ];
  const gridLines = [];
  for (let i = 1; i < 9; i++) {
    gridLines.push(<line key={`v${i}`} x1={i * tile} y1="0" x2={i * tile} y2="160" />);
  }
  for (let i = 1; i < 8; i++) {
    gridLines.push(<line key={`h${i}`} x1="0" y1={i * tile} x2="180" y2={i * tile} />);
  }
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <rect width="180" height="160" fill="#3E5F7E" />
      <g stroke="rgba(255,255,255,0.08)" strokeWidth="1">{gridLines}</g>

      {rocks.map(([c, r]) => (
        <rect key={`${c}-${r}`} x={c * tile} y={r * tile} width={tile} height={tile}
          fill="#232E28" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      ))}

      <g stroke="#E8F1F8" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M64 106 q3 -3 6 0 t6 0" />
        <path d="M64 111 q3 -3 6 0 t6 0" />
        <path d="M64 116 q3 -3 6 0 t6 0" />
      </g>

      <g>
        <animateTransform attributeName="transform" type="translate" values="0,0; 0,3; 0,0" dur="2.8s" repeatCount="indefinite" />
        <circle cx="50" cy="52" r="8" fill="#F2789B" />
        <circle cx="47" cy="50" r="1.4" fill="#2B2B33" />
        <circle cx="53" cy="50" r="1.4" fill="#2B2B33" />
        <g stroke="#F2789B" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M44 58 q-3 5 1 8" />
          <path d="M49 60 q-1 5 2 8" />
          <path d="M53 60 q2 5 -1 8" />
          <path d="M57 58 q4 4 1 8" />
        </g>
      </g>

      <g>
        <animateTransform attributeName="transform" type="translate" values="0,0; 0,-3; 0,0" dur="3.4s" repeatCount="indefinite" />
        <rect x="106" y="26" width="26" height="15" rx="5" fill="#D7DDE3" stroke="#5EBFFF" strokeWidth="0.8" />
        <circle cx="119" cy="33" r="4.5" fill="#5EBFFF" opacity="0.9" />
        <rect x="102" y="30" width="5" height="8" rx="2" fill="#3A4A5A" />
        <rect x="131" y="30" width="5" height="8" rx="2" fill="#3A4A5A" />
        <circle cx="110" cy="29" r="1.2" fill="#FFE08A">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
      </g>

      <g transform="translate(112,116)">
        <path d="M6 0 L14 2 L18 9 L14 16 L5 17 L0 10 L2 3 Z" fill="#C9A23F" stroke="#8A6D25" strokeWidth="0.8" />
        <path d="M6 4 L9 6 L7 9 Z" fill="#FFE08A" />
        <path d="M11 10 L14 11 L12 14 Z" fill="#FFE08A" />
        <circle cx="16" cy="3" r="1.2" fill="#FFF3C4">
          <animate attributeName="opacity" values="1;0;1" dur="2s" repeatCount="indefinite" />
        </circle>
      </g>

      <g transform="translate(122,146)">
        <rect x="0" y="0" width="50" height="4" rx="2" fill="#2B2B33" />
        <rect x="0" y="0" width="34" height="4" rx="2" fill="#F0A63C" />
        <rect x="0" y="7" width="50" height="4" rx="2" fill="#2B2B33" />
        <rect x="0" y="7" width="46" height="4" rx="2" fill="#57C785" />
      </g>
    </svg>
  );
}

function ThumbPortfolioLargo() {
  const { t } = useLang();
  const cores = ["#5EBFFF", "#FFB454", "#C084FC", "#6EE7A8"];
  return (
    <svg viewBox={`0 0 ${FAIXA_W} ${FAIXA_H}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="gpfL" cx="0.25" cy="0.3" r="1">
          <stop offset="0" stopColor="#6EE7A8" stopOpacity="0.14" />
          <stop offset="1" stopColor="#6EE7A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={FAIXA_W} height={FAIXA_H} fill="#0F0F11" />
      <rect width={FAIXA_W} height={FAIXA_H} fill="url(#gpfL)" />

      <rect x="10" y="6" width={FAIXA_W - 20} height={FAIXA_H - 12} rx="6" fill="#141417" stroke="#2A2A31" />

      {/* a etiqueta do cartao ocupa o canto superior esquerdo, por isso o
          conteudo comeca abaixo dela */}
      <text x="22" y="42" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#F5F5F7">{t("Olá, sou o Diogo", "Hi, I'm Diogo")}</text>

      {cores.map((cor, i) => {
        const x = 158 + i * 40;
        return (
          <g key={i}>
            <rect x={x} y="12" width="32" height="34" rx="4" fill="#0F0F11" stroke="#2A2A31" />
            <rect x={x + 5} y="18" width="16" height="3" rx="1.5" fill={cor} />
            <rect x={x + 5} y="26" width="22" height="3" rx="1.5" fill="#2A2A31" />
            <rect x={x + 5} y="33" width="18" height="3" rx="1.5" fill="#2A2A31" />
          </g>
        );
      })}
    </svg>
  );
}

function ThumbPortfolio({ largo }: { largo?: boolean }) {
  const { t } = useLang();
  if (largo) return <ThumbPortfolioLargo />;
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="gpfN" cx="0.3" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#6EE7A8" stopOpacity="0.14" />
          <stop offset="1" stopColor="#6EE7A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="180" height="160" fill="#0F0F11" />
      <rect width="180" height="160" fill="url(#gpfN)" />

      <rect x="18" y="18" width="144" height="124" rx="8" fill="#141417" stroke="#2A2A31" />
      <circle cx="32" cy="30" r="2.5" fill="#3A3A40" />
      <circle cx="41" cy="30" r="2.5" fill="#3A3A40" />
      <circle cx="50" cy="30" r="2.5" fill="#3A3A40" />
      <rect x="62" y="24" width="88" height="12" rx="6" fill="#0F0F11" stroke="#1F1F24" />
      <text x="70" y="33" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#6EE7A8">diogodev.pt</text>

      <text x="32" y="66" fontFamily="JetBrains Mono, monospace" fontSize="12" fill="#F5F5F7">{t("Olá, sou o Diogo", "Hi, I'm Diogo")}</text>
      <rect x="32" y="76" width="96" height="4" rx="2" fill="#2A2A31" />
      <rect x="32" y="84" width="72" height="4" rx="2" fill="#2A2A31" />

      <rect x="32" y="98" width="52" height="32" rx="4" fill="#0F0F11" stroke="#2A2A31" />
      <rect x="38" y="104" width="24" height="3" rx="1.5" fill="#5EBFFF" />
      <rect x="38" y="112" width="34" height="3" rx="1.5" fill="#2A2A31" />
      <rect x="38" y="118" width="28" height="3" rx="1.5" fill="#2A2A31" />
      <rect x="92" y="98" width="52" height="32" rx="4" fill="#0F0F11" stroke="#2A2A31" />
      <rect x="98" y="104" width="24" height="3" rx="1.5" fill="#FFB454" />
      <rect x="98" y="112" width="34" height="3" rx="1.5" fill="#2A2A31" />
      <rect x="98" y="118" width="28" height="3" rx="1.5" fill="#2A2A31" />
    </svg>
  );
}

const RUIDO_COPA = [0, -4, 4, 0, -4, 8, 0, 4];

function ThumbBitQuest({ largo }: { largo?: boolean }) {
  const CEU_ALTO = "#F4F9FD", CEU_BAIXO = "#DCE6EF";
  const LONGE = "#B3C0CC", MEIO = "#83909B", ARVORES = "#424F5A", ESCURO = "#0E0E0E";
  const PEDRA = "#615F6C", PEDRA_ESC = "#454448";
  const OURO = "#F0C051", OURO_CLARO = "#F7E588", LARANJA = "#EE883A";
  const W = largo ? FAIXA_W : 180, H = largo ? FAIXA_H : 160, P = 4, COLS = W / P;

  let n = 0;
  const b = (x: number, y: number, w: number, h: number, f: string) => (
    <rect key={n++} x={x} y={y} width={w} height={h} fill={f} />
  );
  const q = (v: number) => Math.round(v / P) * P;

  const camada = (base: number, amp: number, freq: number, fase: number, cor: string) => {
    const out: ReactElement[] = [];
    for (let i = 0; i < COLS; i++) {
      const y = q(base - amp * Math.sin((i / COLS) * Math.PI * freq + fase));
      out.push(b(i * P, y, P, H - y, cor));
    }
    return out;
  };

  const torre = (x: number, topo: number, larg: number, base: number) => [
    b(x, topo + 12, larg, base - topo - 12, LONGE),
    b(x + larg / 4, topo, larg / 2, 12, LONGE),
    b(x + larg / 2 - 2, topo - 8, 4, 8, LONGE),
  ];

  const pinheiro = (x: number, base: number, h: number) => {
    const out: ReactElement[] = [];
    for (let i = 0; i < h / P; i++) {
      const larg = P * (1 + 2 * Math.floor(i / 3));
      out.push(b(x - larg / 2, base - h + i * P, larg, P, ARVORES));
    }
    out.push(b(x - 2, base, 4, 6, ARVORES));
    return out;
  };

  const copa = () => {
    const out: ReactElement[] = [];
    const alturaMax = largo ? 10 : 22;
    for (let i = 0; i < COLS; i++) {
      const arco = q(4 + alturaMax * Math.pow((2 * i) / (COLS - 1) - 1, 2));
      const ruido = largo ? RUIDO_COPA[Math.floor(i / 2) % RUIDO_COPA.length] / 2 : RUIDO_COPA[Math.floor(i / 2) % RUIDO_COPA.length];
      out.push(b(i * P, 0, P, Math.max(4, arco + ruido), ESCURO));
    }
    return out;
  };

  const GLIFOS: Record<string, string[]> = {
    B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  };
  const letra = (car: string, x: number, y: number, s = 4) => {
    const g = GLIFOS[car];
    const contorno: ReactElement[] = [];
    const cheio: ReactElement[] = [];
    g.forEach((linha, ly) =>
      [...linha].forEach((c, lx) => {
        if (c !== "1") return;
        contorno.push(b(x + lx * s - 1, y + ly * s - 1, s + 2, s + 2, ESCURO));
        cheio.push(b(x + lx * s, y + ly * s, s, s, ly < 2 ? OURO_CLARO : OURO));
      })
    );
    return [...contorno, ...cheio];
  };

  const yFar = largo ? 34 : 88, yMid = largo ? 42 : 106, yChao = largo ? 48 : 118;
  const yBarra = largo ? 44 : 124, yPinhos = largo ? 50 : 120;

  const barra = () => {
    if (largo) return [];
    const y = yBarra, x = 16, larg = W - 2 * x, alt = 22;
    const out: ReactElement[] = [b(x - 2, y - 2, larg + 4, alt + 4, PEDRA_ESC), b(x, y, larg, alt, PEDRA)];
    for (let i = 0; i < larg / 8; i++) {
      out.push(b(x + i * 8 + (i % 2) * 4, y + (i % 3) * 7, 1, 7, PEDRA_ESC));
    }
    const passo = largo ? 46 : 36;
    const cx = [0, 1, 2, 3].map((i) => W / 2 + (i - 1.5) * passo);
    out.push(b(cx[0] - 6, y + 10, 12, 8, "#C8CDD4"), b(cx[0] - 8, y + 6, 16, 4, LARANJA), b(cx[0] - 2, y + 13, 4, 5, PEDRA_ESC));
    out.push(b(cx[1] - 6, y + 7, 12, 11, "#4A78C8"), b(cx[1] - 4, y + 11, 8, 5, "#E8B24A"), b(cx[1] - 3, y + 4, 6, 3, "#3A5FA0"));
    out.push(b(cx[2] - 6, y + 8, 12, 10, "#C9A05A"), b(cx[2] - 3, y + 5, 6, 3, "#8A6A3A"), b(cx[2] - 2, y + 11, 4, 4, OURO_CLARO));
    out.push(b(cx[3] - 3, y + 5, 6, 6, ESCURO), b(cx[3] - 6, y + 12, 12, 6, ESCURO));
    return out;
  };

  const escala = 4;
  const lx = Math.round((W - 12 * escala) / 2);
  const ly = largo ? 8 : 40;
  const pinhos: [number, number][] = largo
    ? [[14, 16], [40, 12], [66, 18], [92, 12], [118, 16], [200, 14], [226, 18], [252, 12], [278, 16], [304, 14]]
    : [[14, 36], [38, 28], [60, 32], [86, 24], [110, 36], [136, 28], [164, 32]];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: "100%", height: "100%" }}
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id={`bqceu${largo ? "L" : "N"}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={CEU_ALTO} />
          <stop offset="1" stopColor={CEU_BAIXO} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#bqceu${largo ? "L" : "N"})`} />
      {torre(Math.round(W * 0.16), yFar - (largo ? 22 : 50), 12, yFar + 8)}
      {torre(Math.round(W * 0.84), yFar - (largo ? 18 : 40), 8, yFar + 8)}
      {camada(yFar, largo ? 6 : 12, 2.2, 0.4, LONGE)}
      {letra("B", lx, ly, escala)}
      {letra("Q", lx + 7 * escala, ly, escala)}
      {camada(yMid, largo ? 5 : 9, 3.1, 1.9, MEIO)}
      {pinhos.map(([x, h]) => pinheiro(x, yPinhos, h))}
      {camada(yPinhos, largo ? 2 : 4, 4.7, 0.8, ARVORES)}
      <rect x="0" y={yChao} width={W} height={H - yChao} fill={ESCURO} />
      {copa()}
      {barra()}
    </svg>
  );
}

// tracejado a correr nos tubos: uma animacao por tubo, em vez de uma por ponto
const SO_CORAL = "#FF7A85";

function ThumbSOLargo() {
  const { t } = useLang();
  // o cartao largo corta as pontas; o conteudo fica entre y=6 e y=48
  const caixa = (x: number, etiqueta: string, aceso?: boolean) => (
    <g key={etiqueta}>
      <rect x={x} y="10" width="38" height="26" rx="4" fill="#0F0F11" stroke={aceso ? SO_CORAL : "#2A2A31"} />
      <rect x={x + 6} y="16" width={aceso ? 16 : 12} height="3" rx="1.5" fill={aceso ? SO_CORAL : "#3A3A40"} />
      <rect x={x + 6} y="23" width="24" height="2.5" rx="1.25" fill="#2A2A31" />
      <rect x={x + 6} y="28" width="18" height="2.5" rx="1.25" fill="#2A2A31" />
      <text x={x + 19} y="46" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="5.5" fill="#8A8A92">{etiqueta}</text>
    </g>
  );
  return (
    <svg viewBox={`0 0 ${FAIXA_W} ${FAIXA_H}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="gsoL" cx="0.6" cy="0.3" r="1">
          <stop offset="0" stopColor={SO_CORAL} stopOpacity="0.14" />
          <stop offset="1" stopColor={SO_CORAL} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={FAIXA_W} height={FAIXA_H} fill="#0F0F11" />
      <rect width={FAIXA_W} height={FAIXA_H} fill="url(#gsoL)" />

      {/* a etiqueta do cartao ocupa o canto superior esquerdo */}
      <text x="22" y="42" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#F5F5F7">{t("./controlador", "./controller")}</text>
      <rect x="104" y="34" width="4" height="9" fill={SO_CORAL}>
        <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1s" repeatCount="indefinite" />
      </rect>

      <path d="M 176 23 H 194" stroke={SO_CORAL} strokeWidth="1.5" fill="none" strokeDasharray="4 4" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="16;0" dur="1.4s" repeatCount="indefinite" />
      </path>
      <path d="M 232 23 H 250" stroke={SO_CORAL} strokeWidth="1.5" fill="none" strokeDasharray="4 4" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="16;0" dur="1.4s" repeatCount="indefinite" />
      </path>

      {caixa(138, t("cliente", "client"))}
      {caixa(194, t("controlador", "controller"), true)}
      {caixa(250, t("veiculo", "vehicle"))}
    </svg>
  );
}

function ThumbSO({ largo }: { largo?: boolean }) {
  const { t } = useLang();
  if (largo) return <ThumbSOLargo />;
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="gsoN" cx="0.5" cy="0.18" r="0.95">
          <stop offset="0" stopColor={SO_CORAL} stopOpacity="0.16" />
          <stop offset="1" stopColor={SO_CORAL} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="180" height="160" fill="#0F0F11" />
      <rect width="180" height="160" fill="url(#gsoN)" />

      {/* as etiquetas ficam dentro das caixas para os tubos nao passarem por cima */}
      <rect x="46" y="22" width="88" height="34" rx="5" fill="#141417" stroke={SO_CORAL} />
      <rect x="54" y="30" width="20" height="3.5" rx="1.75" fill={SO_CORAL} />
      <text x="90" y="48" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#C8C8CE">{t("controlador", "controller")}</text>

      {/* FIFOs do controlador para cada processo */}
      <path d="M 74 56 V 74 H 46 V 96" stroke={SO_CORAL} strokeWidth="1.6" fill="none" strokeDasharray="5 5" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="1.6s" repeatCount="indefinite" />
      </path>
      <path d="M 106 56 V 74 H 134 V 96" stroke={SO_CORAL} strokeWidth="1.6" fill="none" strokeDasharray="5 5" opacity="0.75">
        <animate attributeName="stroke-dashoffset" values="0;20" dur="1.6s" repeatCount="indefinite" />
      </path>

      <rect x="16" y="96" width="60" height="34" rx="5" fill="#141417" stroke="#2A2A31" />
      <rect x="23" y="104" width="16" height="3" rx="1.5" fill="#6E6E76" />
      <text x="46" y="122" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#C8C8CE">{t("cliente", "client")}</text>

      <rect x="104" y="96" width="60" height="34" rx="5" fill="#141417" stroke="#2A2A31" />
      <rect x="111" y="104" width="16" height="3" rx="1.5" fill="#6E6E76" />
      <text x="134" y="122" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#C8C8CE">{t("veiculo", "vehicle")}</text>
    </svg>
  );
}

function ThumbScheduleMasterLargo() {
  const { t } = useLang();
  return (
    <svg viewBox={`0 0 ${FAIXA_W} ${FAIXA_H}`} style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="smGlowL" cx="0.4" cy="0.3" r="1">
          <stop offset="0%" stopColor="#FFB454" stopOpacity="0.16" />
          <stop offset="60%" stopColor="#818CF8" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFB454" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={FAIXA_W} height={FAIXA_H} fill="#0F0F11" />
      <rect width={FAIXA_W} height={FAIXA_H} fill="url(#smGlowL)" />
      <rect x="8" y="5" width="304" height="48" rx="6" fill="#141417" stroke="#26262D" strokeWidth="0.8" />

      {/* AI Chat Pill */}
      <g transform="translate(16, 12)">
        <rect x="0" y="0" width="86" height="34" rx="4" fill="#0F0F11" stroke="#FFB454" strokeWidth="0.8" />
        <circle cx="8" cy="10" r="1.5" fill="#34D399">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <text x="13" y="12.5" fontFamily="JetBrains Mono, monospace" fontSize="5" fill="#FFB454" fontWeight="700">✦ AI CORE</text>
        <text x="7" y="21" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#E4E4E7">{t('"sem 6ª · tardes"', '"no Fri · eves"')}</text>
        <rect x="7" y="26" width="72" height="2" rx="1" fill="#27272A" />
        <rect x="7" y="26" width="68" height="2" rx="1" fill="#FFB454">
          <animate attributeName="width" values="64;70;64" dur="2.8s" repeatCount="indefinite" />
        </rect>
      </g>

      {/* Connector */}
      <path d="M 106 29 H 118" stroke="#FFB454" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.8">
        <animate attributeName="stroke-dashoffset" values="6;0" dur="1.2s" repeatCount="indefinite" />
      </path>

      {/* Grid */}
      <g transform="translate(122, 10)">
        <text x="12" y="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#71717A">{t("SEG", "MON")}</text>
        <text x="36" y="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#71717A">{t("TER", "TUE")}</text>
        <text x="60" y="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#71717A">{t("QUA", "WED")}</text>
        <text x="84" y="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#71717A">{t("QUI", "THU")}</text>
        <text x="108" y="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#34D399" fontWeight="700">{t("SEX", "FRI")}</text>

        <rect x="2" y="11" width="20" height="12" rx="2" fill="#FFB454" />
        <text x="12" y="19" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#141417" fontWeight="700">GPS</text>
        <rect x="2" y="25" width="20" height="11" rx="2" fill="#38BDF8" />
        <text x="12" y="32.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#0C2538" fontWeight="700">SO</text>

        <rect x="26" y="11" width="20" height="12" rx="2" fill="#A78BFA" />
        <text x="36" y="19" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#241344" fontWeight="700">PD</text>
        <rect x="26" y="25" width="20" height="11" rx="2" fill="#F472B6" />
        <text x="36" y="32.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#3A0F25" fontWeight="700">ES</text>

        <rect x="50" y="11" width="20" height="12" rx="2" fill="#6EE7A8" />
        <text x="60" y="19" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#0A3320" fontWeight="700">IA</text>
        <rect x="50" y="25" width="20" height="11" rx="2" fill="#A78BFA" />
        <text x="60" y="32.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#241344" fontWeight="700">PD</text>

        <rect x="74" y="11" width="20" height="25" rx="2.5" fill="#FFB454">
          <animate attributeName="fill-opacity" values="1;0.86;1" dur="2.4s" repeatCount="indefinite" />
        </rect>
        <text x="84" y="23" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.5" fill="#141417" fontWeight="700">GPS</text>
        <text x="84" y="30" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.5" fill="#3A2810" fontWeight="600">LAB</text>

        <rect x="98" y="11" width="20" height="25" rx="2.5" fill="rgba(52,211,153,0.06)" stroke="#34D399" strokeWidth="0.8" strokeDasharray="2.5 2">
          <animate attributeName="stroke-opacity" values="0.75;0.25;0.75" dur="3s" repeatCount="indefinite" />
        </rect>
        <circle cx="108" cy="20" r="3" fill="rgba(52,211,153,0.18)" />
        <text x="108" y="21.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#34D399">✓</text>
        <text x="108" y="30" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.5" fill="#34D399" fontWeight="700">{t("LIVRE", "FREE")}</text>
      </g>

      {/* Badge */}
      <g transform="translate(248, 14)">
        <rect x="0" y="0" width="56" height="30" rx="4" fill="#0F0F11" stroke="#26262D" strokeWidth="0.8" />
        <text x="28" y="11" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#34D399" fontWeight="700">{t("0 CONFLITOS", "0 CLASHES")}</text>
        <text x="28" y="18.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.7" fill="#A1A1AA">score: 98.6%</text>
        <text x="28" y="25" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#6B7280">OpenAPI 3.0</text>
      </g>
    </svg>
  );
}

function ThumbScheduleMaster({ largo }: { largo?: boolean }) {
  const { t } = useLang();
  if (largo) return <ThumbScheduleMasterLargo />;
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="smGlowN" cx="0.4" cy="0.25" r="0.95">
          <stop offset="0%" stopColor="#FFB454" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#818CF8" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#FFB454" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="180" height="160" fill="#0F0F11" />
      <rect width="180" height="160" fill="url(#smGlowN)" />

      <rect x="11" y="9" width="158" height="142" rx="8" fill="#141417" stroke="#26262D" strokeWidth="1" />

      <circle cx="21" cy="19.5" r="2.2" fill="#3A3A42" />
      <circle cx="27.5" cy="19.5" r="2.2" fill="#3A3A42" />
      <circle cx="34" cy="19.5" r="2.2" fill="#3A3A42" />

      <rect x="42" y="14.5" width="82" height="10.5" rx="5.25" fill="#0F0F11" stroke="#1F1F24" strokeWidth="0.8" />
      <circle cx="49" cy="19.7" r="1.8" fill="#FFB454" />
      <text x="54" y="23" fontFamily="JetBrains Mono, monospace" fontSize="5.2" fill="#A1A1AA" letterSpacing="0.02em">schedulemaster</text>

      <rect x="129" y="14.5" width="34" height="10.5" rx="3.5" fill="rgba(255,180,84,0.12)" stroke="#FFB454" strokeWidth="0.7" />
      <circle cx="134.5" cy="19.7" r="1.4" fill="#34D399">
        <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite" />
      </circle>
      <text x="146.5" y="22.5" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.7" fill="#FFB454" fontWeight="600">✦ AI</text>

      <line x1="11" y1="27.5" x2="169" y2="27.5" stroke="#1F1F24" strokeWidth="0.8" />
      <line x1="72" y1="27.5" x2="72" y2="151" stroke="#1F1F24" strokeWidth="0.8" />

      {/* Painel Esquerdo */}
      <rect x="15" y="33" width="53" height="23" rx="4" fill="#0F0F11" stroke="#2A2A33" strokeWidth="0.8" />
      <text x="19" y="41" fontFamily="JetBrains Mono, monospace" fontSize="4" fill="#71717A">{t("preferências:", "preferences:")}</text>
      <text x="19" y="49.5" fontFamily="JetBrains Mono, monospace" fontSize="4.4" fill="#F4F4F5">{t('"sem 6ª · tardes"', '"no Fri · eves"')}</text>
      <rect x="63" y="44.5" width="1.2" height="6" fill="#FFB454">
        <animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite" />
      </rect>

      <path d="M 41.5 56 V 63" stroke="#FFB454" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.85">
        <animate attributeName="stroke-dashoffset" values="4;0" dur="1.2s" repeatCount="indefinite" />
      </path>

      <rect x="15" y="63" width="53" height="48" rx="4" fill="#171511" stroke="#FFB454" strokeWidth="0.8" />
      <text x="19" y="73.5" fontFamily="JetBrains Mono, monospace" fontSize="4.8" fill="#FFB454" fontWeight="700">{t("✦ 0 Conflitos", "✦ 0 Clashes")}</text>
      <text x="19" y="81.5" fontFamily="JetBrains Mono, monospace" fontSize="4" fill="#D4D4D8">{t("14 horários válidos", "14 valid schedules")}</text>

      <rect x="19" y="86" width="45" height="2.8" rx="1.4" fill="#27272A" />
      <rect x="19" y="86" width="43" height="2.8" rx="1.4" fill="#FFB454">
        <animate attributeName="width" values="41;44;41" dur="3s" repeatCount="indefinite" />
      </rect>

      <text x="19" y="96.5" fontFamily="JetBrains Mono, monospace" fontSize="3.9" fill="#34D399" fontWeight="600">{t("✓ 6ª feira livre", "✓ Friday free")}</text>
      <text x="19" y="104.5" fontFamily="JetBrains Mono, monospace" fontSize="3.7" fill="#A1A1AA">{t("score: 98.6% · ótimo", "score: 98.6% · optimal")}</text>

      <rect x="15" y="116.5" width="53" height="15.5" rx="3.5" fill="#0F0F11" stroke="#26262D" strokeWidth="0.8" />
      <circle cx="20.5" cy="124.2" r="1.3" fill="#818CF8" />
      <text x="24.5" y="126.5" fontFamily="JetBrains Mono, monospace" fontSize="3.8" fill="#71717A">OpenAPI 3.0 · JWT</text>
      <text x="19" y="141" fontFamily="JetBrains Mono, monospace" fontSize="3.7" fill="#52525B">{t("lock otimista v.2", "optimistic lock v.2")}</text>

      {/* Painel Direito */}
      <text x="88" y="36" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#71717A">{t("SEG", "MON")}</text>
      <text x="104.5" y="36" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#71717A">{t("TER", "TUE")}</text>
      <text x="121" y="36" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#71717A">{t("QUA", "WED")}</text>
      <text x="137.5" y="36" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#71717A">{t("QUI", "THU")}</text>
      <text x="155" y="36" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.2" fill="#34D399" fontWeight="700">{t("SEX", "FRI")}</text>

      <text x="79" y="49" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#6B7280">9h</text>
      <text x="79" y="73" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#6B7280">11h</text>
      <text x="79" y="97" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#6B7280">14h</text>
      <text x="79" y="121" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#6B7280">16h</text>

      <g fill="#101014" stroke="#1D1D23" strokeWidth="0.5">
        <rect x="81.5" y="40" width="13" height="21" rx="2" />
        <rect x="98" y="40" width="13" height="21" rx="2" />
        <rect x="114.5" y="40" width="13" height="21" rx="2" />
        <rect x="131" y="40" width="13" height="21" rx="2" />
        <rect x="81.5" y="64" width="13" height="21" rx="2" />
        <rect x="98" y="64" width="13" height="21" rx="2" />
        <rect x="114.5" y="64" width="13" height="21" rx="2" />
        <rect x="131" y="64" width="13" height="21" rx="2" />
        <rect x="81.5" y="88" width="13" height="21" rx="2" />
        <rect x="98" y="88" width="13" height="21" rx="2" />
        <rect x="114.5" y="88" width="13" height="21" rx="2" />
        <rect x="131" y="88" width="13" height="21" rx="2" />
        <rect x="81.5" y="112" width="13" height="21" rx="2" />
        <rect x="98" y="112" width="13" height="21" rx="2" />
        <rect x="114.5" y="112" width="13" height="21" rx="2" />
        <rect x="131" y="112" width="13" height="21" rx="2" />
      </g>

      <rect x="81.5" y="40" width="13" height="21" rx="2.5" fill="#FFB454" />
      <text x="88" y="50" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#141417" fontWeight="700">GPS</text>
      <text x="88" y="56" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#3A2810">T1</text>

      <rect x="81.5" y="88" width="13" height="21" rx="2.5" fill="#38BDF8" />
      <text x="88" y="98" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#0C2538" fontWeight="700">SO</text>
      <text x="88" y="104" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#0C2538">PL</text>

      <rect x="98" y="64" width="13" height="21" rx="2.5" fill="#A78BFA" />
      <text x="104.5" y="74" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#241344" fontWeight="700">PD</text>
      <text x="104.5" y="80" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#241344">TP</text>

      <rect x="98" y="112" width="13" height="21" rx="2.5" fill="#F472B6" />
      <text x="104.5" y="122" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#3A0F25" fontWeight="700">ES</text>
      <text x="104.5" y="128" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#3A0F25">T1</text>

      <rect x="114.5" y="40" width="13" height="21" rx="2.5" fill="#6EE7A8" />
      <text x="121" y="50" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#0A3320" fontWeight="700">IA</text>
      <text x="121" y="56" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#0A3320">T1</text>

      <rect x="114.5" y="88" width="13" height="21" rx="2.5" fill="#A78BFA" />
      <text x="121" y="98" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#241344" fontWeight="700">PD</text>
      <text x="121" y="104" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fill="#241344">PL</text>

      <rect x="131" y="64" width="13" height="45" rx="2.5" fill="#FFB454">
        <animate attributeName="fill-opacity" values="1;0.86;1" dur="2.4s" repeatCount="indefinite" />
      </rect>
      <text x="137.5" y="84" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="4.3" fill="#141417" fontWeight="700">GPS</text>
      <text x="137.5" y="91" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.2" fill="#3A2810" fontWeight="600">LAB</text>

      <rect x="147.5" y="40" width="15" height="93" rx="3" fill="rgba(52,211,153,0.06)" stroke="#34D399" strokeWidth="0.8" strokeDasharray="3 2">
        <animate attributeName="stroke-opacity" values="0.75;0.25;0.75" dur="3s" repeatCount="indefinite" />
      </rect>
      <circle cx="155" cy="79" r="4.2" fill="rgba(52,211,153,0.18)" />
      <text x="155" y="80.8" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="5" fill="#34D399">✓</text>
      <rect x="149" y="88" width="12" height="6.5" rx="2" fill="#141417" />
      <text x="155" y="92.8" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="3.3" fill="#34D399" font-weight="700" letterSpacing="0.04em">{t("LIVRE", "FREE")}</text>
    </svg>
  );
}

export const THUMBS: Record<string, FC<{ largo?: boolean }>> = {
  "4inline": Thumb4inline,
  deepsea: ThumbDeepSea,
  portfolio: ThumbPortfolio,
  bitquest: ThumbBitQuest,
  tpso: ThumbSO,
  schedulemaster: ThumbScheduleMaster,
};

export function ProjectThumb({ id, image, alt, largo }: { id: string; image?: string | null; alt?: string; largo?: boolean }) {
  if (image) {
    return <img src={image} alt={alt || ""} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  }
  const Svg = THUMBS[id];
  if (Svg) return <Svg largo={largo} />;
  return <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, var(--bg-2), var(--bg-3))" }} />;
}
