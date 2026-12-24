import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const FORBIDDEN_FILES = ['.env', '.env.local'];
const SECRET_PATTERNS = [
  /BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY/,
  /AKIA[0-9A-Z]{16}/,
  /aws_secret_access_key\s*[:=]\s*['"]?[A-Za-z0-9/+=]{20,}/i,
];
const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'coverage',
  '.git',
  'docs',
  '.cursor',
  '.next',
  '.gradle',
  'Pods',
]);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) {
      continue;
    }
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      walk(fullPath, files);
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

let failed = false;

for (const file of FORBIDDEN_FILES) {
  if (existsSync(join(ROOT, file))) {
    try {
      execSync(`git ls-files --error-unmatch ${file}`, { stdio: 'ignore' });
      console.error(`Secret scan failed: ${file} is tracked by git.`);
      failed = true;
    } catch {
      // Untracked local env files are allowed.
    }
  }
}

for (const file of walk(ROOT)) {
  if (!/\.(ts|js|mjs|cjs|json|yml|yaml|md|sql|example)$/.test(file)) {
    continue;
  }
  const contents = readFileSync(file, 'utf8');
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(contents)) {
      console.error(`Secret scan failed: potential secret in ${file}`);
      failed = true;
    }
  }
}

if (failed) {
  process.exit(1);
}

console.log('Secret scan passed.');
