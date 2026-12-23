import { createContext, useContext } from "react";
import type { Campo } from "./projetoForm";

// Só existe dentro da pré-visualização do admin. No site público o valor é
// null e as páginas mostram texto normal.
export type Edicao = {
  alterar: (campo: Campo, valor: string) => void;
  adicionar: (lista: Campo) => void;
  remover: (item: Campo) => void;
  enviarImagem: (ficheiro: File) => void;
  enviarGaleria: (ficheiros: File[]) => void;
  ocupado: boolean;
};

export const EdicaoContext = createContext<Edicao | null>(null);

export const useEdicao = () => useContext(EdicaoContext);
