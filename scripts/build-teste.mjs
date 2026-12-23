// Build para os testes no browser: sem Supabase, por isso usa os projetos de
// exemplo e nunca regista visitas nem escreve na base de dados real.
import { build } from "vite";

process.env.VITE_SUPABASE_URL = "";
process.env.VITE_SUPABASE_ANON_KEY = "";
await build({ build: { outDir: "dist-teste" } });
