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
// 시험은 cask의 지금 판에 기대지 않는다: 자동 갱신으로 판이 오르면 고정한 판은 "같은 판"이 되어 시험이 깨진다(2026-12-08~23에 그랬다)
const CURRENT = /^ {2}version "([^"]+)"$/m.exec(CASK)[1];
const [MA, MI, PA] = CURRENT.split('.').map(Number);
const NEXT = `${MA}.${MI}.${PA + 1}`;
const AFTER = `${MA}.${MI}.${PA + 2}`;
const BEFORE_OR_SAME = CURRENT;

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
  const out = bumpCask(CASK, NEXT, { arm64: A, x64: B });
  assert.match(out, new RegExp(`^ {2}version "${NEXT.replaceAll('.', '\\.')}"$`, 'm'));
  assert.match(out, new RegExp(`arm: {3}"${A}",\\n {9}intel: "${B}"`));
  const changed = out.split('\n').filter((line, i) => line !== CASK.split('\n')[i]);
  assert.equal(changed.length, 3);
});

test('같거나 낮은 판이면 바꾸지 않는다(내려가지 않는다)', () => {
  assert.equal(bumpCask(CASK, BEFORE_OR_SAME, { arm64: A, x64: B }), undefined);
  const at = bumpCask(CASK, NEXT, { arm64: A, x64: B });
  assert.equal(bumpCask(at, NEXT, { arm64: B, x64: A }), undefined);
  assert.equal(bumpCask(at, CURRENT, { arm64: B, x64: A }), undefined);
  assert.ok(bumpCask(at, AFTER, { arm64: B, x64: A }));
});

test('명령: 링크로 불러도 돌고, 사전 배포 판은 건너뛴다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bump-cask-'));
  try {
    mkdirSync(path.join(dir, 'sha'));
    for (const [arch, h] of [['arm64', A], ['x64', B]]) {
      const name = `jangseung-${NEXT}-darwin-${arch}.tar.gz`;
      writeFileSync(path.join(dir, 'sha', `${name}.sha256`), `${h}  ${name}\n`);
    }
    const cask = path.join(dir, 'jangseung.rb');
    copyFileSync(path.join(HERE, '..', 'Casks', 'jangseung.rb'), cask);
    const link = path.join(dir, 'bump.mjs');
    symlinkSync(path.join(HERE, 'bump-cask.mjs'), link);
    const pre = spawnSync(process.execPath, [link, `${MA}.${MI + 1}.0-rc.1`, path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(pre.status, 3, pre.stderr);
    const run = spawnSync(process.execPath, [link, NEXT, path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(readFileSync(cask, 'utf8').includes(`version "${NEXT}"`));
    const again = spawnSync(process.execPath, [link, NEXT, path.join(dir, 'sha'), cask], { encoding: 'utf8' });
    assert.equal(again.status, 3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
