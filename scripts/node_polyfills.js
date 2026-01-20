/**
 * Node.js 18 兼容性补丁（给 Expo / Metro 用）
 *
 * 说明：
 * - Expo / Metro 的部分依赖在新版本里会调用 Array.prototype.toReversed 等新 API
 * - Node 20+ 原生支持；Node 18 不支持，会直接报错启动不了
 * - 这里通过 NODE_OPTIONS=--require 预加载，让 CLI 启动前就打上补丁
 */

/* eslint-disable no-extend-native */

if (!Array.prototype.toReversed) {
  Array.prototype.toReversed = function toReversed() {
    return this.slice().reverse();
  };
}

if (!Array.prototype.toSorted) {
  Array.prototype.toSorted = function toSorted(compareFn) {
    return this.slice().sort(compareFn);
  };
}

if (!Array.prototype.toSpliced) {
  Array.prototype.toSpliced = function toSpliced(start, deleteCount, ...items) {
    const copy = this.slice();
    copy.splice(start, deleteCount, ...items);
    return copy;
  };
}

if (!Array.prototype.with) {
  // eslint-disable-next-line no-shadow
  Array.prototype.with = function withPolyfill(index, value) {
    const copy = this.slice();
    const idx = index < 0 ? copy.length + index : index;
    copy[idx] = value;
    return copy;
  };
}

