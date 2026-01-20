/**
 * React Native CLI 启动包装器（解决 macOS 上直接执行 setup_env.sh 卡住的问题）
 *
 * 现象：
 * - `node node_modules/@react-native-community/cli/build/bin.js run-ios` 会卡住不动
 * - 堆栈显示卡在 CLI 的 `setup_env.sh`（CLI 会用 execFileSync 直接执行该脚本）
 *
 * 处理：
 * - 把 “直接执行 setup_env.sh（走 shebang）” 改成 “/bin/sh setup_env.sh”
 * - 其他 execFileSync 保持原样
 *
 * 这样无需修改 node_modules，也能让 `start / run-ios / run-android` 稳定工作。
 */

'use strict';

const childProcess = require('child_process');

const originalExecFileSync = childProcess.execFileSync.bind(childProcess);

childProcess.execFileSync = function patchedExecFileSync(file, args, options) {
  try {
    if (typeof file === 'string' && file.endsWith('setup_env.sh')) {
      // 关键：不要直接执行脚本，改用 /bin/sh 运行
      return originalExecFileSync('/bin/sh', [file], options);
    }
  } catch (e) {
    // 如果判断逻辑出错，不要影响后续执行
  }
  return originalExecFileSync(file, args, options);
};

// 直接调用社区 CLI（它会读取 process.argv 并解析命令）
const rnCli = require('@react-native-community/cli');
rnCli.run();


