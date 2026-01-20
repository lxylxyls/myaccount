import Foundation
import WidgetKit
import React

/**
 * iOS 小组件数据桥接（记账）
 * - 写入 UserDefaults（标准沙盒）
 * - 主动触发 Widget 刷新
 *
 * 注意：
 * - 去掉 App Groups 后，主 App 与小组件无法共享本地存储数据；
 *   因此这里只能写入主 App 自己的 UserDefaults，无法被小组件读取
 */
@objc(WidgetDataModule)
class WidgetDataModule: NSObject, RCTBridgeModule {
  static func moduleName() -> String! {
    return "WidgetDataModule"
  }

  static func requiresMainQueueSetup() -> Bool {
    return false
  }

  private enum Keys {
    static let todayExpense = "account_widget_today_expense"
    static let monthExpense = "account_widget_month_expense"
    static let currencySymbol = "account_widget_currency_symbol"
    static let updatedAtUnixSeconds = "account_widget_updated_at_unix_seconds"
  }

  @objc(setAccountSummary:monthExpense:currencySymbol:updatedAtUnixSeconds:resolver:rejecter:)
  func setAccountSummary(
    _ todayExpense: NSNumber,
    monthExpense: NSNumber,
    currencySymbol: NSString,
    updatedAtUnixSeconds: NSNumber,
    resolver resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    let defaults = UserDefaults.standard

    defaults.set(todayExpense.doubleValue, forKey: Keys.todayExpense)
    defaults.set(monthExpense.doubleValue, forKey: Keys.monthExpense)
    defaults.set(currencySymbol as String, forKey: Keys.currencySymbol)
    defaults.set(updatedAtUnixSeconds.doubleValue, forKey: Keys.updatedAtUnixSeconds)

    // 主动刷新 Widget 时间线（是否能读到新数据取决于是否有共享存储）

    // 请求刷新 Widget 时间线
    if #available(iOS 14.0, *) {
      WidgetCenter.shared.reloadAllTimelines()
    }

    resolve(nil)
  }

  @objc(reloadAllTimelines:rejecter:)
  func reloadAllTimelines(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    if #available(iOS 14.0, *) {
      WidgetCenter.shared.reloadAllTimelines()
      resolve(nil)
    } else {
      reject("E_UNSUPPORTED", "系统版本过低，WidgetKit 需要 iOS 14+", nil)
    }
  }
}

