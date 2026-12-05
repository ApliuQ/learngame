import { createServer } from 'node:http';
import { cp, mkdir, readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = ['index.html', 'style.css', 'icon.svg', 'manifest.webmanifest', 'sw.js', 'src'];
const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml',
  '.webmanifest':'application/manifest+json', '.mp3':'audio/mpeg'};
if (process.argv[2] === 'build') {
  await mkdir(resolve(root, 'dist'), {recursive:true});
  await Promise.all(assets.map(name => cp(resolve(root, name), resolve(root, 'dist', name), {recursive:true})));
  console.log('静态站点已生成到 dist/');
} else {
  const dir = resolve(root, process.argv.includes('--dist') ? 'dist' : '.');
  const port = Number(process.env.PORT || 5173);
  createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = resolve(dir, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
      if (!file.startsWith(dir + sep) || !types[extname(file)]) throw new Error();
      const body = await readFile(file);
      const type = types[extname(file)];
      res.writeHead(200, {'Content-Type': type.startsWith('audio/') ? type : type + '; charset=utf-8'});
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  }).listen(port, '0.0.0.0', () => console.log('http://localhost:' + port));
}
