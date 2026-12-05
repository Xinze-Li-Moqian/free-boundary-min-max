// One local server for the whole workspace: the front page at /math, each paper at the address it
// has on the personal site, and the foundations, so that every link between them stays local.
//
//   node workspace/server.mjs [port]
import {createServer as createHttpServer} from 'node:http';
import {join} from 'node:path';
import {createServer} from 'vite';
import {WORKSPACE, readers} from './readers.mjs';
import {homePage} from './home.mjs';

const port = Number(process.argv[2] ?? 5173);
const http = createHttpServer();
const servers = await Promise.all(readers.map(async reader => ({
  reader,
  vite: await createServer({
    configFile: join(reader.root, 'vite.config.js'),
    root: reader.root,
    base: reader.path + '/',
    appType: 'spa',
    server: {middlewareMode: true, ws: {server: http}},
  }),
})));

http.on('request', (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/') {
    res.writeHead(302, {location: WORKSPACE}).end();
    return;
  }
  if (path === WORKSPACE || path === WORKSPACE + '/' || path === WORKSPACE + '/index.html') {
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'}).end(homePage());
    return;
  }
  for (const {reader, vite} of servers) {
    // The site serves a reader without the trailing slash; Vite serves it under its base.
    if (path === reader.path) req.url = reader.path + '/' + req.url.slice(path.length);
    if (req.url.startsWith(reader.path + '/')) {
      vite.middlewares(req, res, () => res.writeHead(404).end());
      return;
    }
  }
  res.writeHead(404, {'content-type': 'text/plain'}).end('Not in the workspace: ' + path);
});

http.listen(port, () => {
  console.log(`Workspace  http://localhost:${port}${WORKSPACE}`);
  for (const {reader} of servers) console.log(`  ${reader.title.padEnd(30)} http://localhost:${port}${reader.path}`);
});
