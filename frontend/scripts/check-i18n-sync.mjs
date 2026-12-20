import fs from 'node:fs';
import path from 'node:path';

const directory = path.resolve('public/assets/i18n');
const languages = fs.readdirSync(directory).filter((file) => file.endsWith('.json'));

function flatten(value, prefix = '', result = new Set()) {
  for (const [key, child] of Object.entries(value)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) flatten(child, name, result);
    else result.add(name);
  }
  return result;
}

const dictionaries = new Map();
for (const file of languages) {
  dictionaries.set(file, flatten(JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'))));
}

const [firstFile, firstKeys] = dictionaries.entries().next().value;
for (const [file, keys] of dictionaries) {
  const missing = [...firstKeys].filter((key) => !keys.has(key));
  const extra = [...keys].filter((key) => !firstKeys.has(key));
  if (missing.length || extra.length) {
    console.error(`${file} differs from ${firstFile}: missing=${missing.join(',')} extra=${extra.join(',')}`);
    process.exitCode = 1;
  }
}
