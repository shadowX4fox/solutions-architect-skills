#!/usr/bin/env bun
// serve-page.js — one generated page, on this computer only, for the desktop app's Browser pane.
//
//   bun serve-page.js <file.html> [--lang en|es]      prints the page's address, then serves until it is stopped
//
// The pane opens a local file only up to a size the command center passes, so the page is served instead: from 127.0.0.1,
// under a random path nobody else on the machine can guess, that one file and nothing beside it, read again on every load (a regenerated page
// shows on reload). Into the copy it serves — never the file — goes a button that opens the file itself in the system's
// browser, beside the viewer's photo button. The port comes from the file's path, so the page finds what it kept
// (the theme) the next time; taken, any free one. sa-alia starts it and its end is the session's.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/** The command that opens a file with the system's viewer. */
const opener = (file, platform = process.platform) => (platform === 'win32' ? ['cmd', '/c', 'start', '', file] : platform === 'darwin' ? ['open', file] : ['xdg-open', file]);
const portOf = (file) => 41000 + (parseInt(crypto.createHash('sha256').update(file).digest('hex').slice(0, 8), 16) % 8000);

const TEXT = { en: { label: 'Open apart', title: 'Open this page in your own browser', fail: 'It did not open' }, es: { label: 'Abrir aparte', title: 'Abrir esta página en tu navegador', fail: 'No se abrió' } };
/** The page with its button: before the last `</body>`, or at the end of a page that closes none. */
function withButton(html, lang) {
  const t = TEXT[lang] || TEXT.en;
  const add = `<script>(function () {
  var b = document.createElement('button'), t = ${JSON.stringify(t)}, at = document.getElementById('b-photo');
  b.id = 'b-apart'; b.type = 'button'; b.className = 'info-btn'; b.textContent = '\\u2197 ' + t.label; b.title = t.title;
  b.addEventListener('click', function () {
    fetch('open', { method: 'POST', headers: { 'x-alia': '1' } }).then(function (r) { if (!r.ok) throw 0; }).catch(function () { b.textContent = '\\u2715 ' + t.fail; });
  });
  if (at && at.parentNode) at.parentNode.insertBefore(b, at.nextSibling);
  else { b.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9999'; document.body.appendChild(b); }
})();</script>`;
  const i = html.lastIndexOf('</body>');
  return i < 0 ? html + '\n' + add : html.slice(0, i) + add + html.slice(i);
}

/** `launch` opens the file; a test passes its own. */
function serve(file, { lang = 'en', launch = (f) => Bun.spawnSync(opener(f), { timeout: 15000 }).exitCode === 0, port = portOf(file) } = {}) {
  const base = `/${crypto.randomBytes(16).toString('hex')}/`;
  const options = (p) => ({
    hostname: '127.0.0.1', port: p,
    fetch(req, server) {
      const url = new URL(req.url);
      // a page elsewhere that points its own name at this address does not read it
      if (req.headers.get('host') !== `127.0.0.1:${server.port}` || !url.pathname.startsWith(base)) return new Response('Not found', { status: 404 });
      const what = url.pathname.slice(base.length);
      if (what === '' && req.method === 'GET') {
        try { return new Response(withButton(fs.readFileSync(file, 'utf8'), lang), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }); } catch { return new Response('The page is not there any more.', { status: 404 }); }
      }
      if (what === 'open' && req.method === 'POST' && req.headers.get('x-alia') === '1') return new Response(null, { status: launch(file) ? 204 : 500 });
      return new Response('Not found', { status: 404 });
    },
  });
  let server; try { server = Bun.serve(options(port)); } catch { server = Bun.serve(options(0)); }
  return { server, url: `http://127.0.0.1:${server.port}${base}` };
}

module.exports = { serve, withButton, opener, portOf };

if (require.main === module) {
  const args = process.argv.slice(2), file = args[0] && path.resolve(args[0]), i = args.indexOf('--lang');
  if (!file || !/\.html$/.test(file) || !fs.existsSync(file)) { console.error('Usage: bun serve-page.js <file.html> [--lang en|es]'); process.exit(2); }
  console.log(serve(file, { lang: i < 0 ? 'en' : args[i + 1] }).url);
}
