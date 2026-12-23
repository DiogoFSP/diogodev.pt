export const SITE = "https://diogodev.pt";
export const IMAGEM_OMISSAO = `${SITE}/og-image.png`;

export const escapar = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const loc = (v, lang = "en") => (v == null ? "" : typeof v === "object" ? v[lang] || v.pt || v.en || "" : v);

export function cortar(texto, max = 200) {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (limpo.length <= max) return limpo;
  return limpo.slice(0, limpo.lastIndexOf(" ", max - 1)) + "…";
}

export const slugValido = (slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(slug));

function substituir(html, padrao, novo) {
  if (!padrao.test(html)) throw new Error(`tag não encontrada no index.html: ${padrao}`);
  // função em vez de string: um "$" no conteúdo não é interpretado pelo replace
  return html.replace(padrao, (_tag, antes, depois) =>
    typeof antes === "string" ? antes + novo + depois : novo
  );
}

export function paginaSimples(base, { titulo, descricao, url, imagem = IMAGEM_OMISSAO }) {
  let html = base;
  html = substituir(html, /<title>[\s\S]*?<\/title>/, `<title>${escapar(titulo)}</title>`);
  html = substituir(html, /(<meta name="description" content=")[^"]*(")/, escapar(descricao));
  html = substituir(html, /(<link rel="canonical" href=")[^"]*(")/, escapar(url));
  html = substituir(html, /(<meta property="og:title" content=")[^"]*(")/, escapar(titulo));
  html = substituir(html, /(<meta property="og:description" content=")[^"]*(")/, escapar(descricao));
  html = substituir(html, /(<meta property="og:url" content=")[^"]*(")/, escapar(url));
  html = substituir(html, /(<meta property="og:image" content=")[^"]*(")/, escapar(imagem));
  html = substituir(html, /(<meta name="twitter:title" content=")[^"]*(")/, escapar(titulo));
  html = substituir(html, /(<meta name="twitter:description" content=")[^"]*(")/, escapar(descricao));
  html = substituir(html, /(<meta name="twitter:image" content=")[^"]*(")/, escapar(imagem));
  return html;
}

export function paginaDoProjeto(base, p, temImagem = false) {
  const titulo = `${p.title} — Diogo Pinto`;
  const descricao = cortar(loc(p.summary) || loc(p.tagline) || "");
  const url = `${SITE}/projeto/${p.slug}`;
  const imagem = temImagem ? `${SITE}/og/${p.slug}.png` : IMAGEM_OMISSAO;
  const alt = `${p.title} — ${loc(p.tagline) || "projeto"}`;

  let html = paginaSimples(base, { titulo, descricao, url, imagem });
  html = substituir(html, /(<meta property="og:type" content=")[^"]*(")/, "article");
  html = substituir(html, /(<meta property="og:image:alt" content=")[^"]*(")/, escapar(alt));

  return html;
}

// a mesma regra de src/demoForm.ts: só com vídeo não há página /demo
export const temPaginaDemo = (d) => !!d && (d.tipo === "guia" || !!d.url?.trim() || !d.video?.trim());

export function paginaDaDemo(base, p, temImagem = false) {
  const nome = loc(p.demo_config?.titulo) || "Demo";
  const titulo = `${p.title} — ${nome}`;
  const descricao = cortar(`${nome}: ${loc(p.summary) || loc(p.tagline) || p.title}`);
  const url = `${SITE}/projeto/${p.slug}/demo`;
  const imagem = temImagem ? `${SITE}/og/${p.slug}.png` : IMAGEM_OMISSAO;
  return paginaSimples(base, { titulo, descricao, url, imagem });
}

export function sitemap(urls) {
  const linhas = urls.map((u) => `  <url><loc>${escapar(u)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${linhas}\n</urlset>\n`;
}
