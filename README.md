# homebrew-jangseung

[jangseung](https://github.com/bot-loop/jangseung)의 Homebrew tap입니다.

```sh
brew install --cask bot-loop/jangseung/jangseung
jangseung
```

- macOS 13 이상, Apple Silicon(arm64)과 Intel(x64)
- Docker(Colima 또는 Docker Desktop)와 로그인한 Claude Code CLI가 필요함
- 새 판: `jangseung update`(설치한 tap의 이름으로 `brew upgrade --cask <tap>/jangseung`을 부름)
- 2026-12-23에 이 tap과 본 저장소를 `dj258255`에서 `bot-loop` 조직으로 옮겼습니다. 그 전에 `dj258255/jangseung`으로 받았으면 그대로 써도 됩니다(GitHub가 옛 주소를 넘겨 줌).

## 서명과 격리 표시

묶음은 Apple 서명·공증을 하지 않았습니다. 설치 단계(`postflight_steps`)에서 받은 파일의 격리 표시(`com.apple.quarantine`)를 지웁니다. 받은 파일은 cask에 적힌 sha256으로 확인합니다.

## 자동 갱신

`.github/workflows/bump.yml`이 한 시간마다 본 저장소의 최신 안정 릴리스를 읽어 cask의 `version`·`sha256`을 고칩니다. 사전 배포 판과 묶음이 없는 릴리스는 건너뜁니다. 판을 내리지 않습니다.
