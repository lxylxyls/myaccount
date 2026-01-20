#!/bin/sh
# 用本机代理执行 pod install（默认端口 7897）
# 用法：
#   sh scripts/pod_install_proxy.sh
#
# 可选：
# - 如果你的代理是 SOCKS5，建议用：socks5h://127.0.0.1:7897（socks5h 会走代理做 DNS）
# - 如果端口不同：PROXY_URL=http://127.0.0.1:7897 sh scripts/pod_install_proxy.sh
# - 默认不更新 specs（更快也更不容易卡住）；如需更新：POD_REPO_UPDATE=1 sh scripts/pod_install_proxy.sh
# - 如果你代理做了 SSL 解密导致 git 报 SSL 错，可临时禁用校验（不推荐，仅排查用）：
#   GIT_SSL_NO_VERIFY=1 sh scripts/pod_install_proxy.sh

set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
IOS_DIR="$ROOT_DIR/ios"

# 默认使用 HTTP 代理；如需 SOCKS5 建议用 socks5h://127.0.0.1:7897
: "${PROXY_URL:=http://127.0.0.1:7897}"
: "${POD_REPO_UPDATE:=0}"

export http_proxy="$PROXY_URL"
export https_proxy="$PROXY_URL"
export HTTP_PROXY="$PROXY_URL"
export HTTPS_PROXY="$PROXY_URL"

# 有些工具（包括 git/curl）会读取 all_proxy
export all_proxy="$PROXY_URL"
export ALL_PROXY="$PROXY_URL"

# 本机地址不走代理
export no_proxy="localhost,127.0.0.1,::1"
export NO_PROXY="$no_proxy"

# CocoaPods 统计会额外发请求，关掉更干净
export COCOAPODS_DISABLE_STATS="true"

# 关键：让 CocoaPods 内部调用的 git clone 也强制走代理
# CocoaPods 会用系统 git 拉一些依赖（例如 SocketRocket），仅设置 http_proxy 有时不生效或不稳定。
GIT_PROXY_PARAMS="http.proxy=$PROXY_URL https.proxy=$PROXY_URL"
if [ "${GIT_SSL_NO_VERIFY:-0}" = "1" ]; then
  # 仅排查用：有些代理会导致 SSL 握手异常
  GIT_PROXY_PARAMS="$GIT_PROXY_PARAMS http.sslVerify=false"
fi

# 注意：不要依赖 GIT_CONFIG_PARAMETERS（格式非常挑剔，容易触发 “bogus format”）。
# 但有些环境/工具链可能会预先设置它，导致 git clone 直接失败，所以这里强制清理。
unset GIT_CONFIG_PARAMETERS 2>/dev/null || true
export GIT_CONFIG_PARAMETERS=
export GIT_CONFIG_COUNT=2
export GIT_CONFIG_KEY_0="http.proxy"
export GIT_CONFIG_VALUE_0="$PROXY_URL"
export GIT_CONFIG_KEY_1="https.proxy"
export GIT_CONFIG_VALUE_1="$PROXY_URL"

if [ "${GIT_SSL_NO_VERIFY:-0}" = "1" ]; then
  # 仅排查用：有些代理会导致 SSL 握手异常（不推荐长期使用）
  export GIT_CONFIG_COUNT=3
  export GIT_CONFIG_KEY_2="http.sslVerify"
  export GIT_CONFIG_VALUE_2="false"
fi

# 禁止 git 弹交互式提示（例如要输入用户名/密码），避免 pod install 卡住
export GIT_TERMINAL_PROMPT=0

echo "使用代理：$PROXY_URL"
echo "进入目录：$IOS_DIR"
cd "$IOS_DIR"

# hermes-engine pod 会依赖 cmake；但如果你临时关闭 Hermes（Podfile 里 hermes_enabled=false），则不需要 cmake。
# 因此这里不强制退出，只做提醒，避免把你卡在 brew 安装 cmake 这一步。
if ! command -v cmake >/dev/null 2>&1; then
  echo ""
  echo "提示：未找到 cmake。若你启用了 Hermes，iOS Pods 可能会因缺少 cmake 而失败。"
  echo "建议：先临时关闭 Hermes（Podfile 里 hermes_enabled=false）跑通 pod install，或再安装 cmake 后重试。"
fi

if [ -f "$ROOT_DIR/Gemfile" ] && command -v bundle >/dev/null 2>&1; then
  # 优先使用 bundler（你项目里已有 Gemfile/Gemfile.lock）
  if [ "$POD_REPO_UPDATE" = "1" ]; then
    env -u GIT_CONFIG_PARAMETERS bundle exec pod install --repo-update
  else
    env -u GIT_CONFIG_PARAMETERS bundle exec pod install --no-repo-update
  fi
else
  if [ "$POD_REPO_UPDATE" = "1" ]; then
    env -u GIT_CONFIG_PARAMETERS pod install --repo-update
  else
    env -u GIT_CONFIG_PARAMETERS pod install --no-repo-update
  fi
fi


