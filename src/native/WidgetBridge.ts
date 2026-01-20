import { NativeModules, Platform } from 'react-native';

/**
 * iOS 小组件桥接（记账）
 * - App 侧写入汇总数据到 App Group 的 UserDefaults
 * - 触发 WidgetKit 刷新，让小组件展示最新数据
 *
 * 注意：
 * - 仅 iOS 生效；Android 会静默忽略
 * - 这里先做“汇总数据”的最小闭环，后续你接入真实账单数据时，
 *   只需要把真实的今日/本月金额传进来即可
 */

type WidgetSummaryInput = {
  /** 今日支出（单位：元） */
  todayExpense: number;
  /** 本月支出（单位：元） */
  monthExpense: number;
  /** 货币符号，例如 "¥" */
  currencySymbol?: string;
};

type WidgetBridgeNative = {
  setAccountSummary: (
    todayExpense: number,
    monthExpense: number,
    currencySymbol: string,
    updatedAtUnixSeconds: number,
  ) => Promise<void>;
  reloadAllTimelines: () => Promise<void>;
};

const Native: WidgetBridgeNative | undefined = NativeModules.WidgetDataModule;

export async function updateAccountWidgetSummary(input: WidgetSummaryInput) {
  if (Platform.OS !== 'ios') return;
  if (!Native?.setAccountSummary) return;

  const currencySymbol = input.currencySymbol ?? '¥';
  const updatedAtUnixSeconds = Math.floor(Date.now() / 1000);

  await Native.setAccountSummary(input.todayExpense, input.monthExpense, currencySymbol, updatedAtUnixSeconds);

  // 某些情况下（例如系统节流），仅写入数据不一定会立刻刷新；这里主动请求刷新一次
  if (Native.reloadAllTimelines) {
    await Native.reloadAllTimelines();
  }
}

