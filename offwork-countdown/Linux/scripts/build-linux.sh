#!/usr/bin/env sh
# 在 Linux 上构建可运行的目录 + tar.gz
set -eu
cd "$(dirname "$0")/.."

if [ ! -d node_modules ]; then
  npm install
fi

npx electron-builder --linux dir --x64
sh scripts/package-linux.sh
