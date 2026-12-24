// 내 컴퓨터에서 사이트를 띄워 본다. 배포한 곳처럼 .html 을 뺀 주소(/news, /name/승봉도)로도 열린다. 이 컴퓨터에서만 접속할 수 있다
// 사용: node scripts/serve.mjs [포트]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.argv[2] ?? 8000), ROOT = fileURLToPath(new URL('../site/', import.meta.url));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.pdf': 'application/pdf' };
const TEXT = /^text|javascript|json|xml/;

const find = async (path) => {
  const at = normalize(join(ROOT, path)), inside = relative(ROOT, at); if (inside === '..' || inside.startsWith(`..${sep}`)) return null; // site 폴더 밖은 주지 않는다
  for (const file of path.endsWith('/') ? [join(at, 'index.html')] : [at, `${at}.html`]) { const body = await readFile(file).catch(() => null); if (body) return { body, type: TYPES[extname(file)] ?? 'application/octet-stream' }; }
  return null;
};
createServer(async (request, response) => {
  let path; try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); } catch { response.writeHead(400).end(); return; }
  const found = await find(path), page = found ?? await find('/404.html');
  response.writeHead(found ? 200 : 404, { 'Content-Type': TEXT.test(page.type) ? `${page.type}; charset=utf-8` : page.type, 'Cache-Control': 'no-store' }).end(page.body);
}).listen(PORT, 'localhost', () => console.log(`http://localhost:${PORT} 에서 볼 수 있어요. 끄려면 Ctrl+C`));
