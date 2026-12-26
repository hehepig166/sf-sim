import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const root = new URL('../', import.meta.url)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const file = path === '/' ? 'index.html' : path.slice(1)
  const mime = types[extname(file)]
  if (mime && /^(?:index\.html|favicon\.svg|(?:src|data)\/[A-Za-z0-9_./-]+)$/.test(file) && !file.includes('..')) {
    try {
      const body = await readFile(new URL(file, root))
      res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8', 'Cache-Control': 'no-cache' })
      res.end(body)
      return
    } catch { /* missing static file */ }
  }
  res.writeHead(404).end('Not found')
}).listen(port, '127.0.0.1', () => console.log('SF Sim running at http://127.0.0.1:' + port))
