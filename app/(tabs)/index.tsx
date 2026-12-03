import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Muted, Row, Screen, SectionTitle, StatusBadge } from '../../src/components/ui';
import { useLoad } from '../../src/hooks/useLoad';
import { breedingEvents, buyers, cows, finances, healthRecords, milkLogs } from '../../src/db/database';
import { monthStart, toISODate } from '../../src/utils/dates';
import { AlertKind, FarmAlert, buildAlerts } from '../../src/utils/alerts';
import { colors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';

const SEV_COLOR = { 3: colors.danger, 2: colors.warn, 1: '#2563EB' } as const;
const KIND_ICON: Record<AlertKind, string> = {
  withdrawal: '💊', calving: '🐮', dry_off: '🌙', heat_check: '🔥',
};

export default function DashboardScreen() {
  const { t, formatETB } = useLanguage();
  const [data] = useLoad(async () => {
    const today = toISODate();
    const [allCows, lactating, logs, withdrawals, events, buyerBalances, monthProfit] = await Promise.all([
      cows.getAll(),
      cows.getByStatus('lactating'),
      milkLogs.getByDate(today),
      healthRecords.getActiveWithdrawals(today),
      breedingEvents.getAll(),
      buyers.getAllWithBalances(),
      finances.getSummary(monthStart(today), today),
    ]);
    const unpaidCredit = buyerBalances.reduce((sum, buyer) => sum + buyer.unpaid_etb, 0);
    const alerts = buildAlerts({ today, allCows, events, withdrawals });
    return {
      today,
      milkToday: logs.reduce((sum, log) => sum + log.liters, 0),
      lactatingCows: lactating.length,
      unpaidCredit,
      monthNetProfit: monthProfit.net,
      alerts,
    };
  });

  return (
    <Screen>
      <Muted>{data?.today ?? ''}</Muted>

      <View style={s.section}>
        <Row style={s.kpiRow}>
          <KpiCard icon="🥛" label={`${t('milkToday')} (L)`} value={(data?.milkToday ?? 0).toFixed(1)} />
          <KpiCard icon="🐄" label={t('lactatingCows')} value={String(data?.lactatingCows ?? 0)} />
        </Row>
        <Row style={s.kpiRow}>
          <KpiCard icon="📒" label={t('unpaidBalance')} value={formatETB(data?.unpaidCredit ?? 0)} />
          <KpiCard icon="📈" label={t('monthNetProfit')} value={formatETB(data?.monthNetProfit ?? 0)} />
        </Row>
      </View>

      <View style={s.section}>
        <SectionTitle>{t('actionNeeded')}</SectionTitle>
        {data?.alerts.length ? (
          data.alerts.map((alert) => <AlertCard key={alert.key} alert={alert} />)
        ) : (
          <Card><Muted>{t('nothingUrgent')} ✅</Muted></Card>
        )}
      </View>

      <View style={s.section}>
        <Row style={s.actions}>
          <QuickAction title={`+ ${t('logMilk')}`} icon="🥛" onPress={() => router.push('/milk')} />
          <QuickAction title={`+ ${t('logExpense')}`} icon="💸" onPress={() => router.push('/finances')} />
        </Row>
        <Btn title={`📊 ${t('farmReports')}`} kind="secondary" onPress={() => router.push('/farm-report')} />
      </View>
    </Screen>
  );
}

function KpiCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <Card style={s.kpiCard}>
      <Text style={s.kpiIcon}>{icon}</Text>
      <Text style={s.kpiLabel}>{label}</Text>
      <Text style={s.kpiValue}>{value}</Text>
    </Card>
  );
}

function AlertCard({ alert }: { alert: FarmAlert }) {
  return (
    <Pressable onPress={() => router.push(`/cow/${alert.cowId}`)} style={s.alertPressable}>
      <View style={[s.alertRail, { backgroundColor: SEV_COLOR[alert.severity] }]} />
      <View style={s.alertContent}>
        <Row style={s.alertTitleRow}>
          <Text style={s.alertIcon}>{KIND_ICON[alert.kind]}</Text>
          <Text style={s.alertTitle}>{alert.title}</Text>
          {alert.kind === 'withdrawal' && <StatusBadge text="WITHHOLD" color={colors.danger} />}
        </Row>
        <Text style={s.alertTag}>{alert.tag}</Text>
        <Muted>{alert.detail}</Muted>
      </View>
    </Pressable>
  );
}

function QuickAction({ title, icon, onPress }: { title: string; icon: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.quickAction}>
      <Text style={s.quickIcon}>{icon}</Text>
      <Text numberOfLines={2} style={s.quickText}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  section: { marginTop: 16 },
  kpiRow: { alignItems: 'stretch', marginBottom: 0 },
  kpiCard: { flex: 1, minHeight: 132, justifyContent: 'space-between', marginBottom: 12 },
  kpiIcon: { fontSize: 21, marginBottom: 8 },
  kpiLabel: { color: colors.muted, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  kpiValue: { color: colors.text, fontSize: 21, fontWeight: '800', marginTop: 10, flexShrink: 1 },
  alertPressable: { flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, marginBottom: 10 },
  alertRail: { width: 5 },
  alertContent: { flex: 1, padding: 14 },
  alertTitleRow: { alignItems: 'flex-start' },
  alertIcon: { fontSize: 19 },
  alertTitle: { flex: 1, flexShrink: 1, color: colors.text, fontSize: 15, fontWeight: '700' },
  alertTag: { color: colors.primary, fontSize: 13, fontWeight: '700', marginTop: 5, marginBottom: 3 },
  actions: { alignItems: 'stretch', marginBottom: 18 },
  quickAction: { flex: 1, minHeight: 72, padding: 14, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  quickIcon: { fontSize: 19 },
  quickText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});
