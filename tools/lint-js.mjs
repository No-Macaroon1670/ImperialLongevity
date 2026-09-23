// Explicit ESM parsing via stdin: works on Node 20+, without shared temp files.
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = new URL('../js/', import.meta.url);
const files = readdirSync(dir).filter(name => name.endsWith('.js')).sort();
let bad = 0;
for (const name of files) {
  const file = new URL(name, dir);
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], {
    input: readFileSync(file), encoding: 'utf8',
  });
  if (result.error || result.status !== 0) {
    console.error(fileURLToPath(file), result.error?.message || result.stderr);
    bad++;
  }
}
console.log(`JS syntax: ${files.length} modules, ${bad} failures`);
process.exitCode = bad ? 1 : 0;
