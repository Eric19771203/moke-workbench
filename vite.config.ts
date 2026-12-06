import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const INDEX_DIR = '/workspace/moke-knowledge/index'

const FILES: Record<string, string> = {
  '/api/knowledge/skills.json': path.join(INDEX_DIR, 'skills.json'),
  '/api/knowledge/categories.json': path.join(INDEX_DIR, 'categories.json'),
}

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
    const url = (req.url ?? '').split('?')[0] ?? ''
    const file = FILES[url]
    if (!file) {
      next()
      return
    }
    if (!fs.existsSync(file)) {
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: '知识库索引未找到', path: file }))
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

export default defineConfig({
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
})
