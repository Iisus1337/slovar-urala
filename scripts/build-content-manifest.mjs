/**
 * Пломба на тексты: content/.sha256 хранит sha256 каждого файла content/
 * (статьи, страницы, JSON разделов и заданий).
 *
 * prebuild запускает проверку и падает, если текст статьи, определения,
 * примеры или формулировки заданий изменились — так правка не проскочит
 * незаметно. Осознанная правка: `npm run content:manifest` обновит пломбу.
 *
 * Переводы строк приводятся к LF, поэтому хеши одинаковы на Windows и в CI.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = 'content';
const MANIFEST = path.join(ROOT, '.sha256');
const update = process.argv.includes('--update');

async function walk(dir) {
  const files = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.isFile() && entry.name !== '.sha256') files.push(full);
  }
  return files;
}

/** Единый перевод строк: CRLF и LF дают одинаковый хеш на Windows и в CI. */
async function hashFile(file) {
  const raw = await fs.readFile(file, 'utf8');
  return crypto
    .createHash('sha256')
    .update(raw.replace(/\r\n/g, '\n'), 'utf8')
    .digest('hex');
}

const files = (await walk(ROOT)).sort((a, b) => a.localeCompare(b, 'en'));
const hashes = new Map();
for (const file of files) {
  hashes.set(path.relative(ROOT, file).split(path.sep).join('/'), await hashFile(file));
}

const render = () =>
  [...hashes.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([rel, hash]) => `${hash}  ${rel}`)
    .join('\n') + '\n';

if (update) {
  await fs.writeFile(MANIFEST, render(), 'utf8');
  console.log(`content/.sha256 обновлён: ${hashes.size} файлов`);
  process.exit(0);
}

let saved = new Map();
try {
  const raw = await fs.readFile(MANIFEST, 'utf8');
  saved = new Map(
    raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [hash, ...rest] = line.split(/\s+/);
        return [rest.join(' '), hash];
      }),
  );
} catch {
  console.error('content/.sha256 не найден — создайте пломбу: npm run content:manifest');
  process.exit(1);
}

const problems = [];
for (const [rel, hash] of hashes) {
  const known = saved.get(rel);
  if (!known) problems.push(`новый файл: ${rel}`);
  else if (known !== hash) problems.push(`изменён: ${rel}`);
}
for (const rel of saved.keys()) {
  if (!hashes.has(rel)) problems.push(`удалён: ${rel}`);
}

if (problems.length) {
  console.error('\nТексты content/ изменились — сборка остановлена, чтобы правки не проскочили незаметно:');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nЕсли правка намеренная — обновите пломбу: npm run content:manifest\n');
  process.exit(1);
}

console.log(`content/: ${hashes.size} файлов совпадают с пломбой .sha256`);
