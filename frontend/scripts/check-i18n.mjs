import fs from 'node:fs';
import path from 'node:path';

const directory = path.resolve('public/assets/i18n');
for (const file of fs.readdirSync(directory).filter((name) => name.endsWith('.json'))) {
  JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
  console.log(`Valid JSON: ${file}`);
}
