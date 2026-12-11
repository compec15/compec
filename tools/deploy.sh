#!/usr/bin/env bash
# 컨트롤 타워 배포 — main 브랜치 push + GitHub Pages 활성화 + 접속 확인
# 사용: bash tools/deploy.sh
set -uo pipefail

OWNER="compec15"
REPO="${REPO:-compec}"
URL="https://${OWNER}.github.io/${REPO}/"
cd "$(dirname "$0")/.." || exit 1

echo "▶ 1/5 저장소 확인"
if ! gh repo view "${OWNER}/${REPO}" >/dev/null 2>&1; then
  echo "✗ 저장소 ${OWNER}/${REPO} 가 없습니다."
  echo "  https://github.com/new 에서 이름 ${REPO}, Public, README 없이 만든 뒤 다시 실행하세요."
  echo "  (다른 이름을 쓰려면 REPO=이름 bash tools/deploy.sh)"
  exit 1
fi

echo "▶ 2/5 원격 연결"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/${OWNER}/${REPO}.git"
git remote set-url origin "https://github.com/${OWNER}/${REPO}.git"

echo "▶ 3/5 push"
git add -A
git diff --cached --quiet || git -c commit.gpgsign=false commit -m "chore: 컨트롤 타워 배포 $(date '+%Y-%m-%d %H:%M')"
if ! git push -u origin main; then
  echo "✗ push 실패 — Pickle 앱의 GitHub 연결에서 ${OWNER}/${REPO} 저장소 접근이 허용됐는지 확인하세요."
  echo "  https://github.com/apps/pickle/installations/new"
  exit 1
fi

echo "▶ 4/5 GitHub Pages 활성화"
if gh api "repos/${OWNER}/${REPO}/pages" >/dev/null 2>&1; then
  echo "· 이미 활성화되어 있습니다"
else
  gh api -X POST "repos/${OWNER}/${REPO}/pages" \
    -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 \
    && echo "· 활성화 요청 완료" \
    || echo "· API로는 활성화할 수 없습니다(GitHub 앱에 pages 권한 없음). 저장소 Settings → Pages에서 한 번 켜주세요."
fi

echo "▶ 5/5 접속 확인 (최대 90초)"
for i in $(seq 1 18); do
  code=$(curl -s -o /dev/null -w "%{http_code}" -L "$URL" || true)
  if [ "$code" = "200" ]; then
    echo "✔ 배포 완료: ${URL} (HTTP 200)"
    exit 0
  fi
  sleep 5
done

echo "△ 아직 응답이 없습니다(마지막 코드: ${code:-none}). 1~2분 뒤 ${URL} 를 새로고침해 확인하세요."
gh api "repos/${OWNER}/${REPO}/pages" --jq '.html_url, .status' 2>/dev/null || true
exit 0
