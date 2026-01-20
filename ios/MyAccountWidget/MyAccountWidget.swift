import WidgetKit
import SwiftUI

/**
 * 记账小组件（iOS）
 * - 展示：今日支出 / 本月支出
 * - 点击：打开 App（可用于“快速记一笔”）
 */

private enum Keys {
  static let todayExpense = "account_widget_today_expense"
  static let monthExpense = "account_widget_month_expense"
  static let currencySymbol = "account_widget_currency_symbol"
  static let updatedAtUnixSeconds = "account_widget_updated_at_unix_seconds"
}

struct AccountWidgetEntry: TimelineEntry {
  let date: Date
  let todayExpense: Double
  let monthExpense: Double
  let currencySymbol: String
  let updatedAt: Date?
}

struct AccountWidgetProvider: TimelineProvider {
  func placeholder(in context: Context) -> AccountWidgetEntry {
    AccountWidgetEntry(
      date: Date(),
      todayExpense: 0,
      monthExpense: 0,
      currencySymbol: "¥",
      updatedAt: nil
    )
  }

  func getSnapshot(in context: Context, completion: @escaping (AccountWidgetEntry) -> Void) {
    completion(readEntry())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<AccountWidgetEntry>) -> Void) {
    let entry = readEntry()

    // 让系统自行调度刷新；同时给一个保底刷新（30 分钟）
    let next = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date().addingTimeInterval(1800)
    completion(Timeline(entries: [entry], policy: .after(next)))
  }

  private func readEntry() -> AccountWidgetEntry {
    // 说明：去掉 App Groups 后，小组件只能读取自己沙盒内的 UserDefaults
    // 若需要与 App 本地数据互通，需要恢复 App Groups 或改为走网络同步
    let defaults = UserDefaults.standard
    let today = defaults.double(forKey: Keys.todayExpense)
    let month = defaults.double(forKey: Keys.monthExpense)
    let symbol = defaults.string(forKey: Keys.currencySymbol) ?? "¥"
    let updatedAtSeconds = defaults.double(forKey: Keys.updatedAtUnixSeconds)
    let updatedAt = updatedAtSeconds > 0 ? Date(timeIntervalSince1970: updatedAtSeconds) : nil

    return AccountWidgetEntry(
      date: Date(),
      todayExpense: today,
      monthExpense: month,
      currencySymbol: symbol,
      updatedAt: updatedAt
    )
  }
}

struct AccountWidgetView: View {
  let entry: AccountWidgetEntry

  private var openAppURL: URL? {
    // 使用 Expo 的 scheme（来自主 App 的 Info.plist）
    URL(string: "exp+myaccount://widget/add")
  }

  private func money(_ value: Double, symbol: String) -> String {
    // 这里做最简单的格式化；后续如需千分位可再增强
    let formatted = String(format: "%.2f", value)
    return "\(symbol) \(formatted)"
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .center, spacing: 8) {
        Text("记账")
          .font(.headline)
        Spacer()
        Text("记一笔")
          .font(.caption)
          .foregroundStyle(.secondary)
      }

      VStack(alignment: .leading, spacing: 6) {
        HStack {
          Text("今日支出")
            .font(.caption)
            .foregroundStyle(.secondary)
          Spacer()
          Text(money(entry.todayExpense, symbol: entry.currencySymbol))
            .font(.headline)
        }

        HStack {
          Text("本月支出")
            .font(.caption)
            .foregroundStyle(.secondary)
          Spacer()
          Text(money(entry.monthExpense, symbol: entry.currencySymbol))
            .font(.subheadline)
            .fontWeight(.semibold)
        }
      }

      Spacer(minLength: 0)

      if let updatedAt = entry.updatedAt {
        Text("更新于 \(updatedAt.formatted(date: .abbreviated, time: .shortened))")
          .font(.caption2)
          .foregroundStyle(.secondary)
      } else {
        Text("如需与 App 本地账目同步，请启用共享存储或改为网络同步")
          .font(.caption2)
          .foregroundStyle(.secondary)
      }
    }
    .padding()
    .widgetURL(openAppURL)
  }
}

@main
struct MyAccountWidget: Widget {
  let kind: String = "MyAccountWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: AccountWidgetProvider()) { entry in
      AccountWidgetView(entry: entry)
    }
    .configurationDisplayName("记账汇总")
    .description("快速查看今日/本月支出，并一键打开 App 记一笔。")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

