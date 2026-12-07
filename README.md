# homebrew-jangseung

[jangseung](https://github.com/dj258255/b-studio)의 Homebrew tap입니다.

```sh
brew install --cask dj258255/jangseung/jangseung
jangseung
```

- macOS 13 이상, Apple Silicon(arm64)과 Intel(x64)
- Docker(Colima 또는 Docker Desktop)와 로그인한 Claude Code CLI가 필요함
- 새 판: `jangseung update`(안에서 `brew upgrade --cask jangseung`을 부름)

## 서명과 격리 표시

묶음은 Apple 서명·공증을 하지 않았습니다. 설치 단계(`postflight_steps`)에서 받은 파일의 격리 표시(`com.apple.quarantine`)를 지웁니다. 받은 파일은 cask에 적힌 sha256으로 확인합니다.

## 자동 갱신

`.github/workflows/bump.yml`이 한 시간마다 본 저장소의 최신 안정 릴리스를 읽어 cask의 `version`·`sha256`을 고칩니다. 사전 배포 판과 묶음이 없는 릴리스는 건너뜁니다. 판을 내리지 않습니다.
