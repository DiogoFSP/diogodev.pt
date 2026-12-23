import { existsSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Com base de dados, as páginas vêm do sitemap do build; sem ela (PRs do
// Dependabot não têm acesso aos segredos) testa-se o projeto de exemplo.
const rotas = existsSync("dist/sitemap.xml")
  ? [...readFileSync("dist/sitemap.xml", "utf-8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  : ["/", "/sobre", "/contacto", "/projeto/deepsea"];

// Os testes nunca escrevem na base de dados nem enviam mensagens: sem isto,
// cada execução contava como visitas reais nas estatísticas.
async function soLeitura(page: Page) {
  await page.route(/supabase\.co|web3forms\.com/, (rota) =>
    ["GET", "HEAD", "OPTIONS"].includes(rota.request().method()) ? rota.continue() : rota.fulfill({ status: 201, body: "" })
  );
}

function recolherErros(page: Page) {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => {
    // há demos externas que só aceitam ser embebidas a partir de diogodev.pt
    if (m.type() === "error" && !m.text().startsWith("Framing '")) erros.push(m.text());
  });
  return erros;
}

test.beforeEach(({ page }) => soLeitura(page));

for (const rota of rotas) {
  test(`${rota} abre sem erros, sem transbordar e acessível`, async ({ page }) => {
    const erros = recolherErros(page);
    // sem animações, para o contraste não ser medido a meio de uma transição
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(rota);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForLoadState("load");

    await expect(page.locator("[contenteditable], .editar-acao")).toHaveCount(0);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, "deslocação horizontal em px").toBeLessThanOrEqual(1);

    const axe = await new AxeBuilder({ page }).exclude("iframe").options({ preload: false }).analyze();
    const graves = axe.violations
      .filter((v) => v.impact === "critical" || v.impact === "serious")
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 5).join(" | ")}`);
    expect(graves).toEqual([]);
    expect(erros).toEqual([]);
  });
}

test("o painel de admin não abre sem sessão", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.locator('input[type="password"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "novo projeto" })).toHaveCount(0);
});

test("um endereço inexistente mostra a página de erro", async ({ page }) => {
  await page.goto("/nao-existe");
  await expect(page.getByText("404").first()).toBeVisible();
});
