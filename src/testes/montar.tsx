import { render } from "@testing-library/react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MemoryRouter, useLocation } from "react-router-dom";
import { vi } from "vitest";
import type { Project } from "../data";

// Módulos novos em cada teste: a camada de dados guarda cache entre páginas.
export async function comSupabase(cliente: SupabaseClient | null) {
  vi.resetModules();
  vi.doMock("../supabase", () => ({ supabase: cliente, supabaseConfigured: cliente !== null }));
}

let atual = "";
function Endereco() {
  const { pathname, hash } = useLocation();
  atual = pathname + hash;
  return null;
}
export const endereco = () => atual;

// O site inteiro, tal como o main.tsx o monta, aberto num endereço.
export async function abrir(caminho: string, cliente: SupabaseClient | null = null) {
  await comSupabase(cliente);
  const [{ default: App }, { LangProvider }, { ThemeProvider }] = await Promise.all([
    import("../App"),
    import("../lang"),
    import("../theme"),
  ]);
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <LangProvider>
        <ThemeProvider>
          <App />
          <Endereco />
        </ThemeProvider>
      </LangProvider>
    </MemoryRouter>
  );
}

export function projeto(dados: Partial<Project> & { id: string }): Project {
  return {
    title: `Projeto ${dados.id}`,
    slug: dados.id,
    year: "2026",
    role: { pt: "Trabalho de grupo", en: "Group work" },
    summary: { pt: "Resumo", en: "Summary" },
    tagline: { pt: "Frase curta", en: "Tagline" },
    tags: ["React", "Vite", "CSS", "SQL"],
    metrics: [{ label: { pt: "nota", en: "grade" }, value: "18" }],
    accent: "#5bb8ff",
    featured: "small",
    status: "published",
    github: "https://github.com/DiogoFSP/x",
    demo: null,
    course: "ISEC",
    ...dados,
  };
}

const COM_GUIA = projeto({
  id: "guia",
  featured: "wide",
  position: 0,
  demo: "/projeto/guia/demo",
  team: ["Diogo Pinto", "Ana"],
  gallery: ["https://bd.example/1.png", "https://bd.example/2.png"],
  story: [{ kind: "o desafio", title: { pt: "Começo", en: "Start" }, body: "Texto da história" }],
  build: [{ title: "Camadas", body: "Texto técnico" }],
  demo_config: {
    tipo: "guia",
    titulo: { pt: "Como executar", en: "How to run" },
    intro: "Introdução",
    passos: [
      { cor: "#3498DB", titulo: "Instalar", descricao: "Dependências", blocos: [{ label: "bash", cmd: "npm install" }] },
      { cor: "#27C93F", titulo: "Correr", descricao: "Servidor", blocos: [{ label: "bash", cmd: "npm start" }], minimoColuna: 400 },
    ],
    fonte: { label: "main.c", cmd: "int main(void)" },
  },
});

const EMBEBIDO = projeto({
  id: "embebido",
  featured: "tall",
  position: 1,
  demo: "https://demo.example/app",
  demo_config: { tipo: "embebido", etiqueta: "JOGAR", titulo: "Demo", intro: "Experimenta", url: "https://demo.example/app" },
});

const COM_VIDEO = projeto({
  id: "video",
  position: 2,
  demo_config: { tipo: "embebido", etiqueta: "VER", titulo: "Demo", intro: "Vê", url: "https://demo.example/v", video: "/videos/v.mp4" },
});

const OCULTO = projeto({ id: "oculto", position: 3, status: "hidden" });

export const lista = () => structuredClone([COM_GUIA, EMBEBIDO, COM_VIDEO, OCULTO]);
