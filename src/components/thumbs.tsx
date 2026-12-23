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
      <radialGradient id="smGlowL" cx="0.75" cy="0.3" r="1">
      <stop offset="0%" stopColor="#C42A56" stopOpacity="0.34" />
      <stop offset="100%" stopColor="#C42A56" stopOpacity="0" />
      </radialGradient>
      </defs>
      <rect x="0" y="0" width="320" height="58" fill="#0F0F11" />
      <rect x="0" y="0" width="320" height="58" fill="url(#smGlowL)" />
      <rect x="8" y="5" width="304" height="48" rx="5" fill="#FFFFFF" stroke="#3A3A45" strokeWidth="0.8" />
      <rect x="13" y="9" width="8" height="8" rx="1.8" fill="#B01E48" />
      <text x="17" y="14.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="700" fill="#FFFFFF">SM</text>
      <text x="24" y="14.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="5.2" fontWeight="600" fill="#18181B">ScheduleMaster</text>
      <line x1="84" y1="5.4" x2="84" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <line x1="224" y1="5.4" x2="224" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="20.5" width="66" height="8.6" rx="1.6" fill="#F5D5DE" stroke="#D6577A" strokeWidth="0.5" />
      <text x="16" y="26.3" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.2" fontWeight="600" fill="#18181B">{t("Opção", "Option")} A</text>
      <text x="76" y="26.2" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.8" fontWeight="500" fill="#951A3D">98%</text>
      <rect x="13" y="30.7" width="66" height="8.6" rx="1.6" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="16" y="36.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.2" fontWeight="600" fill="#52525B">{t("Opção", "Option")} B</text>
      <text x="76" y="36.4" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.8" fontWeight="500" fill="#951A3D">94%</text>
      <rect x="13" y="40.9" width="66" height="8.6" rx="1.6" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="16" y="46.7" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.2" fontWeight="600" fill="#52525B">{t("Opção", "Option")} C</text>
      <text x="76" y="46.6" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.8" fontWeight="500" fill="#951A3D">91%</text>
      <rect x="84.25" y="5.4" width="139.5" height="8.6" fill="#FAFAFA" />
      <line x1="84" y1="14" x2="224" y2="14" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="98" y="11.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#18181B">{t("Seg", "Mon")}</text>
      <text x="126" y="11.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#18181B">{t("Ter", "Tue")}</text>
      <line x1="112" y1="5.4" x2="112" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="154" y="11.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#18181B">{t("Qua", "Wed")}</text>
      <line x1="140" y1="5.4" x2="140" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="182" y="11.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#18181B">{t("Qui", "Thu")}</text>
      <line x1="168" y1="5.4" x2="168" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="210" y="11.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#951A3D">{t("Sex", "Fri")}</text>
      <line x1="196" y1="5.4" x2="196" y2="52.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="85" y="15.2" width="26" height="17.6" rx="1.2" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="0.4" />
      <rect x="85" y="15.2" width="1.1" height="17.6" rx="0.5" fill="#2563EB" />
      <text x="87" y="20.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#172554">GPS</text>
      <text x="87" y="25.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#172554">T1</text>
      <rect x="85" y="34.2" width="26" height="17.6" rx="1.2" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="0.4" />
      <rect x="85" y="34.2" width="1.1" height="17.6" rx="0.5" fill="#7C3AED" />
      <text x="87" y="39.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#2E1065">PD</text>
      <text x="87" y="44.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#2E1065">TP2</text>
      <rect x="113" y="15.2" width="26" height="17.6" rx="1.2" fill="#CCFBF1" stroke="#5EEAD4" strokeWidth="0.4" />
      <rect x="113" y="15.2" width="1.1" height="17.6" rx="0.5" fill="#0D9488" />
      <text x="115" y="20.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#042F2E">PWEB</text>
      <text x="115" y="25.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#042F2E">P3</text>
      <rect x="113" y="34.2" width="26" height="17.6" rx="1.2" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="0.4" />
      <rect x="113" y="34.2" width="1.1" height="17.6" rx="0.5" fill="#DB2777" />
      <text x="115" y="39.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#500724">IC</text>
      <text x="115" y="44.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#500724">T1</text>
      <rect x="141" y="15.2" width="26" height="17.6" rx="1.2" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="0.4" />
      <rect x="141" y="15.2" width="1.1" height="17.6" rx="0.5" fill="#7C3AED" />
      <text x="143" y="20.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#2E1065">PD</text>
      <text x="143" y="25.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#2E1065">T1</text>
      <rect x="141" y="34.2" width="26" height="17.6" rx="1.2" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="0.4" />
      <rect x="141" y="34.2" width="1.1" height="17.6" rx="0.5" fill="#F59E0B" />
      <text x="143" y="39.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#451A03">ED</text>
      <text x="143" y="44.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#451A03">P2</text>
      <rect x="169" y="15.2" width="26" height="17.6" rx="1.2" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="0.4" />
      <rect x="169" y="15.2" width="1.1" height="17.6" rx="0.5" fill="#F59E0B" />
      <text x="171" y="20.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#451A03">ED</text>
      <text x="171" y="25.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#451A03">T1</text>
      <rect x="169" y="34.2" width="26" height="17.6" rx="1.2" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="0.4" />
      <rect x="169" y="34.2" width="1.1" height="17.6" rx="0.5" fill="#2563EB" />
      <text x="171" y="39.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="700" fill="#172554">GPS</text>
      <text x="171" y="44.5" fontFamily="JetBrains Mono, monospace" fontSize="3.74" fontWeight="400" fill="#172554">P1</text>
      <rect x="197.2" y="15.2" width="25.4" height="36.6" rx="1.6" fill="#FDF2F5" stroke="#D6577A" strokeWidth="0.5" strokeDasharray="2 1.6" />
      <text x="210" y="35" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#951A3D">{t("livre", "free")}</text>
      <circle cx="229.5" cy="11.2" r="1.5" fill="#34D399"><animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite" /></circle>
      <text x="233.2" y="12.8" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.6" fontWeight="600" fill="#18181B">Schedule Copilot</text>
      <rect x="236" y="17" width="71" height="9" rx="2.4" fill="#B01E48" />
      <text x="239" y="22.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.1" fontWeight="400" fill="#FFFFFF">{t("sextas livres e aulas de manhã", "Fridays off, morning classes")}</text>
      <rect x="229" y="28.6" width="62" height="9" rx="2.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="232" y="34.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="500" fill="#047857">{t("Sextas sem aulas · manhãs", "No Fridays · mornings")}</text>
      <rect x="229" y="41" width="78" height="8.6" rx="1.8" fill="#B01E48" />
      <text x="268" y="46.8" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4.4" fontWeight="600" fill="#FFFFFF">{t("Gerar horário", "Generate")}</text>
    </svg>
  );
}

function ThumbScheduleMaster({ largo }: { largo?: boolean }) {
  const { t } = useLang();
  if (largo) return <ThumbScheduleMasterLargo />;
  return (
    <svg viewBox="0 0 180 160" style={{ width: "100%", height: "100%" }} preserveAspectRatio="xMidYMid slice">
      <defs>
      <radialGradient id="smGlowN" cx="0.75" cy="0.2" r="0.95">
      <stop offset="0%" stopColor="#C42A56" stopOpacity="0.34" />
      <stop offset="100%" stopColor="#C42A56" stopOpacity="0" />
      </radialGradient>
      </defs>
      <rect x="0" y="0" width="180" height="160" fill="#0F0F11" />
      <rect x="0" y="0" width="180" height="160" fill="url(#smGlowN)" />
      <g transform="translate(9 14.9) scale(0.9)">
      <rect x="8" y="9" width="164" height="142" rx="5" fill="#FFFFFF" stroke="#3A3A45" strokeWidth="0.8" />
      <rect x="12.5" y="13" width="8" height="8" rx="1.8" fill="#B01E48" />
      <text x="16.5" y="18.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="700" fill="#FFFFFF">SM</text>
      <text x="23" y="18.8" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="5" fontWeight="600" fill="#18181B">ScheduleMaster</text>
      <rect x="69" y="12.6" width="65" height="8.8" rx="2" fill="#F4F4F5" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="70.2" y="13.7" width="20" height="6.6" rx="1.4" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.3" />
      <text x="80.2" y="18.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.9" fontWeight="600" fill="#18181B">{t("Horário", "Schedule")}</text>
      <text x="101.5" y="18.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.9" fontWeight="500" fill="#71717A">{t("Grupo", "Group")}</text>
      <text x="121" y="18.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.9" fontWeight="500" fill="#71717A">{t("Docentes", "Teachers")}</text>
      <rect x="140" y="13" width="17" height="8" rx="1.8" fill="#B01E48" />
      <text x="148.5" y="18.3" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.6" fontWeight="600" fill="#FFFFFF">{t("Exportar", "Export")}</text>
      <circle cx="164" cy="17" r="4" fill="#FBE9EE" />
      <text x="164" y="18.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.6" fontWeight="700" fill="#951A3D">DP</text>
      <line x1="8.4" y1="25" x2="171.6" y2="25" stroke="#E4E4E7" strokeWidth="0.5" />
      <line x1="50" y1="25" x2="50" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <line x1="126" y1="25" x2="126" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="11.5" y="32" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.9" fontWeight="500" fill="#71717A">{t("Horários gerados", "Generated")}</text>
      <rect x="11" y="35.5" width="36" height="8.6" rx="1.6" fill="#F5D5DE" stroke="#D6577A" strokeWidth="0.5" />
      <text x="13.5" y="41.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">{t("Opção", "Option")} A</text>
      <text x="44.8" y="41.1" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.5" fontWeight="500" fill="#951A3D">98%</text>
      <rect x="11" y="46" width="36" height="8.6" rx="1.6" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="13.5" y="51.7" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#52525B">{t("Opção", "Option")} B</text>
      <text x="44.8" y="51.6" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.5" fontWeight="500" fill="#951A3D">94%</text>
      <rect x="11" y="56.5" width="36" height="8.6" rx="1.6" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="13.5" y="62.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#52525B">{t("Opção", "Option")} C</text>
      <text x="44.8" y="62.1" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.5" fontWeight="500" fill="#951A3D">91%</text>
      <rect x="11" y="68.5" width="36" height="8" rx="1.6" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="29" y="73.8" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.7" fontWeight="600" fill="#52525B">{t("Guardar", "Save")}</text>
      <line x1="8.4" y1="91" x2="50" y2="91" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="11.5" y="98" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.9" fontWeight="500" fill="#71717A">{t("Disciplinas", "Courses")} (5)</text>
      <rect x="11" y="101" width="36" height="7.8" rx="1.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="102.6" width="1.3" height="4.6" rx="0.6" fill="#2563EB" />
      <text x="16.2" y="106.3" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#18181B">GPS</text>
      <text x="44.8" y="106.2" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3" fontWeight="400" fill="#A1A1AA">6 ECTS</text>
      <rect x="11" y="110.3" width="36" height="7.8" rx="1.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="111.9" width="1.3" height="4.6" rx="0.6" fill="#7C3AED" />
      <text x="16.2" y="115.6" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#18181B">PD</text>
      <text x="44.8" y="115.5" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3" fontWeight="400" fill="#A1A1AA">6 ECTS</text>
      <rect x="11" y="119.6" width="36" height="7.8" rx="1.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="121.2" width="1.3" height="4.6" rx="0.6" fill="#0D9488" />
      <text x="16.2" y="124.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#18181B">PWEB</text>
      <text x="44.8" y="124.8" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3" fontWeight="400" fill="#A1A1AA">6 ECTS</text>
      <rect x="11" y="128.9" width="36" height="7.8" rx="1.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="130.5" width="1.3" height="4.6" rx="0.6" fill="#F59E0B" />
      <text x="16.2" y="134.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#18181B">ED</text>
      <text x="44.8" y="134.1" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3" fontWeight="400" fill="#A1A1AA">6 ECTS</text>
      <rect x="11" y="138.2" width="36" height="7.8" rx="1.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="13" y="139.8" width="1.3" height="4.6" rx="0.6" fill="#DB2777" />
      <text x="16.2" y="143.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#18181B">IC</text>
      <text x="44.8" y="143.4" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3" fontWeight="400" fill="#A1A1AA">6 ECTS</text>
      <rect x="50.25" y="25.25" width="75.5" height="9.5" fill="#FAFAFA" />
      <line x1="50" y1="35" x2="126" y2="35" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="65.7" y="31.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">{t("Seg", "Mon")}</text>
      <line x1="59" y1="25" x2="59" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="79.1" y="31.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">{t("Ter", "Tue")}</text>
      <line x1="72.4" y1="25" x2="72.4" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="92.5" y="31.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">{t("Qua", "Wed")}</text>
      <line x1="85.8" y1="25" x2="85.8" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="105.9" y="31.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">{t("Qui", "Thu")}</text>
      <line x1="99.2" y1="25" x2="99.2" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="119.3" y="31.6" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#951A3D">{t("Sex", "Fri")}</text>
      <line x1="112.6" y1="25" x2="112.6" y2="150.6" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="54.6" y="43.25" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">08:30</text>
      <text x="54.6" y="57.75" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">09:30</text>
      <line x1="50" y1="49.5" x2="126" y2="49.5" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="72.25" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">10:30</text>
      <line x1="50" y1="64" x2="126" y2="64" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="86.75" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">11:30</text>
      <line x1="50" y1="78.5" x2="126" y2="78.5" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="101.25" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">12:30</text>
      <line x1="50" y1="93" x2="126" y2="93" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="115.75" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">13:30</text>
      <line x1="50" y1="107.5" x2="126" y2="107.5" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="130.25" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">14:30</text>
      <line x1="50" y1="122" x2="126" y2="122" stroke="#F4F4F5" strokeWidth="0.5" />
      <text x="54.6" y="144.75" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="2.6" fontWeight="400" fill="#71717A">15:30</text>
      <line x1="50" y1="136.5" x2="126" y2="136.5" stroke="#F4F4F5" strokeWidth="0.5" />
      <rect x="59.7" y="35.6" width="12" height="27.8" rx="1.2" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="0.4" />
      <rect x="59.7" y="35.6" width="1.1" height="27.8" rx="0.5" fill="#2563EB" />
      <text x="61.7" y="39.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#172554">GPS</text>
      <text x="61.7" y="43.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#172554">T1</text>
      <rect x="59.7" y="64.6" width="12" height="27.8" rx="1.2" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="0.4" />
      <rect x="59.7" y="64.6" width="1.1" height="27.8" rx="0.5" fill="#7C3AED" />
      <text x="61.7" y="68.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#2E1065">PD</text>
      <text x="61.7" y="72.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#2E1065">TP2</text>
      <rect x="73.1" y="50.1" width="12" height="27.8" rx="1.2" fill="#CCFBF1" stroke="#5EEAD4" strokeWidth="0.4" />
      <rect x="73.1" y="50.1" width="1.1" height="27.8" rx="0.5" fill="#0D9488" />
      <text x="75.1" y="54.4" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#042F2E">PWEB</text>
      <text x="75.1" y="58.4" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#042F2E">P3</text>
      <rect x="73.1" y="79.1" width="12" height="27.8" rx="1.2" fill="#FCE7F3" stroke="#F9A8D4" strokeWidth="0.4" />
      <rect x="73.1" y="79.1" width="1.1" height="27.8" rx="0.5" fill="#DB2777" />
      <text x="75.1" y="83.4" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#500724">IC</text>
      <text x="75.1" y="87.4" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#500724">T1</text>
      <rect x="86.5" y="35.6" width="12" height="27.8" rx="1.2" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="0.4" />
      <rect x="86.5" y="35.6" width="1.1" height="27.8" rx="0.5" fill="#7C3AED" />
      <text x="88.5" y="39.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#2E1065">PD</text>
      <text x="88.5" y="43.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#2E1065">T1</text>
      <rect x="86.5" y="64.6" width="12" height="27.8" rx="1.2" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="0.4" />
      <rect x="86.5" y="64.6" width="1.1" height="27.8" rx="0.5" fill="#F59E0B" />
      <text x="88.5" y="68.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#451A03">ED</text>
      <text x="88.5" y="72.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#451A03">P2</text>
      <rect x="99.9" y="35.6" width="12" height="27.8" rx="1.2" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="0.4" />
      <rect x="99.9" y="35.6" width="1.1" height="27.8" rx="0.5" fill="#F59E0B" />
      <text x="101.9" y="39.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#451A03">ED</text>
      <text x="101.9" y="43.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#451A03">T1</text>
      <rect x="99.9" y="64.6" width="12" height="42.3" rx="1.2" fill="#DBEAFE" stroke="#93C5FD" strokeWidth="0.4" />
      <rect x="99.9" y="64.6" width="1.1" height="42.3" rx="0.5" fill="#2563EB" />
      <text x="101.9" y="68.9" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="700" fill="#172554">GPS</text>
      <text x="101.9" y="72.9" fontFamily="JetBrains Mono, monospace" fontSize="2.89" fontWeight="400" fill="#172554">P1</text>
      <rect x="113.5" y="36" width="11.4" height="114" rx="1.4" fill="#FDF2F5" stroke="#D6577A" strokeWidth="0.5" strokeDasharray="2 1.6" />
      <text x="119.3" y="94" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="600" fill="#951A3D">{t("livre", "free")}</text>
      <circle cx="130.5" cy="30.2" r="1.4" fill="#34D399"><animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite" /></circle>
      <text x="133.8" y="31.7" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#18181B">Schedule Copilot</text>
      <line x1="126" y1="35" x2="171.6" y2="35" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="134" y="39" width="35" height="14.5" rx="2.4" fill="#B01E48" />
      <text x="137" y="45" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="400" fill="#FFFFFF">{t("sextas livres e", "Fridays off and")}</text>
      <text x="137" y="50" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.8" fontWeight="400" fill="#FFFFFF">{t("aulas de manhã", "morning classes")}</text>
      <rect x="129" y="57" width="36" height="24" rx="2.4" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="132" y="63.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.3" fontWeight="600" fill="#71717A">{t("Preferências ativas", "Active preferences")}</text>
      <text x="132" y="69.6" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.6" fontWeight="500" fill="#047857">{t("Sextas sem aulas", "No Friday classes")}</text>
      <text x="132" y="75.8" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.6" fontWeight="500" fill="#047857">{t("Priorizar manhãs", "Mornings first")}</text>
      <rect x="129" y="85" width="13" height="6.4" rx="2.2" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <circle cx="132.6" cy="88.2" r="0.9" fill="#A1A1AA"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" begin="0s" repeatCount="indefinite" /></circle>
      <circle cx="135.5" cy="88.2" r="0.9" fill="#A1A1AA"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" begin="0.2s" repeatCount="indefinite" /></circle>
      <circle cx="138.4" cy="88.2" r="0.9" fill="#A1A1AA"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" begin="0.4s" repeatCount="indefinite" /></circle>
      <line x1="126" y1="101" x2="171.6" y2="101" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="129.5" y="107.5" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.7" fontWeight="500" fill="#71717A">{t("Critérios", "Criteria")}</text>
      <text x="168.5" y="107.5" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="3.1" fontWeight="500" fill="#951A3D">{t("2 ativos", "2 active")}</text>
      <rect x="129" y="110" width="40" height="5.8" rx="1.2" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="130.6" y="111.3" width="3.2" height="3.2" rx="0.7" fill="#B01E48" />
      <path d="M 131.3 112.9 l 0.7 0.8 l 1.2 -1.5" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
      <text x="135.6" y="114.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="500" fill="#52525B">{t("Sextas sem aulas", "No Friday classes")}</text>
      <rect x="129" y="117" width="40" height="5.8" rx="1.2" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="130.6" y="118.3" width="3.2" height="3.2" rx="0.7" fill="#B01E48" />
      <path d="M 131.3 119.9 l 0.7 0.8 l 1.2 -1.5" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
      <text x="135.6" y="121.2" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.4" fontWeight="500" fill="#52525B">{t("Priorizar manhãs", "Mornings first")}</text>
      <rect x="129" y="125.5" width="40" height="8.4" rx="1.8" fill="#B01E48" />
      <text x="149" y="131" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="4" fontWeight="600" fill="#FFFFFF">{t("Gerar horário", "Generate")}</text>
      <line x1="126" y1="137.5" x2="171.6" y2="137.5" stroke="#E4E4E7" strokeWidth="0.5" />
      <rect x="129" y="140.5" width="26" height="7.4" rx="1.6" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="0.5" />
      <text x="131.2" y="145.4" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.3" fontWeight="400" fill="#A1A1AA">{t("Conversa…", "Chat…")}</text>
      <rect x="157" y="140.5" width="12" height="7.4" rx="1.6" fill="#B01E48" />
      <text x="163" y="145.4" textAnchor="middle" fontFamily="Hanken Grotesk, Inter, system-ui, sans-serif" fontSize="3.2" fontWeight="600" fill="#FFFFFF">{t("Enviar", "Send")}</text>
      </g>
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
