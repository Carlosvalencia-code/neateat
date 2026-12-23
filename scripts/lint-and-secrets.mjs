import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT = process.cwd();
const IGNORED_DIRS = new Set(['.git', 'node_modules', '.vercel']);
const TEXT_EXTENSIONS = new Set(['.ts', '.js', '.mjs', '.json', '.yml', '.yaml', '.sql', '.md']);

const SECRET_RULES = [
  { name: 'private-key-header', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'github-pat', regex: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/ },
  { name: 'supabase-token', regex: /\bsbp_[A-Za-z0-9]{20,}\b/ },
  { name: 'aws-access-key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'jwt-literal', regex: /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\b/ },
  {
    name: 'hardcoded-server-secret',
    regex: /\b(?:SUPABASE_SERVICE_ROLE_KEY|VERCEL_OIDC_TOKEN|VERCEL_TOKEN)\s*[:=]\s*["'][A-Za-z0-9_./+=-]{24,}["']/,
  },
];

const errors = [];

function walkFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function checkTrackedForbiddenFiles() {
  try {
    const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
      .split(/\r?\n/)
      .filter(Boolean);
    for (const file of tracked) {
      const normalized = file.replace(/\\/g, '/');
      if (normalized.endsWith('.sqlite') || /\.sqlite-/.test(normalized)) {
        errors.push(`Base SQLite versionada prohibida: ${normalized}`);
      }
      if (/^\.env(\.|$)/.test(normalized) && normalized !== '.env.example') {
        errors.push(`Archivo de entorno versionado prohibido: ${normalized}`);
      }
      if (normalized === '.vercel' || normalized.startsWith('.vercel/')) {
        errors.push(`Carpeta .vercel versionada prohibida: ${normalized}`);
      }
    }
  } catch {
    errors.push('No se pudo verificar git ls-files.');
  }
}

function checkJsonAndPackagePolicies(files) {
  const jsonTargets = files.filter((f) => extname(f) === '.json');
  for (const filePath of jsonTargets) {
    const rel = relative(ROOT, filePath).replace(/\\/g, '/');
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    } catch (err) {
      errors.push(`JSON inválido en ${rel}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }

    if (rel === 'package.json' || /^((apps|packages)\/[^/]+\/package\.json)$/.test(rel)) {
      if (parsed.private !== true) {
        errors.push(`${rel} debe mantener "private": true en etapa piloto.`);
      }
      if (parsed.license !== 'UNLICENSED') {
        errors.push(`${rel} debe mantener "license": "UNLICENSED" hasta ADR legal.`);
      }
    }
  }
}

function checkCodeAndSecrets(files) {
  for (const filePath of files) {
    const rel = relative(ROOT, filePath).replace(/\\/g, '/');
    const name = rel.split('/').pop() ?? '';

    if (name.endsWith('.sqlite') || /\.sqlite-/.test(name)) {
      errors.push(`Archivo SQLite local detectado en árbol del repositorio: ${rel}`);
      continue;
    }

    // Nunca leer .env* reales (solo .env.example es permitido)
    if (name.startsWith('.env')) {
      continue;
    }

    if (!TEXT_EXTENSIONS.has(extname(name))) continue;

    const content = readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^(<<<<<<< |>>>>>>> )/.test(line)) {
        errors.push(`Marcador de conflicto Git en ${rel}:${i + 1}`);
      }
      if ((extname(name) === '.ts' || extname(name) === '.mjs') && /\bdebugger\s*;/.test(line)) {
        errors.push(`Sentencia debugger en ${rel}:${i + 1}`);
      }
      if (rel === 'scripts/lint-and-secrets.mjs') continue;
      for (const rule of SECRET_RULES) {
        if (rule.regex.test(line)) {
          errors.push(`Posible secreto (${rule.name}) detectado en ${rel}:${i + 1}`);
        }
      }
    }
  }
}

const files = walkFiles(ROOT);
checkTrackedForbiddenFiles();
checkJsonAndPackagePolicies(files);
checkCodeAndSecrets(files);

if (errors.length > 0) {
  console.error('Lint/Secret check falló:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(`Lint y escaneo de secretos OK (${files.length} archivos revisados, 0 hallazgos).`);
