#!/usr/bin/env node
// cask의 version·sha256을 릴리스의 .sha256 파일로 고친다.
// 쓰는 법: node scripts/bump-cask.mjs <버전> <.sha256 파일이 든 폴더> [cask 경로]
// - 버전은 엄격한 X.Y.Z(사전 배포 판은 받지 않는다: cask는 안정 판만 따라간다)
// - .sha256 파일은 `<64자리 16진수>  jangseung-<버전>-darwin-<arm64|x64>.tar.gz` 한 줄이어야 한다
// - 지금 cask보다 낮거나 같은 판이면 아무것도 바꾸지 않는다(내려가지 않는다)
// 종료 코드: 0 고침, 3 바꿀 것 없음, 1 오류
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function parseVersion(text) {
  const m = VERSION.exec(text);
  return m ? m.slice(1, 4).map(Number) : undefined;
}

export function compareVersions(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

export function readSha(text, expectedName) {
  const lines = text.split('\n').filter((line) => line !== '');
  if (lines.length !== 1) throw new Error(`${expectedName}.sha256: 줄이 하나가 아닙니다`);
  const m = /^([0-9a-f]{64}) {2}(\S+)$/.exec(lines[0]);
  if (!m) throw new Error(`${expectedName}.sha256: 모양이 맞지 않습니다`);
  if (m[2] !== expectedName) throw new Error(`${expectedName}.sha256: 파일 이름이 다릅니다(${m[2]})`);
  return m[1];
}

/** cask 글을 고쳐 돌려준다. 바꿀 것이 없으면 undefined */
export function bumpCask(cask, version, sha) {
  const next = parseVersion(version);
  if (!next) throw new Error(`버전 모양이 맞지 않습니다: ${version}`);
  const current = /^ {2}version "([^"]+)"$/m.exec(cask);
  if (!current) throw new Error('cask에서 version 줄을 찾지 못했습니다');
  const now = parseVersion(current[1]);
  if (now && compareVersions(next, now) <= 0) return undefined;
  const shaBlock = /^ {2}sha256 arm: {3}"[0-9a-f]{64}",\n {9}intel: "[0-9a-f]{64}"$/m;
  if (!shaBlock.test(cask)) throw new Error('cask에서 sha256 arm·intel 줄을 찾지 못했습니다');
  return cask
    .replace(/^ {2}version "[^"]+"$/m, `  version "${version}"`)
    .replace(shaBlock, `  sha256 arm:   "${sha.arm64}",\n         intel: "${sha.x64}"`);
}

function main(argv) {
  const [version, dir, caskPath = 'Casks/jangseung.rb'] = argv;
  if (!version || !dir) {
    console.error('쓰는 법: node scripts/bump-cask.mjs <버전> <.sha256 폴더> [cask 경로]');
    return 1;
  }
  if (!parseVersion(version)) {
    console.error(`안정 판 X.Y.Z가 아니라 건너뜁니다: ${version}`);
    return 3;
  }
  const sha = {};
  for (const arch of ['arm64', 'x64']) {
    const name = `jangseung-${version}-darwin-${arch}.tar.gz`;
    sha[arch] = readSha(readFileSync(path.join(dir, `${name}.sha256`), 'utf8'), name);
  }
  const cask = readFileSync(caskPath, 'utf8');
  const next = bumpCask(cask, version, sha);
  if (next === undefined) {
    console.log(`cask가 이미 ${version} 이상입니다`);
    return 3;
  }
  writeFileSync(caskPath, next);
  console.log(`cask를 ${version}으로 고쳤습니다`);
  return 0;
}

// 링크로 불려도 직접 실행으로 본다(둘 다 풀어 비교)
const direct = (() => {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (direct) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
