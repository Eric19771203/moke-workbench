import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Project site: https://eric19771203.github.io/moke-workbench/ */
const PAGES_BASE = '/moke-workbench/'

const INDEX_DIR = '/workspace/moke-knowledge/index'

const FILES: Record<string, string> = {
  '/api/knowledge/skills.json': path.join(INDEX_DIR, 'skills.json'),
  '/api/knowledge/categories.json': path.join(INDEX_DIR, 'categories.json'),
}

function requestPath(url: string | undefined): string {
  const pathOnly = (url ?? '').split('?')[0] ?? ''
  const prefix = PAGES_BASE.replace(/\/$/, '')
  if (pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)) {
    const stripped = pathOnly.slice(prefix.length)
    return stripped.startsWith('/') ? stripped : `/${stripped}`
  }
  return pathOnly
}

/**
 * Dev and preview prefer the local knowledge index when that directory exists.
 * If it does not, the request falls through to the snapshot in public/api/knowledge/.
 * The production build never reads INDEX_DIR; Vite copies the snapshot into dist.
 */
function knowledgeIndexPlugin(): Plugin {
  function serve(
    req: { url?: string },
    res: {
      statusCode: number
      setHeader: (name: string, value: string) => void
      end: (body?: string) => void
    },
    next: () => void,
  ) {
    const file = FILES[requestPath(req.url)]
    if (!file || !fs.existsSync(file)) {
      next()
      return
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    fs.createReadStream(file).pipe(res as unknown as NodeJS.WritableStream)
  }

  return {
    name: 'moke-knowledge-index',
    configureServer(server) {
      server.middlewares.use(serve)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve)
    },
  }
}

export default defineConfig(({ command, isPreview }) => ({
  // `vite` stays at /. `vite build` and `vite preview` use the Pages subpath.
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [react(), knowledgeIndexPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
}))
