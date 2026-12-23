import type { Project } from "./data";

// Cada página leva 12 lugares da grelha: 6 cartões altos, 6 largos ou 12 pequenos.
const LUGARES_POR_PAGINA = 12;
const LUGARES = { tall: 2, wide: 2, small: 1 };

export function paginar<T extends Pick<Project, "featured">>(projetos: T[]): T[][] {
  const paginas: T[][] = [[]];
  let ocupados = 0;
  for (const p of projetos) {
    const lugares = LUGARES[p.featured];
    if (ocupados + lugares > LUGARES_POR_PAGINA) {
      paginas.push([]);
      ocupados = 0;
    }
    paginas[paginas.length - 1].push(p);
    ocupados += lugares;
  }
  return paginas;
}

// número de página vindo do endereço, sempre dentro do que existe
export function paginaValida(valor: string | null, total: number): number {
  const n = Number(valor);
  return Number.isInteger(n) ? Math.min(Math.max(n, 1), total) : 1;
}
