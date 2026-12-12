import { build } from 'esbuild';
import fs from 'node:fs/promises';
await import('./icons.mjs');
await import('./sw.mjs');
await fs.mkdir('dist', { recursive: true });
const { outputFiles } = await build({
  entryPoints: ['js/app.js'],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  write: false,
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
});
const read = (file) => fs.readFile(file, 'utf8');
const data = async (file, type) =>
  'data:' + type + ';base64,' + (await fs.readFile(file)).toString('base64');
const css = (await Promise.all(['styles.css', 'js/chat.css', 'media.css', 'extras.css'].map(read)))
  .join('\n')
  .replace('./assets/barlow.woff2', await data('assets/barlow.woff2', 'font/woff2'))
  .replace('./assets/inter.woff2', await data('assets/inter.woff2', 'font/woff2'));
const js = outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script');
const licenses = (
  await Promise.all(
    ['THREE', 'LUCIDE', 'BARLOW', 'INTER'].map((n) => read('vendor/' + n + '-LICENSE.txt'))
  )
).join('\n');
const icon = await data('assets/icon-192.png', 'image/png');
const html = (await read('index.html'))
  .replace(
    /<link rel="icon"[\s\S]*?<\/script>/,
    () => '<link rel="icon" href="' + icon + '">\n<style>' + css + '</style>'
  )
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script>window.portableGarage=true;' + js + '</script>'
  )
  .replace(
    '</html>',
    () => '<textarea hidden aria-label="Licencias">' + licenses + '</textarea>\n</html>'
  );
await fs.writeFile('dist/Garaje-E36.html', html);
console.log('Versión autónoma en dist/Garaje-E36.html');
