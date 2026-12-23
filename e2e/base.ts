import { test as base, expect } from "@playwright/test";

// Nada sai para a internet durante os testes; qualquer erro na consola
// (incluindo bloqueios da política de segurança) faz o teste falhar.
export const test = base.extend<{ vigia: void }>({
  vigia: [
    async ({ page }, use) => {
      const erros: string[] = [];
      page.on("pageerror", (e) => erros.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") erros.push(m.text());
      });
      await page.route(
        (url) => url.hostname !== "localhost",
        (rota) => {
          const url = new URL(rota.request().url());
          if (!url.hostname.endsWith("googleapis.com")) erros.push(`pedido externo inesperado: ${url.origin}`);
          return rota.fulfill({ status: 200, contentType: "text/css", body: "" });
        }
      );
      await use();
      expect(erros).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
