import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Btn, Card, Chips, DateField, Field, Muted, Row, SegmentedTabs } from '../../src/components/ui';
import { useLoad } from '../../src/hooks/useLoad';
import { FinanceType, finances, milkLogs } from '../../src/db/database';
import { addMonths, isValidDate, monthStart, toISODate, weekStart } from '../../src/utils/dates';
import { colors } from '../../src/constants/theme';
import { RegularBuyers } from '../../src/components/RegularBuyers';
import { useLanguage } from '../../src/context/LanguageContext';
import { EXPENSE_CATEGORIES, canonicalExpenseCategory } from '../../src/constants/finance';

type Period = 'today' | 'week' | 'month' | 'last3' | 'all';
type FinanceTab = 'overview' | 'buyers' | 'history';
const TABS: { value: FinanceTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'buyers', label: 'Buyers' },
  { value: 'history', label: 'History' },
];
const INCOME_CATEGORIES = ['Milk Sales', 'Other'];

function rangeFor(period: Period, today: string) {
  if (period === 'today') return { from: today, to: today };
  if (period === 'week') return { from: weekStart(today), to: today };
  if (period === 'month') return { from: monthStart(today), to: today };
  if (period === 'last3') return { from: addMonths(today, -2), to: today };
  return { from: '0001-01-01', to: today };
}

export default function FinanceScreen() {
  const { t, formatETB } = useLanguage();
  const today = toISODate();
  const [period, setPeriod] = useState<Period>('month');
  const [tab, setTab] = useState<FinanceTab>('overview');
  const [historyType, setHistoryType] = useState<FinanceType>('income');
  const [addOpen, setAddOpen] = useState(false);
  const [type, setType] = useState<FinanceType>('expense');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0].value);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');

  const [data, reload] = useLoad(async () => {
    const { from, to } = rangeFor(period, today);
    const [summary, entries, incomeByCategory, expensesByCategory, liters] = await Promise.all([
      finances.getSummary(from, to),
      finances.getByDateRange(from, to),
      finances.getTotalsByCategory('income', from, to),
      finances.getTotalsByCategory('expense', from, to),
      milkLogs.getTotalForDateRange(from, to),
    ]);
    return { from, to, summary, entries, incomeByCategory, expensesByCategory, liters };
  }, `${period}:${today}`);

  const sales = data?.incomeByCategory.find((row) => row.category === 'Milk Sales')?.total ?? 0;
  const costPerLiter = data?.liters ? (data.summary.expense / data.liters) : 0;
  const salePerLiter = data?.liters ? sales / data.liters : 0;
  const profitPerLiter = salePerLiter - costPerLiter;
  const expenseOptions = EXPENSE_CATEGORIES.map((item) => ({ value: item.value, label: `${item.icon} ${t(item.labelKey)}` }));
  const categoryOptions = type === 'expense'
    ? expenseOptions
    : INCOME_CATEGORIES.map((value) => ({ value, label: value }));

  const groupedEntries = useMemo(() => {
    const groups = new Map<string, NonNullable<typeof data>['entries']>();
    data?.entries
      .filter((entry) => entry.type === historyType)
      .forEach((entry) => groups.set(entry.date, [...(groups.get(entry.date) ?? []), entry]));
    return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [data, historyType]);

  const changeType = (next: FinanceType) => {
    setType(next);
    setCategory(next === 'expense' ? EXPENSE_CATEGORIES[0].value : INCOME_CATEGORIES[0]);
  };

  const saveEntry = async () => {
    const numericAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return Alert.alert('Enter an amount greater than 0.');
    if (!isValidDate(date)) return Alert.alert('Use a valid date in YYYY-MM-DD format.');
    try {
      await finances.create({ type, category, amount: numericAmount, date, notes: notes.trim() || null });
      setAddOpen(false);
      setAmount('');
      setNotes('');
      await reload();
    } catch (error) {
      Alert.alert('Could not save entry', String(error));
    }
  };

  const deleteEntry = (id: number) => Alert.alert('Delete this entry?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { await finances.remove(id); await reload(); } },
  ]);

  return (
    <SafeAreaView style={s.screen} edges={['left', 'right', 'bottom']}>
      <SegmentedTabs options={TABS} value={tab} onChange={setTab} />
      <Chips<Period>
        options={[
          { value: 'today', label: t('today') },
          { value: 'week', label: t('thisWeek') },
          { value: 'month', label: t('thisMonth') },
          { value: 'last3', label: t('last3Months') },
          { value: 'all', label: t('allTime') },
        ]}
        value={period}
        onChange={setPeriod}
      />

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Btn title={`📊 ${t('farmReports')}`} kind="secondary" onPress={() => router.push('/farm-report')} />
        {tab === 'overview' && (
          <>
            <Card>
              <Muted>{t('netProfit')}</Muted>
              <Text style={[s.netValue, { color: data?.summary.net && data.summary.net < 0 ? colors.expense : colors.primary }]}>{formatETB(data?.summary.net ?? 0)}</Text>
              <Row style={s.incomeExpense}>
                <View style={s.flexMetric}><Muted>{t('income')}</Muted><Text style={s.smallValue}>{formatETB(data?.summary.income ?? 0)}</Text></View>
                <View style={s.flexMetric}><Muted>{t('expense')}</Muted><Text style={[s.smallValue, { color: colors.expense }]}>{formatETB(data?.summary.expense ?? 0)}</Text></View>
              </Row>
            </Card>

            <Row style={s.kpis}>
              <Card style={s.kpi}><Muted>{t('costPerLiter')}</Muted><Text style={s.kpiValue}>{formatETB(costPerLiter)}</Text></Card>
              <Card style={s.kpi}><Muted>{t('averageSellingPricePerLiter')}</Muted><Text style={s.kpiValue}>{formatETB(salePerLiter)}</Text></Card>
            </Row>
            <Card style={s.marginCard}>
              <Muted>{t('netMarginPerLiter')}</Muted>
              <Text style={[s.kpiValue, { color: profitPerLiter >= 0 ? colors.primary : colors.expense }]}>{formatETB(profitPerLiter)}</Text>
              <Muted>{data?.liters.toFixed(1) ?? '0.0'} L · {t('totalLiters')}</Muted>
            </Card>

            <Card>
              <Text style={s.cardHeading}>{t('whereMoneyGoes')}</Text>
              {data?.expensesByCategory.length ? data.expensesByCategory.map((row) => {
                const normalized = canonicalExpenseCategory(row.category);
                const meta = EXPENSE_CATEGORIES.find((item) => item.value === normalized);
                const percent = data.summary.expense > 0 ? row.total / data.summary.expense * 100 : 0;
                return (
                  <View key={row.category} style={s.breakdownRow}>
                    <Row style={s.breakdownHeading}>
                      <Text style={s.breakdownLabel}>{meta ? `${meta.icon} ${t(meta.labelKey)}` : row.category}</Text>
                      <Text style={s.breakdownAmount}>{formatETB(row.total)}</Text>
                    </Row>
                    <View style={s.barTrack}><View style={[s.barFill, { width: `${Math.max(1, percent)}%`, backgroundColor: meta?.color ?? colors.muted }]} /></View>
                    <Muted>{percent.toFixed(1)}% {t('percentOfCosts')}</Muted>
                  </View>
                );
              }) : <Muted>{t('noEntries')}</Muted>}
            </Card>
          </>
        )}

        {tab === 'buyers' && <RegularBuyers />}

        {tab === 'history' && (
          <>
            <SegmentedTabs
              options={[{ value: 'income', label: t('income') }, { value: 'expense', label: t('expense') }]}
              value={historyType}
              onChange={setHistoryType}
            />
            <Card>
              <Row style={s.incomeExpense}>
                <View style={s.flexMetric}><Muted>{t('income')}</Muted><Text style={[s.smallValue, { color: colors.primary }]}>{formatETB(data?.summary.income ?? 0)}</Text></View>
                <View style={s.flexMetric}><Muted>{t('expense')}</Muted><Text style={[s.smallValue, { color: colors.expense }]}>{formatETB(data?.summary.expense ?? 0)}</Text></View>
              </Row>
            </Card>
            {groupedEntries.length ? groupedEntries.map(([groupDate, entries]) => (
              <View key={groupDate}>
                <Text style={s.dateHeading}>{groupDate}</Text>
                {entries.map((entry) => (
                  <Card key={entry.id} onLongPress={() => deleteEntry(entry.id)}>
                    <Row style={s.historyRow}>
                      <View style={s.entryIcon}><Text>{historyType === 'income' ? '↙' : '↗'}</Text></View>
                      <View style={s.entryDetails}>
                        <Text style={s.entryName}>{entry.type === 'expense' ? categoryLabel(entry.category, t) : entry.category}</Text>
                        {entry.notes ? <Muted>{entry.notes}</Muted> : null}
                      </View>
                      <Text style={[s.entryAmount, { color: historyType === 'income' ? colors.primary : colors.expense }]}>{historyType === 'income' ? '+' : '−'}{formatETB(entry.amount)}</Text>
                    </Row>
                  </Card>
                ))}
              </View>
            )) : <Card><Muted>{t('noEntries')}</Muted></Card>}
          </>
        )}
      </ScrollView>

      <Pressable accessibilityRole="button" accessibilityLabel="Add finance entry" onPress={() => { setDate(today); setAddOpen(true); }} style={s.fab}>
        <Text style={s.fabText}>＋</Text>
      </Pressable>

      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalPanel}>
            <Row style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('logExpense')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={() => setAddOpen(false)}><Text style={s.modalClose}>×</Text></Pressable>
            </Row>
            <Chips<FinanceType> options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} value={type} onChange={changeType} />
            <Chips options={categoryOptions} value={category} onChange={setCategory} />
            <Field label={`${t('expense')} (ETB) *`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" />
            <DateField label={t('date')} value={date} onChangeText={setDate} />
            <Field label={t('notes')} value={notes} onChangeText={setNotes} />
            <Btn title={t('save')} onPress={() => void saveEntry()} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function categoryLabel(category: string, t: (key: import('../../src/constants/i18n').BuyerTranslationKey) => string) {
  const canonical = canonicalExpenseCategory(category);
  const meta = EXPENSE_CATEGORIES.find((item) => item.value === canonical);
  return meta ? `${meta.icon} ${t(meta.labelKey)}` : category;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16 },
  content: { paddingBottom: 110 },
  netValue: { color: colors.primary, fontSize: 29, fontWeight: '900', marginTop: 4 },
  incomeExpense: { justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 12 },
  flexMetric: { flex: 1 },
  smallValue: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 3, flexShrink: 1 },
  kpis: { alignItems: 'stretch' },
  kpi: { flex: 1, minWidth: 0 },
  marginCard: { marginTop: -8 },
  kpiValue: { color: colors.text, fontWeight: '900', fontSize: 20, marginVertical: 4, flexShrink: 1 },
  cardHeading: { color: colors.text, fontSize: 18, fontWeight: '800' },
  breakdownRow: { marginTop: 14 },
  breakdownHeading: { justifyContent: 'space-between', alignItems: 'flex-start' },
  breakdownLabel: { color: colors.text, fontWeight: '700', flex: 1, flexShrink: 1 },
  breakdownAmount: { color: colors.text, fontWeight: '800', marginLeft: 8 },
  barTrack: { height: 10, backgroundColor: '#E5E7EB', overflow: 'hidden', borderRadius: 7, marginVertical: 6 },
  barFill: { height: '100%', borderRadius: 7 },
  dateHeading: { color: colors.muted, fontSize: 13, fontWeight: '800', marginHorizontal: 4, marginTop: 8, marginBottom: 6 },
  historyRow: { alignItems: 'center' },
  entryIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  entryDetails: { flex: 1, minWidth: 0 },
  entryName: { color: colors.text, fontWeight: '700', flexShrink: 1 },
  entryAmount: { fontWeight: '800', marginLeft: 8, flexShrink: 1 },
  fab: { position: 'absolute', right: 22, bottom: 26, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  fabText: { color: '#fff', fontSize: 35, fontWeight: '500', lineHeight: 40 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,24,39,0.4)' },
  modalPanel: { backgroundColor: colors.bg, padding: 16, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  modalHeader: { justifyContent: 'space-between', marginBottom: 8 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  modalClose: { color: colors.text, fontSize: 30, lineHeight: 32 },
});
