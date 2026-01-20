/**
 * 基础首页（示例）
 * - 这里放页面级 UI
 * - 后续可以把每个区块拆到 src/components 里
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';

import analytics from '@react-native-firebase/analytics';
import remoteConfig from '@react-native-firebase/remote-config';
import { updateAccountWidgetSummary } from '../native/WidgetBridge';
import { addLedgerEntry, computeLedgerSummary, loadLedgerEntries, type LedgerEntry, type LedgerEntryType } from '../data/ledger';

type PushModel = {
  title: string;
  content: string;
  variant: string;
};

export default function HomeScreen() {
  const isDarkMode = useColorScheme() === 'dark';
  const colors = useMemo(
    () => ({
      background: isDarkMode ? '#0B0F17' : '#F6F7FB',
      card: isDarkMode ? '#111827' : '#FFFFFF',
      cardMuted: isDarkMode ? '#0F172A' : '#F9FAFB',
      text: isDarkMode ? '#F3F4F6' : '#111827',
      subText: isDarkMode ? '#A7B0BE' : '#6B7280',
      border: isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(17,24,39,0.08)',
      primary: '#2563EB',
      primaryText: '#FFFFFF',
    }),
    [isDarkMode],
  );

  // 避免 JSX 内联样式（eslint 规则），这里集中生成依赖主题色的动态样式
  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        mt12: { marginTop: 12 },
        mt10: { marginTop: 10 },
        mt8: { marginTop: 8 },
        ledgerTypeRow: { flexDirection: 'row', gap: 10 },
        pillSelected: { backgroundColor: colors.cardMuted },
        pillUnselected: { backgroundColor: 'transparent' },
        primaryBg: { backgroundColor: colors.primary },
        pillBorder: { borderColor: colors.border },
        inputTheme: { color: colors.text, borderColor: colors.border, backgroundColor: colors.cardMuted },
      }),
    [colors],
  );

  const [pushModel, setPushModel] = useState<PushModel | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [ledgerType, setLedgerType] = useState<LedgerEntryType>('expense');
  const [ledgerAmount, setLedgerAmount] = useState('');
  const [ledgerCategory, setLedgerCategory] = useState('');
  const [ledgerNote, setLedgerNote] = useState('');

  // 启动时加载账目，并尝试刷新小组件
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const entries = await loadLedgerEntries();
        if (cancelled) return;
        setLedgerEntries(entries);
        const summary = computeLedgerSummary(entries);
        await updateAccountWidgetSummary({ ...summary, currencySymbol: '¥' });
      } catch (e) {
        if (__DEV__) console.warn('[Ledger] 加载失败', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function loadRemoteConfigAndReport() {
      // 远程配置默认值：避免首次拉取失败导致业务拿不到值
      const defaultPushModel = JSON.stringify({ title: 'B-title', content: 'B-content', variant: 'B' });

      try {
        await remoteConfig().setDefaults({
          push_model: defaultPushModel,
        });

        // 开发阶段建议调小；正式环境请按需调整（例如 3600 秒）
        await remoteConfig().setConfigSettings({
          minimumFetchIntervalMillis: __DEV__ ? 0 : 60 * 60 * 1000,
        });

        await remoteConfig().fetchAndActivate();

        const pushModelRaw = remoteConfig().getString('push_model') || defaultPushModel;
        console.log('pushModelRaw', pushModelRaw);
        // 解析 JSON（Remote Config 里存的是字符串）
        let parsed: PushModel | null = null;
        try {
          const obj = JSON.parse(pushModelRaw) as Partial<PushModel>;
          if (typeof obj?.title === 'string' && typeof obj?.content === 'string') {
            // variant 允许缺省，避免因为配置缺字段导致不上报
            parsed = { title: obj.title, content: obj.content, variant: typeof obj?.variant === 'string' ? obj.variant : '' };
          }
        } catch {
          // 忽略解析错误，继续走上报（仍会上报原始字符串，便于排查）
        }

        if (!isCancelled) {
          setPushModel(parsed);
        }

        // 数据上报：参数名按你的要求固定为 push_model，值为 JSON 字符串
        await analytics().logEvent('remote_config_report', {
          push_model: pushModelRaw,
        });

        // 新增：page_view 事件上报，page_name 取自 push_model 的 title
        if (parsed?.title) {
          const params: { page_name: string; variant?: string } = { page_name: parsed.title };
          if (parsed.variant) params.variant = parsed.variant;
          await analytics().logEvent('page_view', params);
          await analytics().logEvent('page_click', params);
          // const res = await analytics().logEvent('submit_from', params);
          console.log('[Analytics] page_view logged, page_name:', parsed.title);
        }
      } catch (e) {
        // 避免首页因为配置/网络问题崩溃
        if (__DEV__) {
          console.warn('[RemoteConfig] 读取/上报失败', e);
        }
      }
    }

    loadRemoteConfigAndReport();

    return () => {
      isCancelled = true;
    };
  }, []);

  // 常用功能入口：后续可以替换为真实的导航跳转
  const quickActions = useMemo(
    () => [
      { title: '账单', subtitle: '查看明细', key: 'bill' },
      { title: '转账', subtitle: '快速转出', key: 'transfer' },
      { title: '卡包', subtitle: '我的卡片', key: 'cards' },
      { title: '设置', subtitle: '偏好配置', key: 'settings' },
    ],
    [],
  );

  // 最近动态：后续接入接口/本地存储数据
  const recent = useMemo(
    () => [
      { title: '本月预算', value: '¥ 3,200', hint: '剩余 12 天', key: 'budget' },
      { title: '待办事项', value: '2 项', hint: '点击查看', key: 'todo' },
      { title: '消息中心', value: '5 条', hint: '未读提醒', key: 'message' },
    ],
    [],
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.background }}
      >
        <View style={styles.header}>
          <Text style={[styles.h1, { color: colors.text }]}>你好，Jojo</Text>
          <Text style={[styles.subtitle, { color: colors.subText }]}>
            欢迎回来，今天也要高效完成目标
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Remote Config</Text>
          <Text style={[styles.subtitle, styles.rcSubtitle, { color: colors.subText }]}>
            push_model（仅用于调试展示）
          </Text>
          <Text style={[styles.listTitle, styles.rcTitle, { color: colors.text }]}>
            {pushModel?.title ?? '（未解析/暂无）'}
          </Text>
          <Text style={[styles.listHint, styles.rcContent, { color: colors.subText }]}>
            {pushModel?.content ?? '（未解析/暂无）'}
          </Text>
        </View>

        <View style={[styles.searchCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.searchLabel, { color: colors.subText }]}>搜索</Text>
          <TextInput
            placeholder="搜索账单 / 交易 / 设置"
            placeholderTextColor={colors.subText}
            style={[
              styles.searchInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.cardMuted,
              },
            ]}
            returnKeyType="search"
            onSubmitEditing={() => Alert.alert('提示', '这里可以接入真实搜索逻辑')}
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>常用功能</Text>
            <TouchableOpacity
              onPress={() => Alert.alert('提示', '这里可以跳转到全部功能页')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.link, { color: colors.primary }]}>查看全部</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionsGrid}>
            {quickActions.map(a => (
              <TouchableOpacity
                key={a.key}
                style={[styles.actionItem, { borderColor: colors.border }]}
                onPress={() => Alert.alert(a.title, '这里可以接入页面跳转')}
                activeOpacity={0.85}
              >
                <Text style={[styles.actionTitle, { color: colors.text }]}>{a.title}</Text>
                <Text style={[styles.actionSubtitle, { color: colors.subText }]}>{a.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>最近动态</Text>
          <View style={styles.list}>
            {recent.map(item => (
              <TouchableOpacity
                key={item.key}
                style={[styles.listItem, { borderColor: colors.border }]}
                onPress={() => Alert.alert(item.title, '这里可以进入详情页')}
                activeOpacity={0.85}
              >
                <View style={styles.flex1}>
                  <Text style={[styles.listTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.listHint, { color: colors.subText }]}>{item.hint}</Text>
                </View>
                <Text style={[styles.listValue, { color: colors.text }]}>{item.value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>我的账目</Text>
            <Text style={[styles.subtitle, { color: colors.subText }]}>本地存储 · 小组件需共享存储或网络同步</Text>
          </View>

          <View style={dynamicStyles.mt12}>
            <Text style={[styles.searchLabel, { color: colors.subText }]}>类型</Text>
            <View style={dynamicStyles.ledgerTypeRow}>
              <TouchableOpacity
                style={[
                  styles.pillButton,
                  dynamicStyles.pillBorder,
                  ledgerType === 'expense' ? dynamicStyles.pillSelected : dynamicStyles.pillUnselected,
                ]}
                onPress={() => setLedgerType('expense')}
              >
                <Text style={[styles.pillText, { color: colors.text }]}>支出</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.pillButton,
                  dynamicStyles.pillBorder,
                  ledgerType === 'income' ? dynamicStyles.pillSelected : dynamicStyles.pillUnselected,
                ]}
                onPress={() => setLedgerType('income')}
              >
                <Text style={[styles.pillText, { color: colors.text }]}>收入</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.searchLabel, { color: colors.subText }, dynamicStyles.mt10]}>金额（元）</Text>
            <TextInput
              value={ledgerAmount}
              onChangeText={setLedgerAmount}
              placeholder="例如：58.20"
              placeholderTextColor={colors.subText}
              keyboardType="decimal-pad"
              style={[styles.searchInput, dynamicStyles.inputTheme]}
            />

            <Text style={[styles.searchLabel, { color: colors.subText }, dynamicStyles.mt10]}>分类（可选）</Text>
            <TextInput
              value={ledgerCategory}
              onChangeText={setLedgerCategory}
              placeholder="例如：餐饮 / 交通"
              placeholderTextColor={colors.subText}
              style={[styles.searchInput, dynamicStyles.inputTheme]}
            />

            <Text style={[styles.searchLabel, { color: colors.subText }, dynamicStyles.mt10]}>备注（可选）</Text>
            <TextInput
              value={ledgerNote}
              onChangeText={setLedgerNote}
              placeholder="例如：午餐"
              placeholderTextColor={colors.subText}
              style={[styles.searchInput, dynamicStyles.inputTheme]}
            />

            <TouchableOpacity
              style={[styles.primaryButton, dynamicStyles.primaryBg, dynamicStyles.mt12]}
              onPress={async () => {
                const amount = Number(ledgerAmount);
                if (!Number.isFinite(amount) || amount <= 0) {
                  Alert.alert('提示', '请输入正确的金额（大于 0）');
                  return;
                }

                try {
                  const { entries } = await addLedgerEntry({
                    type: ledgerType,
                    amount,
                    category: ledgerCategory.trim() || undefined,
                    note: ledgerNote.trim() || undefined,
                  });

                  setLedgerEntries(entries);
                  setLedgerAmount('');
                  setLedgerCategory('');
                  setLedgerNote('');

                  // 新增账目后：重新计算汇总并更新小组件
                  const summary = computeLedgerSummary(entries);
                  await updateAccountWidgetSummary({ ...summary, currencySymbol: '¥' });
                } catch (e) {
                  if (__DEV__) console.warn('[Ledger] 新增失败', e);
                  Alert.alert('提示', '新增账目失败');
                }
              }}
              activeOpacity={0.9}
            >
              <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>记一笔并同步小组件</Text>
            </TouchableOpacity>
          </View>

          <View style={dynamicStyles.mt12}>
            <Text style={[styles.searchLabel, { color: colors.subText }]}>最近 5 条</Text>
            {ledgerEntries.slice(0, 5).map(e => (
              <View key={e.id} style={[styles.listItem, { borderColor: colors.border }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.listTitle, { color: colors.text }]}>
                    {e.type === 'expense' ? '支出' : '收入'}
                    {e.category ? ` · ${e.category}` : ''}
                  </Text>
                  <Text style={[styles.listHint, { color: colors.subText }]}>
                    {new Date(e.createdAt).toLocaleString()}
                    {e.note ? ` · ${e.note}` : ''}
                  </Text>
                </View>
                <Text style={[styles.listValue, { color: colors.text }]}>
                  {e.type === 'expense' ? '-' : '+'}¥ {e.amount.toFixed(2)}
                </Text>
              </View>
            ))}
            {ledgerEntries.length === 0 ? (
              <Text style={[styles.listHint, { color: colors.subText }, dynamicStyles.mt8]}>暂无账目，先记一笔试试。</Text>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: colors.primary }]}
          onPress={async () => {
            try {
              const summary = computeLedgerSummary(ledgerEntries);
              await updateAccountWidgetSummary({ ...summary, currencySymbol: '¥' });
              Alert.alert('提示', '已触发小组件刷新（去掉 App Groups 后无法共享本地数据）');
            } catch (e) {
              if (__DEV__) console.warn('[Widget] 更新失败', e);
              Alert.alert('提示', '更新小组件失败（请确认已安装小组件扩展）');
            }
          }}
          activeOpacity={0.9}
        >
          <Text style={[styles.primaryButtonText, { color: colors.primaryText }]}>新增</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  header: {
    paddingVertical: 10,
    gap: 6,
  },
  h1: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  rcSubtitle: {
    marginTop: 6,
  },
  rcTitle: {
    marginTop: 8,
  },
  rcContent: {
    marginTop: 4,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
  },
  searchCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 14,
    marginTop: 8,
  },
  searchLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  searchInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  actionsGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionItem: {
    width: '48.5%',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 12,
    minHeight: 76,
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  list: {
    marginTop: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  listHint: {
    fontSize: 12,
    marginTop: 4,
  },
  listValue: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 12,
  },
  primaryButton: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  pillButton: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
  },
});


