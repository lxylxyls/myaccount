/**
 * 给 Node 注入的补丁：修复 macOS 上执行 RN CLI 时卡在 setup_env.sh 的问题
 *
 * 背景：
 * - CocoaPods 的 `use_native_modules!` 会调用：
 *   node -e "process.argv=['','', 'config']; require('@react-native-community/cli').run()"
 * - CLI 内部会 execFileSync(absolutePathToSetupEnvSh)
 * - 在部分 macOS 环境下，“直接执行 setup_env.sh” 会无输出卡住，导致 `pod install` 一直不动
 *
 * 用法：
 * - 通过环境变量 NODE_OPTIONS 注入：
 *   NODE_OPTIONS="--require /绝对路径/scripts/node_patch_cli_setup_env.js"
 * - 本项目已在 `ios/Podfile` 里设置了 NODE_OPTIONS（无需手动设置）
 */

'use strict';

const childProcess = require('child_process');

const originalExecFileSync = childProcess.execFileSync.bind(childProcess);

childProcess.execFileSync = function patchedExecFileSync(file, args, options) {
  // 只针对 RN CLI 的 setup_env.sh
  if (typeof file === 'string' && file.endsWith('setup_env.sh')) {
    // 关键：不要“直接执行脚本”，改成用 /bin/sh 运行
    // 这样可以绕过某些系统/安全机制导致的卡死
    return originalExecFileSync('/bin/sh', [file], options);
  }
  return originalExecFileSync(file, args, options);
};


