#!/usr/bin/env sh
# 给 electron-builder 的 linux-unpacked 补上启动脚本，并打成 tar.gz
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

out="$root/dist/linux-unpacked"
if [ ! -d "$out" ]; then
  echo "找不到 $out，请先运行：npx electron-builder --linux dir --x64" >&2
  exit 1
fi

cp "$root/build/linux/启动.sh" "$out/启动.sh"
cp "$root/build/linux/安装桌面图标.sh" "$out/安装桌面图标.sh"
cp "$root/build/linux/使用说明-Linux.txt" "$out/使用说明-Linux.txt"
cp "$root/assets/icon.png" "$out/icon.png"
chmod +x "$out/启动.sh" "$out/安装桌面图标.sh"

if [ -f "$out/offwork-countdown" ]; then
  chmod +x "$out/offwork-countdown"
fi

tar -czf "$root/dist/offwork-countdown-linux-x64.tar.gz" -C "$root/dist" linux-unpacked
echo "打包完成：$root/dist/offwork-countdown-linux-x64.tar.gz"
