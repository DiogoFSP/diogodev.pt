import { createHash } from 'node:crypto'
import { copyFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// fallback SPA no GitHub Pages: serve index.html como 404.html
// para links diretos às rotas funcionarem
function spa404(): Plugin {
  return {
    name: 'spa-404-github-pages',
    closeBundle() {
      copyFileSync('dist/index.html', 'dist/404.html')
    },
  }
}

// Política de segurança de conteúdo. O GitHub Pages não deixa definir
// cabeçalhos, por isso vai numa meta tag, e só no build: em desenvolvimento o
// React Refresh precisa de um script inline.
function csp(supabaseUrl: string | undefined): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const bd = supabaseUrl ? new URL(supabaseUrl).origin : ''
        // o onload que ativa as fontes é o único código inline do site
        const onload = html.match(/onload="([^"]*)"/)?.[1]
        const hash = onload ? `'unsafe-hashes' 'sha256-${createHash('sha256').update(onload).digest('base64')}'` : ''
        const regras = [
          "default-src 'none'",
          "base-uri 'none'",
          "object-src 'none'",
          "form-action 'none'",
          `script-src 'self' ${hash}`,
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          'font-src https://fonts.gstatic.com',
          `img-src 'self' data: ${bd}`,
          `media-src 'self' ${bd}`,
          `connect-src 'self' ${bd} ${bd.replace('https:', 'wss:')} https://api.web3forms.com https://dns.google`,
          'frame-src https:',
          'upgrade-insecure-requests',
        ].map((r) => r.replace(/ +/g, ' ').trim())
        return html.replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${regras.join('; ')}" />`,
        )
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: '/',
  plugins: [react(), csp(loadEnv(mode, process.cwd()).VITE_SUPABASE_URL), spa404()],
}))
