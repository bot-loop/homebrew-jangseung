// 실행: node --test scripts/
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bumpCask, compareVersions, parseVersion, readSha } from './bump-cask.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CASK = readFileSync(path.join(HERE, '..', 'Casks', 'jangseung.rb'), 'utf8');
const A = 'a'.repeat(64);
const B = 'b'.repeat(64);

test('버전은 엄격한 X.Y.Z만 받는다', () => {
  assert.deepEqual(parseVersion('0.5.0'), [0, 5, 0]);
  for (const bad of ['v0.5.0', '0.5', '0.5.0-rc.1', '01.2.3', '0.5.0+x', '0.5.0\n', '../0.5.0']) assert.equal(parseVersion(bad), undefined, bad);
  assert.equal(compareVersions([0, 10, 0], [0, 9, 9]), 1);
});

test('.sha256은 한 줄·64자리·같은 파일 이름만 받는다', () => {
  const name = 'jangseung-0.5.0-darwin-arm64.tar.gz';
  assert.equal(readSha(`${A}  ${name}\n`, name), A);
  assert.throws(() => readSha(`${A}  other.tar.gz\n`, name), /이름이 다릅니다/);
  assert.throws(() => readSha(`${A.slice(1)}  ${name}\n`, name), /모양/);
  assert.throws(() => readSha(`${A}  ${name}\n${B}  ${name}\n`, name), /하나가 아닙니다/);
  assert.throws(() => readSha(`${A.toUpperCase()}  ${name}\n`, name), /모양/);
});

test('새 판이면 version과 두 sha256만 바꾼다', () => {
  const out = bumpCask(CASK, '0.5.0', { arm64: A, x64: B });
  assert.match(out, /^ {2}version "0\.5\.0"$/m);
  assert.match(out, new RegExp(`arm: {3}"${A}",\\n {9}intel: "${B}"`));
  const changed = out.split('\n').filter((line, i) => line !== CASK.split('\n')[i]);
  assert.equal(changed.length, 3);
});

test('같거나 낮은 판이면 바꾸지 않는다(내려가지 않는다)', () => {
  const at = bumpCask(CASK, '0.5.0', { arm64: A, x64: B });
  assert.equal(bumpCask(at, '0.5.0', { arm64: B, x64: A }), undefined);
  assert.equal(bumpCask(at, '0.4.9', { arm64: B, x64: A }), undefined);
  assert.ok(bumpCask(at, '0.5.1', { arm64: B, x64: A }));
});

test('명령: 링크로 불러도 돌고, 사전 배포 판은 건너뛴다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bump-cask-'));
  try {
    mkdirSync(path.join(dir, 'sha'));
    for (const [arch, h] of [['arm64', A], ['x64', B]]) {
      const name = `jangseung-0.5.0-darwin-${arch}.tar.gz`;
      writeFileSync(path.join(dir, 'sha', `${name}.sha256`), `${h}  ${name}\n`);
    }
    const cask = path.join(dir, 'jangseung.rb');
    copyFileSync(path.join(HERE, '..', 'Casks', 'jangseung.rb'), cask);
    const link = path.join(dir, 'bump.mjs');
    symlinkSync(path.join(HERE, 'bump-cask.mjs'), link);
    const pre = spawnSync(process.execPath, [link, '0.6.0-rc.1', path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(pre.status, 3, pre.stderr);
    const run = spawnSync(process.execPath, [link, '0.5.0', path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.match(readFileSync(cask, 'utf8'), /version "0\.5\.0"/);
    const again = spawnSync(process.execPath, [link, '0.5.0', path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(again.status, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
