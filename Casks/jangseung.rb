cask "jangseung" do
  arch arm: "arm64", intel: "x64"

  version "0.5.0"
  sha256 arm:   "8380b00a1b0ca2c2c837409088e9bc2ff02cd96d8f1f76d35a71af6be68803d4",
         intel: "7e4f2949ccc8629b2b54a50fc4c048b472d59ad891debe19b1348376a21edd85"

  url "https://github.com/bot-loop/jangseung/releases/download/v#{version}/jangseung-#{version}-darwin-#{arch}.tar.gz"
  name "jangseung"
  desc "AI 코딩 에이전트의 완료 선언을 믿지 않고 확인하는 터미널 작업대"
  homepage "https://github.com/bot-loop/jangseung"

  livecheck do
    url :url
    strategy :github_latest
  end

  depends_on macos: :ventura

  binary "jangseung/bin/jangseung"

  # 서명·공증하지 않은 묶음이라 받은 파일의 격리 표시를 지운다. 무결성은 위 sha256이 확인한다
  postflight_steps do
    run "/usr/bin/xattr",
        args:           ["-drs", "com.apple.quarantine", "{{staged_path}}/jangseung"],
        writable_paths: ["jangseung"]
  end

  caveats <<~EOS
    터미널에서 jangseung 을 치면 스튜디오를 띄우고 desk를 엽니다.
    Docker(Colima 또는 Docker Desktop)와 로그인한 Claude Code CLI가 필요합니다.
    새 판은 jangseung update 로 받습니다.
  EOS
end
