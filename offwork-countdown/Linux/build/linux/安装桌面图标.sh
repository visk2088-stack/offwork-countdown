#!/bin/sh
set -e
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
DESKTOP_DIR="$HOME/.local/share/applications"
mkdir -p "$DESKTOP_DIR"

cat > "$DESKTOP_DIR/offwork-countdown.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=下班倒计时
Comment=可爱风下班倒计时桌面小组件
Exec="$APP_DIR/启动.sh"
Path=$APP_DIR
Icon=$APP_DIR/icon.png
Terminal=false
Categories=Utility;
EOF

chmod +x "$DESKTOP_DIR/offwork-countdown.desktop"
echo "已安装到应用菜单：下班倒计时"
echo "如果菜单里没有，可以注销再登录，或直接运行 ./启动.sh"
