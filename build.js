// Usage:  node build.js "secret word" ["hint shown under the box"]
// Encrypts private/main.html + private/app.js into index.html using the secret word.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const [, , rawPw, hint = 'ask me for the secret word 🌸'] = process.argv;
if (!rawPw) {
  console.error('Usage: node build.js "secret word" ["hint"]');
  process.exit(1);
}
const pw = rawPw.trim().toLowerCase();   // the page lowercases/trims what she types too

const dir = __dirname;
const html = fs.readFileSync(path.join(dir, 'private', 'main.html'), 'utf8');
// every private/*.js, in name order: app.js (core) first, then ch1.js, ch2.js ...
const js = fs.readdirSync(path.join(dir, 'private')).filter(f => /\.js$/.test(f)).sort()
  .map(f => fs.readFileSync(path.join(dir, 'private', f), 'utf8')).join('\n;\n');
const shell = fs.readFileSync(path.join(dir, 'shell.html'), 'utf8');

const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const iterations = 250000;
const key = crypto.pbkdf2Sync(pw, salt, iterations, 32, 'sha256');

const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
const plain = Buffer.from(JSON.stringify({ html, js }), 'utf8');
const ct = Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]); // WebCrypto expects tag appended

const payload = JSON.stringify({
  s: salt.toString('base64'),
  v: iv.toString('base64'),
  i: iterations,
  c: ct.toString('base64'),
});

const out = shell
  .replace('/*PAYLOAD*/', () => payload)
  .replace('/*HINT*/', () => hint);

fs.writeFileSync(path.join(dir, 'index.html'), out);
console.log('Built index.html (' + Math.round(out.length / 1024) + ' KB)');
