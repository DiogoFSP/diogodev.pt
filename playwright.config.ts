import { defineConfig, devices } from "@playwright/test";

const ci = !!process.env.CI;
const servir = (pasta: string, porta: number, extra = "") => ({
  command: `node node_modules/vite/bin/vite.js preview --outDir ${pasta} --port ${porta} --strictPort${extra}`,
  url: `http://localhost:${porta}`,
  reuseExistingServer: false,
});

// Usa o Chrome já instalado (o runner do GitHub também o traz).
const computador = { ...devices["Desktop Chrome"], channel: "chrome" };
const telemovel = { ...devices["Pixel 7"], viewport: { width: 360, height: 740 }, channel: "chrome" };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : "list",
  use: { trace: "retain-on-failure" },
  projects: [
    // o dist que vai ser publicado, só de leitura
    { name: "computador", testMatch: "site.e2e.ts", use: { ...computador, baseURL: "http://localhost:4173" } },
    { name: "telemovel", testMatch: "site.e2e.ts", use: { ...telemovel, baseURL: "http://localhost:4173" } },
    // o admin, num build sem base de dados
    { name: "admin", testMatch: "admin.e2e.ts", use: { ...computador, baseURL: "http://localhost:4174" } },
  ],
  // o Vite só aceita um preview por projeto; o segundo é propositado
  webServer: [servir("dist", 4173), servir("dist-teste", 4174, " --bypass-lock")],
});
