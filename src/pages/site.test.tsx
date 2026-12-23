// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { criarSupabase } from "../testes/falsoSupabase";
import { abrir, comSupabase, endereco, lista, projeto } from "../testes/montar";

const bd = (extra = {}) => criarSupabase({ projects: lista(), ...extra });
const titulo = (nome: string | RegExp) => screen.findByRole("heading", { level: 1, name: nome });

describe("página inicial", () => {
  it("mostra só os projetos publicados e regista a visita", async () => {
    const { cliente, tabelas } = bd();
    await abrir("/", cliente);
    expect(await screen.findByRole("link", { name: "Projeto guia" })).toHaveAttribute("href", "/projeto/guia");
    expect(screen.getByText(/03 projetos/)).toBeVisible();
    expect(screen.queryByText("Projeto oculto")).toBeNull();
    expect(tabelas.page_views).toEqual([{ path: "/" }]);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Olá, sou o Diogo"));
  });

  it("os botões levam ao contacto e aos projetos", async () => {
    await abrir("/", bd().cliente);
    fireEvent.click(await screen.findByRole("button", { name: "ver projetos" }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: "contactar" })[1]);
    expect(await titulo(/Vamos conversar/)).toBeVisible();
  });

  it("o cartão reage ao rato e tem atalhos para o GitHub e a demo", async () => {
    await abrir("/", bd().cliente);
    const atalho = await screen.findByRole("link", { name: "Projeto guia no GitHub" });
    const cartao = atalho.closest("article")!;
    fireEvent.mouseEnter(cartao);
    fireEvent.mouseMove(cartao, { clientX: 40, clientY: 30 });
    expect(cartao.style.getPropertyValue("--mx")).toBe("40px");
    fireEvent.mouseEnter(atalho);
    expect(atalho.style.color).toBe("var(--fg)");
    fireEvent.mouseLeave(atalho);
    expect(atalho.style.color).toBe("var(--fg-2)");
    fireEvent.mouseLeave(cartao);
    fireEvent.click(within(cartao).getByRole("link", { name: "ver Projeto guia a funcionar" }));
    expect(await titulo(/Como executar/)).toBeVisible();
  });
});

describe("páginas de projetos", () => {
  const muitos = () => Array.from({ length: 10 }, (_, i) => projeto({ id: `p${i + 1}`, featured: "tall", position: i }));
  const cartoes = () => screen.getAllByRole("article").length;

  it("com poucos projetos não há paginação", async () => {
    await abrir("/", bd().cliente);
    await screen.findByRole("link", { name: "Projeto guia" });
    expect(screen.queryByRole("navigation", { name: "páginas de projetos" })).toBeNull();
  });

  it("mostra 6 altos por página e o contador conta todos", async () => {
    await abrir("/", bd({ projects: muitos() }).cliente);
    const nav = await screen.findByRole("navigation", { name: "páginas de projetos" });
    expect(cartoes()).toBe(6);
    expect(screen.getByText(/10 projetos/)).toBeVisible();
    expect(within(nav).queryByRole("link", { name: "página anterior" })).toBeNull();

    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    fireEvent.click(within(nav).getByRole("link", { name: "página seguinte" }));
    expect(cartoes()).toBe(4);
    expect(screen.getByRole("link", { name: "Projeto p7" })).toBeVisible();
    expect(within(nav).getByRole("link", { name: "página 2" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).queryByRole("link", { name: "página seguinte" })).toBeNull();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    fireEvent.click(within(nav).getByRole("link", { name: "página anterior" }));
    expect(cartoes()).toBe(6);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("abre diretamente na página do endereço", async () => {
    await abrir("/?pagina=2", bd({ projects: muitos() }).cliente);
    expect(await screen.findByRole("link", { name: "Projeto p10" })).toBeVisible();
    expect(cartoes()).toBe(4);
  });
});

describe("barra de topo", () => {
  it("muda de idioma e de tema, e lembra-se", async () => {
    await abrir("/sobre", bd().cliente);
    const topo = screen.getByRole("banner");
    fireEvent.click(within(topo).getByText("en"));
    expect(within(topo).getByRole("link", { name: "about" })).toBeVisible();
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("diogo-lang")).toBe("en");
    const tema = within(topo).getAllByRole("button").at(-1)!;
    const outraLingua = within(topo).getByText("pt");
    for (const botao of [tema, outraLingua]) {
      fireEvent.mouseEnter(botao);
      expect(botao.style.color).toBe("var(--fg)");
      fireEvent.mouseLeave(botao);
      expect(botao.style.color).not.toBe("var(--fg)");
    }
    fireEvent.click(tema);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    fireEvent.click(tema);
    expect(document.documentElement).not.toHaveAttribute("data-theme");
  });

  it("na página inicial, desliza em vez de navegar", async () => {
    await abrir("/#work", bd().cliente);
    const topo = screen.getByRole("banner");
    await screen.findByRole("link", { name: "Projeto guia" });
    fireEvent.click(within(topo).getByRole("link", { name: "trabalhos" }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    fireEvent.wheel(window);
    fireEvent.click(within(topo).getByRole("link", { name: "diogodev.pt" }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("com a tecla Ctrl o clique fica para o browser", async () => {
    await abrir("/", bd().cliente);
    const topo = screen.getByRole("banner");
    vi.mocked(window.scrollTo).mockClear();
    fireEvent.click(within(topo).getByRole("link", { name: "diogodev.pt" }), { ctrlKey: true });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("o brilho segue o rato, ou o toque em ecrãs sem rato", async () => {
    vi.stubGlobal("requestAnimationFrame", (f: () => void) => { f(); return 1; });
    const { unmount } = await abrir("/", bd().cliente);
    const brilho = () => document.getElementById("spotlight-glow")!.style;
    fireEvent.mouseMove(window, { clientX: 12, clientY: 34 });
    expect(brilho().background).toContain("12px 34px");
    unmount();

    window.matchMedia = vi.fn(() => ({ matches: true }) as MediaQueryList);
    await abrir("/", bd().cliente);
    expect(brilho().opacity).toBe("0");
    fireEvent.pointerDown(window);
    expect(brilho().opacity).toBe("1");
    await waitFor(() => expect(brilho().opacity).toBe("0"));
  });
});

describe("currículo", () => {
  const cv = (l: string) => ({ key: `cv_url_${l}`, value: `https://bd.example/cv-${l}.pdf` });

  it("com um só CV é uma ligação direta", async () => {
    await abrir("/", bd({ settings: [cv("pt")] }).cliente);
    const [ligacao] = await screen.findAllByRole("link", { name: "descarregar CV" });
    expect(ligacao).toHaveAttribute("href", "https://bd.example/cv-pt.pdf?download=CV-Diogo-Pinto-PT.pdf");
  });

  it("com dois abre um menu, que fecha com Esc, fora ou ao escolher", async () => {
    await abrir("/", bd({ settings: [cv("pt"), cv("en")] }).cliente);
    const botao = (await screen.findAllByRole("button", { name: "descarregar CV" }))[0];
    fireEvent.click(botao);
    const itens = screen.getAllByRole("menuitem");
    expect(itens.map((i) => i.textContent)).toEqual(["portuguêspt", "inglêsen"]);
    fireEvent.mouseEnter(itens[0]);
    expect(itens[0].style.color).toBe("var(--fg)");
    fireEvent.mouseLeave(itens[0]);
    fireEvent.mouseDown(itens[0]);
    expect(screen.getByRole("menu")).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(botao);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(botao);
    fireEvent.click(screen.getAllByRole("menuitem")[1]);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("página de projeto", () => {
  it("mostra tudo o que o projeto tem e sugere os outros", async () => {
    await abrir("/projeto/guia", bd().cliente);
    await titulo("Projeto guia");
    for (const texto of ["Texto da história", "Texto técnico", "Ana", "eu"]) expect(screen.getByText(texto)).toBeVisible();
    const seguintes = screen.getAllByRole("article").map((a) => within(a).getByRole("link").textContent);
    expect(seguintes).toEqual(["Projeto embebido", "Projeto video"]);
    expect(document.title).toBe("Projeto guia — Diogo Pinto");
    const voltar = screen.getByRole("link", { name: /voltar a/ });
    fireEvent.mouseEnter(voltar);
    fireEvent.mouseLeave(voltar);
    expect(voltar.style.color).toBe("var(--fg-3)");
  });

  it("a galeria abre em ecrã cheio e navega com botões e teclado", async () => {
    await abrir("/projeto/guia", bd().cliente);
    fireEvent.click((await screen.findAllByTitle("ampliar"))[0]);
    expect(screen.getByText("1 / 2")).toBeVisible();
    fireEvent.click(screen.getByTitle("seguinte"));
    expect(screen.getByText("2 / 2")).toBeVisible();
    fireEvent.click(screen.getByTitle("anterior"));
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("2 / 2")).toBeVisible();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const contador = screen.getByText("1 / 2");
    fireEvent.click(screen.getAllByAltText("Projeto guia — 1").at(-1)!);
    expect(contador).toBeVisible();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText("1 / 2")).toBeNull();
    fireEvent.click(screen.getAllByTitle("ampliar")[1]);
    fireEvent.click(screen.getByText("2 / 2").parentElement!);
    expect(screen.queryByText("2 / 2")).toBeNull();
  });

  it("um projeto que não existe mostra 404", async () => {
    await abrir("/projeto/nada", bd().cliente);
    expect(await titulo("Projeto não encontrado.")).toBeVisible();
  });

  it("continua aberta se o projeto for apagado durante a visita", async () => {
    const falsa = bd();
    await abrir("/projeto/guia", falsa.cliente);
    await titulo("Projeto guia");
    falsa.tabelas.projects = falsa.tabelas.projects.filter((p) => p.id !== "guia" && p.id !== "video");
    falsa.emitir("projects", {});
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(1));
    expect(await titulo("Projeto guia")).toBeVisible();
  });
});

describe("página de demo", () => {
  it("o guia lista os passos e copia os comandos", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await abrir("/projeto/guia/demo", bd().cliente);
    await titulo("Projeto guia — Como executar");
    fireEvent.click(screen.getAllByRole("button", { name: "Copiar" })[0]);
    expect(writeText).toHaveBeenCalledWith("npm install");
    expect(await screen.findByRole("button", { name: "Copiado!" })).toBeVisible();
    expect(screen.getByText("int main(void)")).toBeVisible();
    const voltar = screen.getByRole("link", { name: "voltar ao projeto" });
    fireEvent.mouseEnter(voltar);
    fireEvent.mouseLeave(voltar);
    fireEvent.click(voltar);
    expect(endereco()).toBe("/projeto/guia");
  });

  it("a aplicação embebida corre isolada, numa iframe com sandbox", async () => {
    await abrir("/projeto/embebido/demo", bd().cliente);
    const quadro = await screen.findByTitle("Projeto embebido — Demo");
    expect(quadro).toHaveAttribute("src", "https://demo.example/app");
    expect(quadro).toHaveAttribute("sandbox");
    expect(screen.getByRole("link", { name: "abrir em ecrã inteiro" })).toBeVisible();
  });

  it("com vídeo, mostra-o e a aplicação passa a botão", async () => {
    await abrir("/projeto/video/demo", bd().cliente);
    expect(await screen.findByTitle("Projeto video — Demo")).toHaveAttribute("src", "/videos/v.mp4");
    expect(screen.getByRole("link", { name: "abrir a aplicação" })).toHaveAttribute("href", "https://demo.example/v");
  });

  it("um endereço perigoso nunca é embebido", async () => {
    const falsa = bd();
    Object.assign(falsa.tabelas.projects[1], { demo_config: { tipo: "embebido", etiqueta: "", titulo: "Demo", intro: "", url: "javascript:alert(1)" } });
    await abrir("/projeto/embebido/demo", falsa.cliente);
    expect(await screen.findByText("A demo não está disponível neste momento.")).toBeVisible();
    expect(document.querySelector("iframe")).toBeNull();
  });

  it("um projeto sem demo mostra a página de erro", async () => {
    await abrir("/projeto/oculto/demo", bd().cliente);
    expect(await titulo("Esta página não existe.")).toBeVisible();
  });
});

describe("outras páginas", () => {
  it("sobre mostra o conteúdo gravado no admin", async () => {
    await abrir("/sobre", bd({ settings: [{ key: "sobre", value: JSON.stringify({ intro: "Entrada nova", bio: ["Bio nova"] }) }] }).cliente);
    expect(await screen.findByText("Entrada nova")).toBeVisible();
    expect(screen.getByText("Bio nova")).toBeVisible();
  });

  it("sobre tem conteúdo mesmo sem base de dados", async () => {
    await abrir("/sobre");
    expect(await screen.findByText("Coimbra, Portugal")).toBeVisible();
  });

  it("os botões da página sobre levam ao contacto e aos projetos", async () => {
    await abrir("/sobre", bd().cliente);
    const marco = await screen.findByRole("link", { name: /Projeto guia/ });
    fireEvent.mouseEnter(marco);
    expect(marco.style.background).toBe("var(--bg-1)");
    fireEvent.mouseLeave(marco);
    fireEvent.click(screen.getByRole("button", { name: "ver projetos" }));
    expect(endereco()).toBe("/#work");
    fireEvent.click(within(screen.getByRole("banner")).getByRole("link", { name: "sobre" }));
    fireEvent.click(await screen.findByRole("button", { name: "contactar" }));
    expect(endereco()).toBe("/contacto");
  });

  it("todas as páginas existem em inglês, a língua por omissão", async () => {
    localStorage.removeItem("diogo-lang");
    const ver = async (caminho: string, nome: RegExp) => {
      const { unmount } = await abrir(caminho, bd().cliente);
      expect(await titulo(nome)).toBeVisible();
      unmount();
    };
    await ver("/", /Hi, I'm/);
    await ver("/contacto", /Let's/);
    await ver("/projeto/nada", /Project not found/);
    await ver("/projeto/guia/demo", /How to run/);
    await ver("/nada", /This page doesn't exist/);
  });

  it("um endereço inexistente permite voltar ao início", async () => {
    await abrir("/nada");
    await titulo("Esta página não existe.");
    await userEvent.click(screen.getByRole("link", { name: "voltar ao início" }));
    expect(endereco()).toBe("/");
  });
});

it("o main.tsx monta o site na página", async () => {
  await comSupabase(bd().cliente);
  const raiz = document.body.appendChild(Object.assign(document.createElement("div"), { id: "root" }));
  await import("../main");
  expect(await titulo(/Olá, sou o/)).toBeVisible();
  raiz.remove();
});
