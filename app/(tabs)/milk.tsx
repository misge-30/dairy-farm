import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Card, Muted, Row } from '../../src/components/ui';
import { useLoad } from '../../src/hooks/useLoad';
import { Cow, HealthRecord, MilkSession, cows, healthRecords, milkLogs } from '../../src/db/database';
import { addDays, daysBetween, monthStart, toISODate, weekStart } from '../../src/utils/dates';
import { SESSION_OPTIONS } from '../../src/constants/sessions';
import { colors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';

export default function MilkLogScreen() {
  const { t } = useLanguage();
  const today = toISODate();
  const [date, setDate] = useState(today);
  const [session, setSession] = useState<MilkSession>('morning');
  const [overrides, setOverrides] = useState<{ key: string; values: Record<number, string> }>({ key: '', values: {} });
  const [saving, setSaving] = useState(false);

  const [data, reload] = useLoad(async () => {
    const [list, logs, withdrawals, todayTotal, weekTotal, monthTotal] = await Promise.all([
      cows.getByStatus('lactating'),
      milkLogs.getByDate(date),
      healthRecords.getActiveWithdrawals(date),
      milkLogs.getTotalForDate(today),
      milkLogs.getTotalForDateRange(weekStart(today), today),
      milkLogs.getTotalForDateRange(monthStart(today), today),
    ]);
    const withhold = new Map<number, HealthRecord>();
    withdrawals.forEach((record) => withhold.set(record.cow_id, record));
    return { list, logs, withhold, todayTotal, weekTotal, monthTotal };
  }, `${date}:${today}`);
  const averagePerDay = (data?.monthTotal ?? 0) / (daysBetween(monthStart(today), today) + 1);

  const inputKey = `${date}:${session}`;
  const values = useMemo(() => {
    const next: Record<number, string> = {};
    data?.logs.filter((log) => log.session === session).forEach((log) => { next[log.cow_id] = String(log.liters); });
    return overrides.key === inputKey ? { ...next, ...overrides.values } : next;
  }, [data, inputKey, overrides, session]);

  const loggedForSession = useMemo(
    () => data?.logs.filter((log) => log.session === session) ?? [],
    [data, session],
  );
  const totalLiters = Object.values(values).reduce((sum, raw) => sum + (Number(raw.replace(',', '.')) || 0), 0);

  const setLiters = (cowId: number, value: string) => {
    const clean = value.replace(',', '.').replace(/[^0-9.]/g, '');
    const [integer, ...decimals] = clean.split('.');
    setOverrides({ key: inputKey, values: { ...values, [cowId]: decimals.length ? `${integer}.${decimals.join('').slice(0, 2)}` : integer } });
  };

  const saveAll = async () => {
    const list = data?.list ?? [];
    const eligible = list.filter((cow) => !data?.withhold.has(cow.id));
    const payload = eligible.flatMap((cow) => {
      const liters = Number((values[cow.id] ?? '').replace(',', '.'));
      return Number.isFinite(liters) && liters > 0 ? [{ cow_id: cow.id, date, session, liters }] : [];
    });
    if (!payload.length) return Alert.alert('No milk amounts to save', 'Enter liters for at least one cow that is not under withdrawal.');
    setSaving(true);
    try {
      await Promise.all(payload.map((row) => milkLogs.upsert(row)));
      await reload();
      Alert.alert('Milk logs saved', `${payload.length} cow records saved for ${session}.`);
    } catch (error) {
      Alert.alert('Could not save milk logs', String(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={['left', 'right', 'bottom']}>
      <View style={s.header}>
        <View style={s.sessions}>
          {SESSION_OPTIONS.map((option) => {
            const active = session === option.value;
            return (
              <Pressable key={option.value} onPress={() => setSession(option.value)} style={[s.sessionPill, active && s.sessionActive]}>
                <Text numberOfLines={2} style={[s.sessionText, active && s.sessionTextActive]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={s.dateRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setDate(addDays(date, -1))} style={s.dateButton}><Text style={s.dateArrow}>‹</Text></Pressable>
          <Text style={s.dateText}>{date === today ? `Today · ${date}` : date}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next day" disabled={date >= today} onPress={() => setDate(addDays(date, 1))} style={[s.dateButton, date >= today && s.disabled]}><Text style={s.dateArrow}>›</Text></Pressable>
        </View>
        <Card style={s.periodCard}>
          <View style={s.periodGrid}>
            <MilkMetric label={t('milkToday')} value={data?.todayTotal ?? 0} />
            <MilkMetric label={t('weekMilk')} value={data?.weekTotal ?? 0} />
            <MilkMetric label={t('monthMilk')} value={data?.monthTotal ?? 0} />
            <MilkMetric label={t('dailyAverage')} value={averagePerDay} />
          </View>
        </Card>
        <Row style={s.summary}>
          <Muted>{data?.list.length ?? 0} lactating cows</Muted>
          <Text style={s.total}>{totalLiters.toFixed(1)} L</Text>
          <Muted>{loggedForSession.length} saved</Muted>
        </Row>
      </View>

      <FlatList
        data={data?.list ?? []}
        keyExtractor={(cow) => String(cow.id)}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Card><Muted>{data ? 'No lactating cows.' : t('loading')}</Muted></Card>}
        renderItem={({ item }) => <MilkRow cow={item} withheld={data?.withhold.get(item.id)} value={values[item.id] ?? ''} onChange={(value) => setLiters(item.id, value)} />}
      />

      <SafeAreaView edges={['bottom']} style={s.footer}>
        <Pressable disabled={saving} onPress={() => void saveAll()} style={[s.saveButton, saving && s.disabled]}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text numberOfLines={2} style={s.saveText}>{t('saveAllLogs')}</Text>}
        </Pressable>
      </SafeAreaView>
    </SafeAreaView>
  );
}

function MilkMetric({ label, value }: { label: string; value: number }) {
  return (
    <View style={s.periodMetric}>
      <Text numberOfLines={2} style={s.periodLabel}>{label}</Text>
      <Text style={s.periodValue}>{value.toFixed(1)} L</Text>
    </View>
  );
}

function MilkRow({ cow, withheld, value, onChange }: { cow: Cow; withheld?: HealthRecord; value: string; onChange: (value: string) => void }) {
  return (
    <Card style={withheld ? { ...s.cowRow, ...s.withheldRow } : s.cowRow}>
      <View style={s.cowDetails}>
        <Text style={s.tag}>{cow.tag_number}</Text>
        {cow.name ? <Text style={s.name}>{cow.name}</Text> : null}
        {withheld ? <Badge text="WITHHOLD · DO NOT MIX" color={colors.danger} /> : null}
      </View>
      <View style={s.inputWrap}>
        <TextInput
          value={value}
          onChangeText={onChange}
          editable={!withheld}
          keyboardType="decimal-pad"
          placeholder="0.0"
          placeholderTextColor={colors.muted}
          style={[s.litersInput, withheld && s.inputBlocked]}
        />
        <Text style={s.litersUnit}>L</Text>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, backgroundColor: colors.bg },
  sessions: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  sessionPill: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  sessionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sessionText: { color: colors.text, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  sessionTextActive: { color: '#fff' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateButton: { width: 42, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  dateArrow: { color: colors.text, fontSize: 26, lineHeight: 30 },
  dateText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  periodCard: { marginTop: 12, marginBottom: 4 },
  periodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  periodMetric: { width: '47%', minWidth: 0, gap: 4 },
  periodLabel: { color: colors.muted, fontSize: 12, lineHeight: 17, flexShrink: 1 },
  periodValue: { color: colors.text, fontSize: 19, fontWeight: '800' },
  summary: { justifyContent: 'space-between', marginTop: 10 },
  total: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 12 },
  cowRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  withheldRow: { backgroundColor: '#FEF2F2', borderColor: colors.danger },
  cowDetails: { flex: 1, gap: 4 },
  tag: { color: colors.text, fontSize: 18, fontWeight: '800' },
  name: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  litersInput: { width: 112, height: 58, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, paddingHorizontal: 12, color: colors.text, fontSize: 25, fontWeight: '800', textAlign: 'right' },
  inputBlocked: { backgroundColor: '#FEE2E2', color: colors.danger, borderColor: colors.danger },
  litersUnit: { color: colors.muted, fontSize: 17, fontWeight: '700' },
  footer: { backgroundColor: colors.card, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  saveButton: { minHeight: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 16 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  disabled: { opacity: 0.45 },
});
