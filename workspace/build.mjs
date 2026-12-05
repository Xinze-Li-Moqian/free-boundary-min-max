// Build the whole workspace into workspace/dist, laid out as the personal site serves it:
// dist/math/index.html, dist/papers/<paper>/index.html and dist/foundations/index.html.
//
//   node workspace/build.mjs
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'vite';
import {ROOT, WORKSPACE, readers} from './readers.mjs';
import {homePage} from './home.mjs';

const dist = join(ROOT, 'workspace/dist');
rmSync(dist, {recursive: true, force: true});
for (const reader of readers) {
  await build({
    configFile: join(reader.root, 'vite.config.js'),
    root: reader.root,
    base: reader.path + '/',
    logLevel: 'warn',
    build: {outDir: join(dist, reader.path), emptyOutDir: true},
  });
  console.log('built ' + reader.path + '/');
}
mkdirSync(join(dist, WORKSPACE), {recursive: true});
writeFileSync(join(dist, WORKSPACE, 'index.html'), homePage());
console.log('built ' + WORKSPACE);
