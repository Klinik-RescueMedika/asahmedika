'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var root = path.resolve(__dirname, '..');
var bad = 0;
function ok(c, m) { console.log((c ? 'OK     ' : 'GAGAL  ') + m); if (!c) bad++; }
function read(f) { return fs.readFileSync(path.join(root, f), 'utf8'); }
function png(f) {
  var b = fs.readFileSync(path.join(root, f));
  return b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
}
var m = JSON.parse(read('manifest.webmanifest'));
ok(m.name && m.short_name && m.start_url === './' && m.scope === './' && m.display === 'standalone', 'manifest: nama, start_url, scope, display');
var sizes = {};
(m.icons || []).forEach(function (i) {
  var d = png(i.src);
  var want = i.sizes.split('x').map(Number);
  ok(!!d && d[0] === want[0] && d[1] === want[1], 'ikon ' + i.src + ' berukuran ' + i.sizes);
  sizes[i.sizes + ':' + i.purpose] = true;
});
ok(sizes['192x192:any'] && sizes['512x512:any'] && sizes['512x512:maskable'], 'ikon 192, 512, dan maskable tersedia');
var html = read('index.html');
var csp = (html.match(/Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
ok(csp.indexOf('script-src \'self\'') >= 0 && csp.indexOf('unsafe-inline') < 0 && csp.indexOf('unsafe-eval') < 0, 'CSP ketat tanpa unsafe-inline/unsafe-eval');
ok(/viewport-fit=cover/.test(html) && /rel="manifest"/.test(html) && /theme-color/.test(html), 'viewport-fit, tautan manifest, theme-color');
ok(!/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(html), 'tidak ada skrip sebaris');
var refs = [];
html.replace(/(?:href|src)="([^"#?]+)"/g, function (_, p) { if (!/^https?:/.test(p)) refs.push(p); return ''; });
refs.forEach(function (p) { ok(fs.existsSync(path.join(root, p)), 'rujukan index.html ada: ' + p); });
var sw = read('sw.js');
try { new vm.Script(sw); ok(true, 'sw.js sintaks sah'); } catch (e) { ok(false, 'sw.js sintaks: ' + e.message); }
ok(sw.indexOf('url.origin !== self.location.origin') >= 0, 'sw.js tidak menyentuh permintaan lintas asal');
var list = (sw.match(/ASSETS = \[([\s\S]*?)\]/) || [])[1] || '';
(list.match(/'[^']+'/g) || []).forEach(function (q) {
  var p = q.slice(1, -1);
  ok(fs.existsSync(path.join(root, p === './' ? 'index.html' : p)), 'aset pra-cache ada: ' + p);
});
var cfg = read('config.js');
ok(/window\.ASAH_CONFIG\s*=/.test(cfg), 'config.js mendefinisikan ASAH_CONFIG');
var url = (cfg.match(/appUrl:\s*'([^']*)'/) || [])[1] || '';
var valid = /^https:\/\/script\.google\.com\/(?:a\/macros\/[A-Za-z0-9.-]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/.test(url);
console.log('INFO   appUrl ' + (valid ? 'sudah berisi alamat /exec yang sah' : 'masih berupa isian bawaan (wajib diisi sebelum dipakai)'));
['index.html', 'shell.js', 'shell.css', 'sw.js', 'offline.html', 'manifest.webmanifest'].forEach(function (f) { ok(!/http:\/\//.test(read(f)), 'tanpa tautan http:// tidak aman: ' + f); });
console.log(bad ? 'VALIDASI GAGAL: ' + bad : 'VALIDASI LULUS');
process.exit(bad ? 1 : 0);
