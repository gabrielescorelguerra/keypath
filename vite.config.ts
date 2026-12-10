import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { keypathContent } from './scripts/content/vite-plugin.ts'

/**
 * Lista no service worker (dist/sw.js) os arquivos gerados no build, para que o app
 * inteiro fique guardado na primeira visita e funcione sem internet. Fontes: só os
 * alfabetos latinos em woff2 (os demais o navegador nem pede). A versão do cache muda
 * a cada build com arquivos diferentes.
 */
function precacheList(): Plugin {
  let outDir = 'dist'
  let files: string[] = []
  return {
    name: 'keypath-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    generateBundle(_, bundle) {
      files = Object.keys(bundle).filter((name) => {
        if (name.endsWith('.map') || name.endsWith('.html')) return false
        if (/\.(woff2?|ttf)$/.test(name)) return /-latin(-ext)?-.*\.woff2$/.test(name)
        return true
      })
    },
    async writeBundle() {
      const path = join(outDir, 'sw.js')
      const source = await readFile(path, 'utf8')
      const list = JSON.stringify([
        ...files.map((f) => `./${f}`),
        './favicon.svg',
        './icon-192.png',
        './icon-512.png',
      ])
      // Versão do cache = resumo da lista: cada build novo troca o cache e apaga o antigo.
      const version = createHash('sha256').update(list).digest('hex').slice(0, 10)
      await writeFile(
        path,
        source
          .replace('const PRECACHE = []', `const PRECACHE = ${list}`)
          .replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`),
      )
    },
  }
}

/** Build dos protótipos de redesign (npm run prototipos:build): entrada separada, sem service worker. */
const PROTOTIPOS = process.env.KEYPATH_PROTOTIPOS === '1'

export default defineConfig({
  // Caminho relativo: o build funciona em qualquer subpasta (ex.: GitHub Pages).
  base: './',
  plugins: [react(), keypathContent(), ...(PROTOTIPOS ? [] : [precacheList()])],
  ...(PROTOTIPOS ? { publicDir: false as const } : {}),
  build: {
    ...(PROTOTIPOS
      ? { outDir: 'dist-prototipos', rollupOptions: { input: 'prototipos.html' } }
      : {}),
    // App pessoal, carregado uma vez: ~200 kB compactados no pacote principal é aceitável.
    // Dividir por página (React.lazy) fica para quando o tamanho fizer diferença.
    chunkSizeWarningLimit: 1000,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    css: { modules: { classNameStrategy: 'non-scoped' } },
    projects: [
      {
        // Lógica pura (teoria musical, regras, scripts): sem navegador simulado.
        extends: true,
        test: {
          name: 'logic',
          environment: 'node',
          include: ['src/domain/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
      {
        // Componentes e telas: com DOM simulado.
        extends: true,
        test: {
          name: 'ui',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/domain/**'],
        },
      },
    ],
    globals: true,
  },
})
