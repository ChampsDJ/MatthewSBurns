// Looks for keys, passwords and tokens in the project, including ones split into pieces.
//   node tests/secrets.js            every file in the folder that Git doesn't ignore
//   node tests/secrets.js --staged   only what is about to be committed
//   node tests/secrets.js --history  every line ever committed
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const uuid = /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi;
const patterns = {
  'access key (UUID)': uuid,
  'private key': /-----BEGIN [A-Z ]*PRIVATE KEY/g,
  'AWS key': /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  'GitHub token': /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,})/g,
  'Google key': /\bAIza[\w-]{35}|\bGOCSPX-[\w-]{20,}/g,
  'OpenAI, Anthropic or Stripe key': /\b(?:sk|rk)[-_][\w-]{20,}/g,
  'Slack token or webhook': /\bxox[abeprs]-[\w-]{10,}|hooks\.slack\.com\/services\/\w+/g,
  'Discord webhook': /discord(?:app)?\.com\/api\/webhooks\/\d+/g,
  'npm token': /\bnpm_[A-Za-z0-9]{36}/g,
  'SendGrid key': /\bSG\.[\w-]{16,}\.[\w-]{16,}/g,
  'login token (JWT)': /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}/g,
  'password in a link': /\bhttps?:\/\/[^\s/:@"'<>]+:[^\s/@"'<>]+@/g,
  'named key or password': /\b(?:[\w-]*(?:api|access|secret|private)[_-]?key|[\w-]*(?:password|passwd|secret|token))["']?\s*[:=]\s*["'][^"'\s]{8,}["']/gi,
  'key in a form field': /name=["'](?:access_key|api_?key|token|secret)["'][^>]*value=["'][^"']+/gi,
};
const secretFile = /(^|\/)(\.env(\..+)?|\.npmrc|\.netrc|id_(rsa|dsa|ecdsa|ed25519)|credentials.*\.json|.+\.(pem|key|p12|pfx|jks|kdbx))$/i;

// The Web3Forms key only sends to one inbox, and form.js has to use it, so it is allowed there in pieces.
// It was in index.html before 2026-12-28, so it is also expected in the history. Stored as a hash, not the key.
const formKey = 'b8e9f686b607481ab760c3f3298ff52161e5483937fb27b073d14f6730ca0090';
const isFormKey = (s) => createHash('sha256').update(s.toLowerCase()).digest('hex') === formKey;

export function findSecrets(file, text, { history = false } = {}) {
  const found = secretFile.test(file) ? [`${file}: this kind of file holds secrets`] : [];
  if (text.includes('\0')) return found;
  // Join split strings: 'a', 'b' and 'a' + 'b'.
  const joined = [text.replace(/["'`]\s*,\s*["'`]/g, '-'), text.replace(/["'`]\s*[,+]\s*["'`]/g, '')];
  for (const [name, pattern] of Object.entries(patterns)) {
    const whole = new Set(text.match(pattern));
    const pieces = new Set(joined.flatMap((t) => t.match(pattern) ?? []).filter((s) => !whole.has(s)));
    for (const s of whole) {
      if (history && (isFormKey(s) || (s.match(uuid) ?? []).some(isFormKey))) continue;
      found.push(`${file}: ${name} starting "${s.slice(0, 6)}"`);
    }
    for (const s of pieces) {
      if (isFormKey(s) && (history || file === 'form.js')) continue;
      found.push(`${file}: ${name} split into pieces`);
    }
  }
  return found;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 });
const list = (...args) => git(...args).split('\0').filter(Boolean);

export function scan(mode) {
  if (mode === '--staged') return list('diff', '--cached', '--name-only', '--diff-filter=d', '-z').flatMap((f) => findSecrets(f, git('show', `:${f}`)));
  if (mode === '--history') {
    return git('log', '--all', '-p', '--no-color', '--no-ext-diff', '--format=').split(/^diff --git /m).slice(1).flatMap((d) => {
      const file = d.match(/^\+\+\+ b\/(.*?)\t?$/m)?.[1];
      return file ? findSecrets(file, d.split('\n').filter((l) => /^\+(?!\+\+ )/.test(l)).map((l) => l.slice(1)).join('\n'), { history: true }) : [];
    });
  }
  return list('ls-files', '-co', '--exclude-standard', '-z').filter((f) => existsSync(f)).flatMap((f) => findSecrets(f, readFileSync(f, 'utf8')));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = scan(process.argv[2]);
  if (found.length) {
    console.error(`Stopped: possible secrets found.\n${found.join('\n')}\nRemove them. If one was ever pushed, replace it with a new one too.`);
    process.exit(1);
  }
  console.log(`No secrets found (${process.argv[2]?.slice(2) ?? 'files'}).`);
}
