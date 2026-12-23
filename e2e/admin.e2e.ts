import { expect, test } from "./base.ts";

test("sem sessão, o admin não mostra os projetos", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.locator("input[type=password]")).toBeVisible();
  await expect(page.getByRole("button", { name: "novo projeto" })).toHaveCount(0);
});

test.describe("com sessão local", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("diogo-admin-session", "1"));
    await page.goto("/admin");
    await page.locator('[title^="pré-visualizar e"]').first().click();
  });

  test("editar na pré-visualização e guardar muda a página pública", async ({ page }) => {
    const estado = page.locator(".preview-barra [role=status]");
    const titulo = page.locator("h1 .editavel").first();
    await expect(estado).toHaveText("tudo guardado");

    await titulo.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" 2");
    await expect(titulo).toHaveText("Deep Sea Mining 2");
    await expect(estado).toHaveText("alterações por guardar");

    await page.keyboard.press("Control+s");
    await expect(estado).toHaveText("tudo guardado");

    await page.goto("/projeto/deepsea");
    await expect(page.locator("h1")).toHaveText("Deep Sea Mining 2");
  });

  test("fechar com alterações por guardar pergunta primeiro", async ({ page }) => {
    await page.locator("h1 .editavel").first().click();
    await page.keyboard.type("x");
    let perguntou = false;
    page.once("dialog", (d) => {
      perguntou = true;
      return d.dismiss();
    });
    await page.getByTitle("voltar aos projetos").click();
    expect(perguntou).toBe(true);
    await expect(page.locator(".preview-barra")).toBeVisible();
  });
});
