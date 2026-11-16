#!/usr/bin/env sh
# 开发模式启动（先 npm install）
set -eu
cd "$(dirname "$0")/.."
exec ./node_modules/electron/dist/electron .
