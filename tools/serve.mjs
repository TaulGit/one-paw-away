import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
export async function serve(root, port = 0, render = null) {
  const base = resolve(root)
  const server = createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://localhost')
      const route = pathname === '/' ? 'index.html' : pathname.slice(1)
      if (render && route === 'print') {
        res.writeHead(200, { 'Content-Type': types['.html'] })
        res.end(await render(new URL(req.url, 'http://localhost').searchParams))
        return
      }
      if (!/^(index\.html|(assets|src)\/[\w.-]+)$/.test(route)) throw Error()
      const path = resolve(base, route)
      if (!path.startsWith(base + sep) || !types[extname(path)]) throw Error()
      const data = await readFile(path)
      res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })
  await new Promise((done, reject) => server.once('error', reject).listen(port, '127.0.0.1', done))
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/' }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(
    process.argv.includes('--dist') ? 'dist' : '.',
    Number(process.env.PORT || 5173)
  )
  console.log('One Paw Away · ' + url)
}
