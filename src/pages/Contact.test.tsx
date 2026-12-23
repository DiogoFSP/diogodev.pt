// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { criarSupabase } from "../testes/falsoSupabase";
import { abrir, endereco } from "../testes/montar";

let bd: ReturnType<typeof criarSupabase>;
let dns: "aceita" | "recusa" | "em baixo";
let correio: boolean;
const enviados = () => vi.mocked(fetch).mock.calls.filter(([u]) => String(u).includes("web3forms"));

beforeEach(async () => {
  dns = "aceita";
  correio = true;
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.includes("dns.google")) {
      if (dns === "em baixo") throw new Error("sem DNS");
      return { json: async () => (dns === "aceita" && url.includes("type=A") ? { Answer: [{}] } : {}) };
    }
    return { json: async () => ({ success: correio }) };
  }));
  bd = criarSupabase();
  await abrir("/contacto", bd.cliente);
});

const campo = (dica: RegExp) => screen.getByPlaceholderText(dica);
const preencher = (dica: RegExp, value: string) => fireEvent.change(campo(dica), { target: { value } });
function preencherTudo() {
  preencher(/Primeiro e último/, " Ana Silva ");
  preencher(/nome@domínio/, "ana@exemplo.pt");
  preencher(/Oportunidade/, "Estágio");
  preencher(/Descreva o contexto/, "Olá, temos uma proposta.");
}
const enviar = () => fireEvent.click(screen.getByRole("button", { name: "enviar mensagem" }));

it("só reclama de um campo depois de se passar por ele", () => {
  expect(screen.queryByText("Indique o seu nome.")).toBeNull();
  for (const c of [/Primeiro e último/, /nome@domínio/, /Oportunidade/, /Descreva o contexto/]) fireEvent.blur(campo(c));
  for (const e of ["Indique o seu nome.", "Indique um email para resposta.", "Indique o assunto da mensagem.", "Escreva uma breve mensagem."]) {
    expect(screen.getByText(e)).toBeVisible();
  }
  preencher(/nome@domínio/, "ana");
  preencher(/Descreva o contexto/, "curta");
  expect(screen.getByText("Esse email não parece válido.")).toBeVisible();
  expect(screen.getByText(/mínimo 10 caracteres/)).toBeVisible();
});

it("com erros não envia nada", () => {
  fireEvent.submit(document.querySelector("form")!);
  expect(screen.getByText("Indique o seu nome.")).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});

it("envia por email, guarda na base de dados e confirma ao visitante", async () => {
  preencherTudo();
  enviar();
  expect(await screen.findByRole("heading", { name: "Mensagem enviada, Ana." })).toBeVisible();
  expect(JSON.parse(String(enviados()[0][1]?.body))).toMatchObject({ name: "Ana Silva", replyto: "ana@exemplo.pt", assunto: "Estágio" });
  expect(bd.tabelas.messages).toEqual([{ name: "Ana Silva", email: "ana@exemplo.pt", subject: "Estágio", message: "Olá, temos uma proposta." }]);
  expect(bd.invoke).toHaveBeenCalledWith("confirmar-mensagem", { body: { email: "ana@exemplo.pt", message: "Olá, temos uma proposta." } });

  // logo a seguir, uma segunda mensagem tem de esperar
  fireEvent.click(screen.getByRole("button", { name: "enviar outra" }));
  expect(campo(/Primeiro e último/)).toHaveValue("");
  preencherTudo();
  enviar();
  expect(await screen.findByText(/Tente novamente dentro de 5 min/)).toBeVisible();
  expect(enviados()).toHaveLength(1);
});

it("volta ao início depois de enviar", async () => {
  preencherTudo();
  enviar();
  fireEvent.click(await screen.findByRole("button", { name: "voltar ao início" }));
  expect(endereco()).toBe("/");
});

it("um robô que preenche o campo escondido não passa", async () => {
  preencherTudo();
  fireEvent.change(document.querySelector('input[name="company"]')!, { target: { value: "spam" } });
  enviar();
  expect(await screen.findByText("Ocorreu um erro.")).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});

it("avisa se o domínio do email não recebe correio", async () => {
  dns = "recusa";
  preencherTudo();
  enviar();
  expect(await screen.findByText(/domínio desse email não parece receber/)).toBeVisible();
  expect(enviados()).toHaveLength(0);
});

it("se a verificação do domínio falhar, envia na mesma", async () => {
  dns = "em baixo";
  preencherTudo();
  enviar();
  await waitFor(() => expect(enviados()).toHaveLength(1));
});

it("se o email falhar diz a verdade e não confirma ao visitante", async () => {
  correio = false;
  preencherTudo();
  enviar();
  expect(await screen.findByText(/Não foi possível enviar agora/)).toBeVisible();
  expect(bd.invoke).not.toHaveBeenCalled();
});

it("se a base de dados falhar, o email segue mas sem confirmação automática", async () => {
  bd.falhas.add("insert:messages");
  preencherTudo();
  enviar();
  expect(await screen.findByRole("heading", { name: /Mensagem enviada/ })).toBeVisible();
  expect(bd.invoke).not.toHaveBeenCalled();
});
