// Bundles i18n/<lang>/<namespace>.json parts into public/assets/i18n/<lang>.json.
// Each part file holds one top-level namespace; its file name maps to the key
// (e.g. forgot-password.json -> FORGOT_PASSWORD).
// Flags: --check fails if a bundle is stale; --watch rebuilds on part changes.
import fs from 'node:fs';
import path from 'node:path';

const sourceDirectory = path.resolve('i18n');
const outputDirectory = path.resolve('public/assets/i18n');

function bundle(language) {
  const directory = path.join(sourceDirectory, language);
  const result = {};
  for (const file of fs.readdirSync(directory).filter((name) => name.endsWith('.json')).sort()) {
    const namespace = path.basename(file, '.json').toUpperCase().replace(/-/g, '_');
    result[namespace] = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
  }
  return `${JSON.stringify(result, null, 2)}\n`;
}

function languages() {
  return fs
    .readdirSync(sourceDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function build({ check }) {
  for (const language of languages()) {
    const outputFile = path.join(outputDirectory, `${language}.json`);
    const content = bundle(language);
    const current = fs.existsSync(outputFile) ? fs.readFileSync(outputFile, 'utf8') : '';
    if (current === content) continue;
    if (check) {
      console.error(`${path.relative('.', outputFile)} is stale; run npm run i18n:build`);
      process.exitCode = 1;
    } else {
      fs.writeFileSync(outputFile, content);
      console.log(`Bundled ${path.relative('.', outputFile)}`);
    }
  }
}

const args = new Set(process.argv.slice(2));
build({ check: args.has('--check') });

if (args.has('--watch')) {
  fs.watch(sourceDirectory, { recursive: true }, () => {
    try {
      build({ check: false });
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    }
  });
}
