const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Polyfill for Array.prototype.toReversed (Node.js < 20)
if (!Array.prototype.toReversed) {
  Array.prototype.toReversed = function() {
    return this.slice().reverse();
  };
}

const config = getDefaultConfig(__dirname);
config.resolver.sourceExts.push('cjs');

/**
 * 修复 pnpm / npm 混用导致的 Metro 解析问题：
 * Metro 有时会把依赖解析到 node_modules/.pnpm/... 的真实路径，
 * 进而在该路径下找不到某些依赖（例如 @react-native/virtualized-lists）。
 *
 * 这里显式告诉 Metro：优先从项目根目录的 node_modules 以及
 * react-native 自己的 node_modules 里找依赖。
 */
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, 'node_modules', 'react-native', 'node_modules'),
];

module.exports = config;
