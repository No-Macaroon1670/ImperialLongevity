import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

test('JS lint runs from outside the repository without shared temp files', () => {
  const script = fileURLToPath(new URL('../tools/lint-js.mjs',import.meta.url));
  const result = spawnSync(process.execPath,[script],{cwd:tmpdir(),encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/[1-9]\d* modules, 0 failures/);
});

test('Link lint derives its repository root and honors NODE', () => {
  const script = fileURLToPath(new URL('../tools/lint-links.py',import.meta.url));
  const result = spawnSync('python',[script],{
    cwd:tmpdir(),encoding:'utf8',env:{...process.env,NODE:process.execPath},
  });
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/边表 lint 零错/);
});
