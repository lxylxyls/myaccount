import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * 账目数据层（本地持久化）
 * - App 内新增账目 → 写入本地存储
 * - 同时计算“今日/本月支出”汇总，给小组件展示
 */

export type LedgerEntryType = 'expense' | 'income';

export type LedgerEntry = {
  id: string;
  type: LedgerEntryType;
  /** 金额（单位：元，正数） */
  amount: number;
  /** 分类（可选） */
  category?: string;
  /** 备注（可选） */
  note?: string;
  /** 记账时间（毫秒时间戳） */
  createdAt: number;
};

export type LedgerSummary = {
  todayExpense: number;
  monthExpense: number;
};

const STORAGE_KEY = 'ledger_entries_v1';

function safeNumber(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 0;
  return n;
}

function startOfDayMs(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function startOfMonthMs(ts: number) {
  const d = new Date(ts);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export async function loadLedgerEntries(): Promise<LedgerEntry[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    // 轻量清洗，避免脏数据导致崩溃
    return arr
      .map((x: any) => ({
        id: typeof x?.id === 'string' ? x.id : '',
        type: x?.type === 'income' ? 'income' : 'expense',
        amount: safeNumber(x?.amount),
        category: typeof x?.category === 'string' ? x.category : undefined,
        note: typeof x?.note === 'string' ? x.note : undefined,
        createdAt: safeNumber(x?.createdAt) || Date.now(),
      }))
      .filter(e => e.id && e.amount > 0);
  } catch {
    return [];
  }
}

export async function saveLedgerEntries(entries: LedgerEntry[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function computeLedgerSummary(entries: LedgerEntry[], now: number = Date.now()): LedgerSummary {
  const dayStart = startOfDayMs(now);
  const monthStart = startOfMonthMs(now);

  let todayExpense = 0;
  let monthExpense = 0;

  for (const e of entries) {
    if (e.type !== 'expense') continue;
    const amt = safeNumber(e.amount);
    if (amt <= 0) continue;
    if (e.createdAt >= dayStart) todayExpense += amt;
    if (e.createdAt >= monthStart) monthExpense += amt;
  }

  // 避免出现 -0 或小数误差展示太奇怪
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return { todayExpense: round2(todayExpense), monthExpense: round2(monthExpense) };
}

export async function addLedgerEntry(input: Omit<LedgerEntry, 'id' | 'createdAt'> & { createdAt?: number }) {
  const entries = await loadLedgerEntries();
  const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const createdAt = typeof input.createdAt === 'number' ? input.createdAt : Date.now();

  const entry: LedgerEntry = {
    id,
    type: input.type,
    amount: input.amount,
    category: input.category,
    note: input.note,
    createdAt,
  };

  const next = [entry, ...entries].slice(0, 200); // 简单限量，避免无限增长
  await saveLedgerEntries(next);
  return { entry, entries: next };
}

