#!/usr/bin/env node
// repo-audit.mjs — READ-ONLY repo health audit for MM-Website. Changes nothing.
// Usage (from repo root):  node scripts/repo-audit.mjs            -> prints report
//                          node scripts/repo-audit.mjs --write    -> also writes docs/REPO_AUDIT.md
//                          node scripts/repo-audit.mjs --json     -> machine-readable
// No dependencies. Node 18+.

import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, readdirSync, writeFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const MB = 1024 * 1024;
const BIG_FILE_MB = 2;

const sh = (cmd) => execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * MB });
const tracked = sh('git ls-files -z').split('\0').filter(Boolean);
const exists = (p) => existsSync(join(ROOT, p));
const size = (p) => { try { return statSync(join(ROOT, p)).size; } catch { return 0; } };
const read = (p) => { try { return readFileSync(join(ROOT, p), 'utf8'); } catch { return ''; } };
const mb = (b) => (b / MB).toFixed(1) + ' MB';

const findings = []; // {area, severity, title, detail[], fix}
const add = (area, severity, title, detail, fix) => findings.push({ area, severity, title, detail, fix });

// ---------- 1. Junk that should never be tracked ----------
const JUNK = [
  [/^\.npm-cache\//, 'npm cache'],
  [/^test-results\//, 'test run output'],
  [/(^|\/)debug\.log$|\.log$/, 'log file'],
  [/^_tmp[-\w]*\.(mjs|js|ts)$/, 'throwaway script'],
  [/^\.draft-[\w-]+\.txt$/, 'draft output'],
  [/^\.scratch-/, 'scratch file'],
  [/^build-output\.txt$/, 'build output'],
  [/^\.superpowers\//, 'agent scratch (already in .gitignore)'],
  [/\.DS_Store$|Thumbs\.db$/, 'OS junk'],
  [/\.tsbuildinfo$/, 'build info'],
];
const junkHits = {};
for (const f of tracked) for (const [re, label] of JUNK) if (re.test(f)) (junkHits[label] ??= []).push(f);
for (const [label, files] of Object.entries(junkHits)) {
  const bytes = files.reduce((a, f) => a + size(f), 0);
  add('Repo hygiene', 'high', `${files.length} tracked ${label} file(s) (${mb(bytes)})`,
    files.slice(0, 6).concat(files.length > 6 ? [`…and ${files.length - 6} more`] : []),
    'git rm -r --cached <paths>, then add the pattern to .gitignore');
}

// ---------- 2. Big files in git (slow clones, slow Vercel builds) ----------
const big = tracked.map((f) => [f, size(f)]).filter(([, s]) => s > BIG_FILE_MB * MB).sort((a, b) => b[1] - a[1]);
if (big.length) {
  add('Repo size', 'high', `${big.length} tracked file(s) over ${BIG_FILE_MB} MB (${mb(big.reduce((a, [, s]) => a + s, 0))} total)`,
    big.slice(0, 15).map(([f, s]) => `${mb(s).padStart(9)}  ${f}`),
    'Move video/spreadsheets to object storage or Git LFS; delete exact duplicates. Removing from HEAD does NOT shrink history — see CLEANUP_PLAN.');
}

// ---------- 3. Exact duplicate files (by content hash) ----------
{
  const byHash = {};
  for (const f of tracked) {
    const s = size(f);
    if (s < 100 * 1024) continue;
    try {
      const h = sh(`git hash-object -- "${f.replace(/"/g, '\\"')}"`).trim();
      (byHash[h] ??= []).push(f);
    } catch {}
  }
  const dups = Object.values(byHash).filter((g) => g.length > 1);
  if (dups.length) add('Repo size', 'medium', `${dups.length} group(s) of byte-identical large files`,
    dups.slice(0, 10).map((g) => g.join('  ==  ')), 'Keep one canonical copy; point code at it.');
}

// ---------- 4. Root clutter ----------
const ROOT_ALLOW = new Set(['.claude', '.env.example', '.git', '.github', '.gitignore', 'AGENTS.md', 'CLAUDE.md', 'Claude.md', 'CHANGELOG.md',
  'README.md', 'android', 'app', 'app.json', 'appscript', 'capacitor.config.ts', 'components', 'docs', 'eslint.config.mjs', 'ios', 'lib',
  'middleware.ts', 'mobile', 'next.config.ts', 'package-lock.json', 'package.json', 'postcss.config.mjs', 'public', 'scripts', 'supabase',
  'tsconfig.app.json', 'tsconfig.json', 'vercel.json', 'proxy.ts']);
const rootTracked = [...new Set(tracked.map((f) => f.split('/')[0]))];
const clutter = rootTracked.filter((n) => !ROOT_ALLOW.has(n));
if (clutter.length) add('Repo hygiene', 'medium', `${clutter.length} unexpected item(s) at repo root`,
  clutter, 'Move specs/legal docs to docs/, data & media out of the repo, delete the rest.');

// ---------- 5. Case-insensitive agent-file clash (breaks on Mac/Linux, fine on Windows) ----------
{
  const lower = {};
  for (const f of tracked.filter((f) => !f.includes('/'))) (lower[f.toLowerCase()] ??= []).push(f);
  const clash = Object.values(lower).filter((g) => g.length > 1);
  if (clash.length) add('Agent context', 'high', 'Filename case clash', clash.map((g) => g.join(' vs ')), 'Rename so each name is unique ignoring case.');
}

// ---------- 6. Agent context health ----------
{
  const ctx = ['AGENTS.md', 'Claude.md', 'CLAUDE.md'].filter(exists);
  const agentsTxt = read('AGENTS.md');
  const claudeTxt = read(exists('CLAUDE.md') ? 'CLAUDE.md' : 'Claude.md');
  if (ctx.length > 1 && agentsTxt && claudeTxt) {
    const a = new Set(agentsTxt.split('\n').map((l) => l.trim()).filter((l) => l.length > 30));
    const shared = claudeTxt.split('\n').map((l) => l.trim()).filter((l) => a.has(l)).length;
    add('Agent context', 'medium', `${ctx.length} agent instruction files (${ctx.join(', ')}); ${shared} identical long line(s)`,
      ['Different agents read different files, so rules drift apart.'],
      'One source of truth (AGENTS.md); make CLAUDE.md a 2-line pointer to it.');
  }
  for (const f of ctx) {
    const txt = read(f);
    const refs = [...txt.matchAll(/`((?:docs|scripts|lib|app|mobile|supabase)\/[^`\s]+)`/g)].map((m) => m[1].replace(/[.,;:]+$/, ''));
    const dead = [...new Set(refs)].filter((r) => !r.includes('*') && !r.includes('<') && !exists(r) && !exists(r.replace(/\/$/, '')));
    if (dead.length) add('Agent context', 'high', `${f} points at ${dead.length} path(s) that don't exist`, dead, 'Fix or remove — agents will chase these.');
  }
  const claudeSettings = read('.claude/settings.json');
  const winPaths = claudeSettings.match(/\/\/c\/Users\/[^"\s)]+|C:\\\\Users\\\\[^"\s)]+/g);
  if (winPaths) add('Agent context', 'medium', '.claude/settings.json has machine-specific paths / one-off commands',
    [...new Set(winPaths)].slice(0, 5), 'Move personal allow-rules to .claude/settings.local.json (gitignored).');
  if (!/settings\.local\.json/.test(read('.gitignore'))) add('Agent context', 'low', '.claude/settings.local.json is not gitignored', [], 'Add `.claude/settings.local.json` to .gitignore.');
  const wc = (t) => t.split(/\s+/).filter(Boolean).length;
  if (wc(agentsTxt) + wc(claudeTxt) > 2500) add('Agent context', 'medium', 'Agent instruction files are large', [`${wc(agentsTxt)} + ${wc(claudeTxt)} words loaded on every session`], 'Keep the always-loaded file under ~1,000 words; link to docs/ for detail.');
}

// ---------- 7. Docs sprawl ----------
{
  const docs = tracked.filter((f) => f.startsWith('docs/'));
  const docMd = docs.filter((f) => /\.(md|html)$/.test(f));
  const indexCandidates = ['docs/README.md', 'docs/INDEX.md'].filter(exists);
  const corpus = [read('AGENTS.md'), read('Claude.md'), read('CLAUDE.md'), read('README.md'), ...indexCandidates.map(read)].join('\n');
  const unref = docMd.filter((f) => !corpus.includes(f) && !corpus.includes(basename(f)));
  if (docs.length > 60) add('Docs', 'medium', `docs/ has ${docs.length} files; ${unref.length} not referenced from any index or agent file`,
    [indexCandidates.length ? `index: ${indexCandidates.join(', ')}` : 'no docs/README.md or docs/INDEX.md exists', ...unref.slice(0, 8)],
    'Create docs/INDEX.md (current/ vs archive/), move dated reviews & handoffs to docs/archive/.');
  const dated = docs.filter((f) => /-(20\d\d-\d\d-\d\d)/.test(f));
  const reviews = docs.filter((f) => /review|handoff|inventory|audit/i.test(f));
  const drafts = docs.filter((f) => /DRAFT/.test(f));
  add('Docs', 'low', 'Docs that look like finished one-off artifacts', [`${dated.length} date-stamped`, `${reviews.length} review/handoff/inventory/audit`, `${drafts.length} DRAFT-named`],
    'Archive (docs/archive/) rather than delete — nothing is lost, agents stop reading them by default.');
  const rootDocs = tracked.filter((f) => !f.includes('/') && /\.md$/.test(f) && !['README.md', 'AGENTS.md', 'Claude.md', 'CLAUDE.md', 'CHANGELOG.md'].includes(f));
  if (rootDocs.length) add('Docs', 'medium', `${rootDocs.length} spec/legal/etc. markdown files at repo root`, rootDocs.map((f) => `${mb(size(f)).padStart(8)}  ${f}`), 'Move into docs/ (legal/, specs/) and update references in AGENTS.md.');
}

// ---------- 8. Supabase migrations ----------
{
  const sqlTop = tracked.filter((f) => /^supabase\/[^/]+\.sql$/.test(f));
  const migDir = tracked.filter((f) => f.startsWith('supabase/migrations/'));
  const numbered = sqlTop.filter((f) => /^supabase\/\d{8,14}_/.test(f));
  if (sqlTop.length > 5 && migDir.length === 0)
    add('Supabase', 'high', `${sqlTop.length} loose .sql files, 0 files in supabase/migrations/`,
      ['No ordered migration history → the repo cannot rebuild the database and drift between prod/staging is invisible.', `${numbered.length} have a timestamp prefix`],
      'Baseline once with `supabase db pull`, then use `supabase migration new` going forward. Archive the loose files to supabase/legacy/.');
  const rollback = sqlTop.filter((f) => /rollback/i.test(f));
  if (rollback.length) add('Supabase', 'low', 'Rollback scripts sit next to forward scripts', rollback, 'Keep in supabase/rollbacks/ so nobody runs them by accident.');
  const hugeSql = sqlTop.map((f) => [f, size(f)]).filter(([, s]) => s > 500 * 1024);
  if (hugeSql.length) add('Supabase', 'low', 'Very large seed-style SQL in migrations area', hugeSql.map(([f, s]) => `${mb(s)}  ${f}`), 'Move seed/data loads to supabase/seed/.');
  const drafts = tracked.filter((f) => /DRAFT.*\.sql$/.test(f));
  if (drafts.length) add('Supabase', 'medium', 'DRAFT SQL committed', drafts, 'Destructive-looking drafts (account reset) should not sit where they can be run by mistake — archive or delete.');
}

// ---------- 9. Env var drift ----------
{
  const codeFiles = tracked.filter((f) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f) && !f.startsWith('.npm-cache/') && !f.startsWith('test-results/'));
  const used = new Map();
  for (const f of codeFiles) {
    const t = read(f);
    for (const m of t.matchAll(/process\.env\.([A-Z][A-Z0-9_]+)|process\.env\[['"]([A-Z][A-Z0-9_]+)['"]\]/g)) {
      const k = m[1] || m[2]; (used.get(k) ?? used.set(k, new Set()).get(k)).add(f);
    }
  }
  const documented = new Set();
  for (const ef of ['.env.example', 'mobile/.env.example']) for (const l of read(ef).split('\n')) { const m = l.match(/^\s*#?\s*([A-Z][A-Z0-9_]+)\s*=/); if (m) documented.add(m[1]); }
  const BUILTIN = new Set(['NODE_ENV', 'VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_GIT_COMMIT_SHA', 'CI', 'PORT', 'NEXT_RUNTIME', 'NEXT_PHASE', 'TZ', 'HOME', 'PATH', 'VERCEL_REGION', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_BRANCH_URL']);
  const undocumented = [...used.keys()].filter((k) => !documented.has(k) && !BUILTIN.has(k)).sort();
  const unused = [...documented].filter((k) => !used.has(k) && !k.startsWith('EXPO_PUBLIC_')).sort();
  if (undocumented.length) add('Env vars', 'medium', `${undocumented.length} env var(s) used in code but missing from .env.example`, undocumented, 'Add them (names only) so a fresh Vercel project / new agent knows what to set.');
  if (unused.length) add('Env vars', 'low', `${unused.length} env var(s) in .env.example never read by code`, unused, 'Delete from .env.example, then delete from Vercel project settings (needs dashboard).');
  const scripts = [...used.entries()].filter(([, fs]) => [...fs].every((f) => f.startsWith('scripts/'))).map(([k]) => k).filter((k) => !BUILTIN.has(k));
  if (scripts.length) add('Env vars', 'low', `${scripts.length} var(s) read only by scripts/ (don't belong in Vercel prod)`, scripts.sort().slice(0, 25), 'Keep these local/CI-only; remove from Vercel if present.');
}

// ---------- 10. Unused dependencies (web + mobile) ----------
function unusedDeps(pkgPath, srcRoots, label) {
  if (!exists(pkgPath)) return;
  const pkg = JSON.parse(read(pkgPath));
  const files = tracked.filter((f) => srcRoots.some((r) => f.startsWith(r)) && /\.(ts|tsx|js|jsx|mjs|cjs|json)$/.test(f) && !/package(-lock)?\.json$/.test(f));
  const blob = files.map(read).join('\n') + read('next.config.ts') + read('capacitor.config.ts');
  const cfgFiles = [...(exists('postcss.config.mjs') ? [read('postcss.config.mjs')] : []), read('eslint.config.mjs'), read('tsconfig.json'), read(pkgPath.replace('package.json', 'app.config.js')), read(pkgPath.replace('package.json', 'app.json'))].join('\n');
  const SKIP = /^(@types\/|typescript$|eslint|tailwindcss$|@tailwindcss\/|tsx$|expo$|react$|react-dom$|react-native$|@capacitor\/cli$|supabase$|playwright$)/;
  const maybe = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((d) => !SKIP.test(d))
    .filter((d) => !blob.includes(`'${d}`) && !blob.includes(`"${d}`) && !cfgFiles.includes(d));
  if (maybe.length) add('Dependencies', 'medium', `${label}: ${maybe.length} dependency(ies) with no import found`, maybe,
    'VERIFY then remove (some are plugins/native modules loaded by config). `npm uninstall <pkg>` and run build + tests.');
}
unusedDeps('package.json', ['app/', 'components/', 'lib/', 'scripts/', 'middleware.ts', 'proxy.ts'], 'web');
unusedDeps('mobile/package.json', ['mobile/src/', 'mobile/app/', 'mobile/modules/', 'mobile/targets/'], 'mobile');

// ---------- 11. Possibly-legacy routes ----------
{
  const routeFiles = tracked.filter((f) => f.startsWith('app/') && /(page|route)\.(tsx|ts)$/.test(f));
  const byDir = {};
  for (const f of tracked.filter((f) => f.startsWith('app/'))) { const d = f.split('/')[1]; (byDir[d] ??= []).push(f); }
  const small = Object.entries(byDir).filter(([d, fs]) => fs.length <= 2 && !d.startsWith('.') && /\.(tsx|ts)$/.test(fs.join()))
    .map(([d, fs]) => `app/${d}  (${fs.length} file${fs.length > 1 ? 's' : ''})`);
  const legacyNames = Object.keys(byDir).filter((d) => /^(dev|dev-v1|dev-website|tourneys|watch-live|website|new-user)$/.test(d)).map((d) => `app/${d}`);
  const redirectOnly = routeFiles.filter((f) => size(f) < 400 && /redirect\(|permanentRedirect/.test(read(f)));
  add('Routes', 'low', `${routeFiles.length} route files; ${small.length} tiny route folders`, [
    ...(legacyNames.length ? [`legacy-named: ${legacyNames.join(', ')}`] : []),
    ...(redirectOnly.length ? [`redirect-only (candidates for next.config redirects): ${redirectOnly.join(', ')}`] : []),
    ...small.slice(0, 10)],
    'Move redirects into next.config.ts `redirects()`; delete routes with zero inbound links AFTER checking analytics.');
}

// ---------- 12. Secrets sweep (values never printed) ----------
{
  const PATTERNS = [
    [/sk_live_[A-Za-z0-9]{10,}/, 'Stripe live key'], [/AKIA[0-9A-Z]{16}/, 'AWS access key'], [/ghp_[A-Za-z0-9]{30,}/, 'GitHub token'],
    [/re_[A-Za-z0-9]{24,}/, 'Resend key?'], [/eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/, 'JWT (Supabase key?)'],
    [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----\s*[A-Za-z0-9+/=\n]{40,}/, 'private key body'],
  ];
  const hits = [];
  for (const f of tracked) {
    if (/package-lock\.json$|^\.npm-cache\/|\.(png|jpe?g|webp|mp4|xlsx|ico|ttf|woff2?)$/i.test(f) || size(f) > 3 * MB) continue;
    const t = read(f);
    for (const [re, label] of PATTERNS) if (re.test(t)) hits.push(`${f}  [${label}]`);
  }
  add('Secrets', hits.length ? 'critical' : 'info', hits.length ? `${hits.length} possible secret(s) in tracked files` : 'No secret-shaped strings in tracked files (HEAD only)',
    hits.length ? hits : ['Git HISTORY was not scanned. Run: npx gitleaks detect  (repo is PUBLIC — anything ever committed is exposed).'],
    hits.length ? 'Rotate the key first, then remove it.' : 'Run gitleaks on full history before launch.');
}

// ---------- 13. CI / Vercel config ----------
{
  const v = read('vercel.json');
  if (/"regions"\s*:\s*\[\s*"yul1"/.test(v)) add('Vercel', 'medium', 'Functions pinned to yul1 (Montreal)', ['Your Supabase region should match; otherwise every query crosses regions.'], 'Compare with the Supabase project region; align them (usually iad1 for US users).');
  if (!tracked.some((f) => /^\.github\/workflows\/.*(ci|test|lint|typecheck)/i.test(f)))
    add('CI', 'high', 'No CI workflow runs typecheck / lint / unit tests on PRs', tracked.filter((f) => f.startsWith('.github/workflows/')),
      'Add a ci.yml (tsc --noEmit, eslint, npm test) and make it required on main. Vercel builds currently are your only gate: recent production deploys have errored from broken commits.');
  const vignore = exists('.vercelignore');
  if (!vignore) add('Vercel', 'medium', 'No .vercelignore', ['Uploads/clones everything: mobile/, android/, ios/, docs/, videos, spreadsheets.'], 'Add .vercelignore for mobile/ android/ ios/ docs/ test-results/ *.mp4 *.xlsx (speeds builds).');
}

// ---------- output ----------
const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
findings.sort((a, b) => order[a.severity] - order[b.severity]);
if (args.has('--json')) { console.log(JSON.stringify(findings, null, 2)); process.exit(0); }

const totalBytes = tracked.reduce((a, f) => a + size(f), 0);
let out = `# Repo audit\n\nGenerated ${new Date().toISOString().slice(0, 10)} · ${tracked.length} tracked files · ${mb(totalBytes)} (working tree)\n\nRead-only. Nothing was changed.\n`;
const counts = findings.reduce((a, f) => ((a[f.severity] = (a[f.severity] || 0) + 1), a), {});
out += `\n**Summary:** ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(' · ')}\n`;
for (const f of findings) {
  out += `\n## [${f.severity.toUpperCase()}] ${f.area}: ${f.title}\n`;
  for (const d of f.detail) out += `- ${d}\n`;
  if (f.fix) out += `**Fix:** ${f.fix}\n`;
}
console.log(out);
if (args.has('--write')) { writeFileSync(join(ROOT, 'docs/REPO_AUDIT.md'), out); console.error('wrote docs/REPO_AUDIT.md'); }
