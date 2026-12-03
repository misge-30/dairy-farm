import { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Chips, DateField, Muted, Row, SectionTitle, Title } from './ui';
import { useLoad } from '../hooks/useLoad';
import { FarmReportData, getFarmReportData } from '../db/database';
import { BuyerTranslationKey } from '../constants/i18n';
import { EXPENSE_CATEGORIES, canonicalExpenseCategory } from '../constants/finance';
import { colors } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { addDays, isValidDate, toISODate } from '../utils/dates';

type RangeMode = 'daily' | 'weekly' | 'monthly' | 'custom';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}

function localizedExpenseLabel(categoryName: string, t: (key: BuyerTranslationKey) => string): string {
  const canonical = canonicalExpenseCategory(categoryName);
  const meta = EXPENSE_CATEGORIES.find((item) => item.value === canonical);
  return meta ? `${meta.icon} ${t(meta.labelKey)}` : categoryName;
}

function buildShareSummary(data: FarmReportData, t: (key: BuyerTranslationKey) => string, formatETB: (amount: number) => string): string {
  const line = (label: BuyerTranslationKey, value: string) => `${t(label)}: ${value}`;
  const cowLine = (cow: FarmReportData['ranking']['top'][number]) =>
    `${cow.tagNumber}${cow.name ? ` · ${cow.name}` : ''}: ${cow.averageDailyLiters.toFixed(1)} L/day (${cow.totalLiters.toFixed(1)} L)`;
  return [
    `${t('farmReports')} · ${data.startDate} – ${data.endDate}`,
    '',
    t('milkProduction'),
    line('totalMilkLiters', `${data.production.totalLiters.toFixed(1)} L`),
    line('averageMilkPerDay', `${data.production.averagePerDay.toFixed(1)} L`),
    line('averagePerLactatingCow', `${data.production.averagePerLactatingCowPerDay.toFixed(1)} L`),
    `${t('sessionBreakdown')}: ${t('morning')} ${data.production.sessions.morning.toFixed(1)} L · ${t('afternoon')} ${data.production.sessions.afternoon.toFixed(1)} L · ${t('evening')} ${data.production.sessions.evening.toFixed(1)} L`,
    '',
    t('milkAccountability'),
    line('harvested', `${data.accountability.harvestedLiters.toFixed(1)} L`),
    line('deliveredToBuyers', `${data.accountability.deliveredLiters.toFixed(1)} L`),
    line('remainingMilk', `${data.accountability.remainingLiters.toFixed(1)} L`),
    '',
    t('financialSummary'),
    line('totalRevenue', formatETB(data.finance.totalRevenue)),
    line('actualCashCollected', formatETB(data.finance.actualCashCollected)),
    line('totalExpenses', formatETB(data.finance.totalExpenses)),
    line('netProfit', formatETB(data.finance.netProfit)),
    line('productionCostPerLiter', formatETB(data.finance.productionCostPerLiter)),
    '',
    t('expenseBreakdown'),
    ...(data.finance.expensesByCategory.length
      ? data.finance.expensesByCategory.map((expense) => `${localizedExpenseLabel(expense.category, t)}: ${formatETB(expense.total)}`)
      : [t('noEntries')]),
    '',
    t('topProducers'),
    ...(data.ranking.top.length ? data.ranking.top.map(cowLine) : [t('noEntries')]),
    '',
    t('lowestProducers'),
    ...(data.ranking.bottom.length ? data.ranking.bottom.map(cowLine) : [t('noEntries')]),
    '',
    t('herdActivity'),
    line('inseminations', String(data.herd.inseminations)),
    line('calvings', String(data.herd.calvings)),
    line('healthTreatments', String(data.herd.healthTreatments)),
  ].join('\n');
}

function buildReportHtml(
  data: FarmReportData,
  t: (key: BuyerTranslationKey) => string,
  formatETB: (amount: number) => string,
): string {
  const row = (label: string, value: string) => `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`;
  const section = (title: string, rows: string) => `<section><h2>${escapeHtml(title)}</h2><table>${rows}</table></section>`;
  const expenseRows = data.finance.expensesByCategory.map((expense) => {
    const label = localizedExpenseLabel(expense.category, t);
    return row(label, formatETB(expense.total));
  }).join('');
  const rankingRows = (items: FarmReportData['ranking']['top']) => items.map((cow) => row(
    `${cow.tagNumber}${cow.name ? ` · ${cow.name}` : ''}`,
    `${cow.averageDailyLiters.toFixed(1)} L/day (${cow.totalLiters.toFixed(1)} L)`,
  )).join('') || row(t('noEntries'), '—');
  const netColor = data.finance.netProfit < 0 ? colors.danger : colors.primary;

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    body{font-family:Arial,sans-serif;color:#111827;padding:24px;font-size:12px}h1{font-size:24px;color:#1B6B46;margin-bottom:4px}h2{font-size:16px;margin:0 0 10px}p{color:#6B7280;margin:0 0 20px}section{border:1px solid #E5E7EB;border-radius:10px;padding:14px;margin:12px 0;background:#fff}table{width:100%;border-collapse:collapse}td{padding:7px 3px;border-bottom:1px solid #E5E7EB}td:last-child{text-align:right;font-weight:700}tr:last-child td{border-bottom:0}.profit{color:${netColor};font-size:17px;font-weight:800}
  </style></head><body><h1>${escapeHtml(t('farmReports'))}</h1><p>${escapeHtml(t('selectedDateRange'))}: ${escapeHtml(data.startDate)} – ${escapeHtml(data.endDate)}</p>
    ${section(t('milkProduction'), [
      row(t('totalMilkLiters'), `${data.production.totalLiters.toFixed(1)} L`),
      row(t('averageMilkPerDay'), `${data.production.averagePerDay.toFixed(1)} L`),
      row(t('averagePerLactatingCow'), `${data.production.averagePerLactatingCowPerDay.toFixed(1)} L`),
      row(t('morning'), `${data.production.sessions.morning.toFixed(1)} L`),
      row(t('afternoon'), `${data.production.sessions.afternoon.toFixed(1)} L`),
      row(t('evening'), `${data.production.sessions.evening.toFixed(1)} L`),
    ].join(''))}
    ${section(t('milkAccountability'), [
      row(t('harvested'), `${data.accountability.harvestedLiters.toFixed(1)} L`),
      row(t('deliveredToBuyers'), `${data.accountability.deliveredLiters.toFixed(1)} L`),
      row(t('remainingMilk'), `${data.accountability.remainingLiters.toFixed(1)} L`),
    ].join(''))}
    ${section(t('financialSummary'), [
      row(t('buyerDeliveryRevenue'), formatETB(data.finance.buyerDeliveryRevenue)),
      row(t('cashMilkSales'), formatETB(data.finance.cashMilkSales)),
      row(t('totalRevenue'), formatETB(data.finance.totalRevenue)),
      row(t('actualCashCollected'), formatETB(data.finance.actualCashCollected)),
      row(t('totalExpenses'), formatETB(data.finance.totalExpenses)),
      `<tr><td>${escapeHtml(t('netProfit'))}</td><td class="profit">${escapeHtml(formatETB(data.finance.netProfit))}</td></tr>`,
      row(t('productionCostPerLiter'), formatETB(data.finance.productionCostPerLiter)),
    ].join(''))}
    ${section(t('expenseBreakdown'), expenseRows || row(t('noEntries'), '—'))}
    ${section(t('topProducers'), rankingRows(data.ranking.top))}
    ${section(t('lowestProducers'), rankingRows(data.ranking.bottom))}
    ${section(t('herdActivity'), [
      row(t('inseminations'), String(data.herd.inseminations)),
      row(t('calvings'), String(data.herd.calvings)),
      row(t('healthTreatments'), String(data.herd.healthTreatments)),
    ].join(''))}
  </body></html>`;
}

export function FarmReportScreen() {
  const { t, formatETB } = useLanguage();
  const today = toISODate();
  const [rangeMode, setRangeMode] = useState<RangeMode>('daily');
  const initialCustomRange = { start: addDays(today, -29), end: today };
  const [customRange, setCustomRange] = useState(initialCustomRange);
  const [appliedCustomRange, setAppliedCustomRange] = useState(initialCustomRange);
  const [shareExportOpen, setShareExportOpen] = useState(false);

  const range = useMemo(() => {
    if (rangeMode === 'daily') return { start: today, end: today };
    if (rangeMode === 'weekly') return { start: addDays(today, -6), end: today };
    if (rangeMode === 'monthly') return { start: addDays(today, -29), end: today };
    return appliedCustomRange;
  }, [rangeMode, today, appliedCustomRange]);
  const [data] = useLoad(
    () => getFarmReportData(range.start, range.end),
    `${range.start}:${range.end}`,
  );

  const rangeOptions: { value: RangeMode; label: string }[] = [
    { value: 'daily', label: t('dailyToday') },
    { value: 'weekly', label: t('weeklyLast7Days') },
    { value: 'monthly', label: t('monthlyLast30Days') },
    { value: 'custom', label: t('customRange') },
  ];

  const chooseRange = (next: RangeMode) => {
    if (next === 'custom' && rangeMode !== 'custom') {
      const defaults = { start: addDays(today, -29), end: today };
      setCustomRange(defaults);
      setAppliedCustomRange(defaults);
    }
    setRangeMode(next);
  };

  const applyCustomRange = () => {
    if (!isValidDate(customRange.start) || !isValidDate(customRange.end) || customRange.start > customRange.end) {
      Alert.alert(t('invalidDateRange'));
      return;
    }
    setAppliedCustomRange(customRange);
  };

  const shareSummary = async () => {
    if (!data) return;
    try {
      const message = buildShareSummary(data, t, formatETB);
      await Share.share({ message, title: t('farmReports') }, { dialogTitle: t('farmReports') });
      setShareExportOpen(false);
    } catch (error) {
      Alert.alert(t('shareReportFailed'), String(error));
    }
  };

  const exportPdf = async () => {
    if (!data) return;
    try {
      const html = buildReportHtml(data, t, formatETB);
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
      } else {
        const pdf = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', dialogTitle: t('farmReports') });
        } else {
          await Print.printAsync({ uri: pdf.uri });
        }
      }
      setShareExportOpen(false);
    } catch (error) {
      Alert.alert(t('reportExportFailed'), String(error));
    }
  };

  const formatLiters = (value: number) => `${value.toFixed(1)} L`;

  return (
    <SafeAreaView style={s.screen} edges={['left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Row style={s.pageHeader}>
          <Title>{t('farmReports')}</Title>
          <Pressable accessibilityRole="button" onPress={() => setShareExportOpen(true)} style={s.exportButton}>
            <Text style={s.exportButtonText}>↗ {t('shareExport')}</Text>
          </Pressable>
        </Row>

        <Chips<RangeMode> options={rangeOptions} value={rangeMode} onChange={chooseRange} />

        <Card style={s.rangeCard}>
          <Muted>{t('selectedDateRange')}</Muted>
          <Text style={s.rangeValue}>{range.start} – {range.end}</Text>
        </Card>

        {rangeMode === 'custom' && (
          <Card>
            <DateField label={t('startDate')} value={customRange.start} onChangeText={(start) => setCustomRange((previous) => ({ ...previous, start }))} />
            <DateField label={t('endDate')} value={customRange.end} onChangeText={(end) => setCustomRange((previous) => ({ ...previous, end }))} />
            <Btn title={t('applyRange')} onPress={applyCustomRange} />
          </Card>
        )}

        {data ? (
          <>
            <Card>
              <SectionTitle>{t('milkProduction')}</SectionTitle>
              <Row style={s.featureMetrics}>
                <Metric label={t('totalMilkLiters')} value={formatLiters(data.production.totalLiters)} />
                <Metric label={t('averageMilkPerDay')} value={formatLiters(data.production.averagePerDay)} />
              </Row>
              <SummaryRow label={t('averagePerLactatingCow')} value={formatLiters(data.production.averagePerLactatingCowPerDay)} />
              <Muted>{t('sessionBreakdown')}</Muted>
              <SummaryRow label={t('morning')} value={formatLiters(data.production.sessions.morning)} />
              <SummaryRow label={t('afternoon')} value={formatLiters(data.production.sessions.afternoon)} />
              <SummaryRow label={t('evening')} value={formatLiters(data.production.sessions.evening)} />
            </Card>

            <Card>
              <SectionTitle>{t('milkAccountability')}</SectionTitle>
              <SummaryRow label={t('harvested')} value={formatLiters(data.accountability.harvestedLiters)} />
              <SummaryRow label={t('deliveredToBuyers')} value={formatLiters(data.accountability.deliveredLiters)} />
              <SummaryRow
                label={t('remainingMilk')}
                value={formatLiters(data.accountability.remainingLiters)}
                valueColor={data.accountability.remainingLiters < 0 ? colors.danger : colors.primary}
              />
            </Card>

            <Card>
              <SectionTitle>{t('financialSummary')}</SectionTitle>
              <SummaryRow label={t('buyerDeliveryRevenue')} value={formatETB(data.finance.buyerDeliveryRevenue)} />
              <SummaryRow label={t('cashMilkSales')} value={formatETB(data.finance.cashMilkSales)} />
              <SummaryRow label={t('totalRevenue')} value={formatETB(data.finance.totalRevenue)} strong />
              <SummaryRow label={t('actualCashCollected')} value={formatETB(data.finance.actualCashCollected)} />
              <SummaryRow label={t('totalExpenses')} value={formatETB(data.finance.totalExpenses)} />
              <SummaryRow label={t('productionCostPerLiter')} value={formatETB(data.finance.productionCostPerLiter)} />
              <SummaryRow
                label={t('netProfit')}
                value={formatETB(data.finance.netProfit)}
                valueColor={data.finance.netProfit < 0 ? colors.danger : colors.primary}
                strong
              />
            </Card>

            <Card>
              <SectionTitle>{t('expenseBreakdown')}</SectionTitle>
              {data.finance.expensesByCategory.length ? data.finance.expensesByCategory.map((expense) => {
                return <SummaryRow key={expense.category} label={localizedExpenseLabel(expense.category, t)} value={formatETB(expense.total)} />;
              }) : <Muted>{t('noEntries')}</Muted>}
            </Card>

            <RankCard title={t('topProducers')} rows={data.ranking.top} averageLabel={t('averageDaily')} formatLiters={formatLiters} />
            <RankCard title={t('lowestProducers')} rows={data.ranking.bottom} averageLabel={t('averageDaily')} formatLiters={formatLiters} />

            <Card>
              <SectionTitle>{t('herdActivity')}</SectionTitle>
              <SummaryRow label={t('inseminations')} value={String(data.herd.inseminations)} />
              <SummaryRow label={t('calvings')} value={String(data.herd.calvings)} />
              <SummaryRow label={t('healthTreatments')} value={String(data.herd.healthTreatments)} />
            </Card>
          </>
        ) : (
          <Card><Muted>{t('loading')}</Muted></Card>
        )}
      </ScrollView>

      <Modal visible={shareExportOpen} transparent animationType="fade" onRequestClose={() => setShareExportOpen(false)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalPanel}>
            <Row style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('shareExport')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={() => setShareExportOpen(false)}><Text style={s.close}>×</Text></Pressable>
            </Row>
            <Btn title={t('shareTextSummary')} onPress={() => void shareSummary()} />
            <Btn title={t('exportPdfReport')} kind="secondary" onPress={() => void exportPdf()} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={s.metric}><Muted>{label}</Muted><Text style={s.metricValue}>{value}</Text></View>;
}

function SummaryRow({ label, value, strong = false, valueColor = colors.text }: { label: string; value: string; strong?: boolean; valueColor?: string }) {
  return (
    <Row style={s.summaryRow}>
      <Text style={[s.summaryLabel, strong && s.summaryStrong]}>{label}</Text>
      <Text style={[s.summaryValue, strong && s.summaryStrong, { color: valueColor }]}>{value}</Text>
    </Row>
  );
}

function RankCard({
  title,
  rows,
  averageLabel,
  formatLiters,
}: {
  title: string;
  rows: FarmReportData['ranking']['top'];
  averageLabel: string;
  formatLiters: (value: number) => string;
}) {
  const { t } = useLanguage();
  return (
    <Card>
      <SectionTitle>{title}</SectionTitle>
      {rows.length ? rows.map((cow, index) => (
        <View key={cow.cowId} style={s.rankRow}>
          <Text style={s.rankNumber}>{index + 1}</Text>
          <View style={s.rankDetails}>
            <Text style={s.rankName}>{cow.tagNumber}{cow.name ? ` · ${cow.name}` : ''}</Text>
            <Muted>{formatLiters(cow.totalLiters)} · {averageLabel}: {formatLiters(cow.averageDailyLiters)}</Muted>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/cow/${cow.cowId}`)} style={s.viewCowButton}>
            <Text style={s.viewCowText}>{t('profile')}</Text>
          </Pressable>
        </View>
      )) : <Muted>{t('noEntries')}</Muted>}
    </Card>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16 },
  content: { paddingTop: 12, paddingBottom: 40 },
  pageHeader: { justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  exportButton: { maxWidth: 170, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderColor: colors.primary, borderWidth: 1, backgroundColor: colors.card },
  exportButtonText: { color: colors.primary, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  rangeCard: { marginBottom: 12 },
  rangeValue: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 5, flexShrink: 1 },
  featureMetrics: { alignItems: 'stretch', marginBottom: 12 },
  metric: { flex: 1, minWidth: 0, padding: 12, borderRadius: 12, backgroundColor: colors.bg },
  metricValue: { color: colors.primary, fontSize: 21, fontWeight: '900', marginTop: 4, flexShrink: 1 },
  summaryRow: { justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  summaryLabel: { flex: 1, minWidth: 0, color: colors.muted, paddingRight: 12, flexShrink: 1 },
  summaryValue: { maxWidth: '55%', color: colors.text, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  summaryStrong: { color: colors.text, fontWeight: '900', fontSize: 15 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rankNumber: { width: 26, height: 26, overflow: 'hidden', borderRadius: 13, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.bg, color: colors.primary, fontWeight: '800' },
  rankDetails: { flex: 1, minWidth: 0 },
  rankName: { color: colors.text, fontWeight: '800', flexShrink: 1 },
  viewCowButton: { paddingHorizontal: 8, paddingVertical: 6 },
  viewCowText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  modalBackdrop: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(17,24,39,0.42)', padding: 18 },
  modalPanel: { padding: 16, borderRadius: 18, borderColor: colors.border, borderWidth: 1, backgroundColor: colors.bg },
  modalHeader: { justifyContent: 'space-between', marginBottom: 10 },
  modalTitle: { color: colors.text, fontSize: 19, fontWeight: '800', flexShrink: 1 },
  close: { color: colors.text, fontSize: 30, lineHeight: 32 },
});
