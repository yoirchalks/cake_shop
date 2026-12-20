import fs from 'node:fs';
import path from 'node:path';

const directory = path.resolve('public/assets/i18n');

function flatten(value, prefix = '', result = new Map()) {
  for (const [key, child] of Object.entries(value)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) flatten(child, name, result);
    else result.set(name, child);
  }
  return result;
}

function load(file) {
  return flatten(JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')));
}

const hebrew = load('he.json');
const english = load('en.json');

const missing = [...hebrew.keys()].filter(
  (key) => typeof english.get(key) !== 'string' || english.get(key).trim() === '',
);

if (missing.length) {
  console.error('he.json keys without an English entry in en.json:');
  for (const key of missing) console.error(`  ${key}`);
  process.exitCode = 1;
}
