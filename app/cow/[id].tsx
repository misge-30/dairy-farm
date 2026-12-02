import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  Badge, Btn, Card, Chips, DateField, Field, Muted, Row, Screen, SegmentedTabs,
} from '../../src/components/ui';
import { CowFormModal } from '../../src/components/CowFormModal';
import { useLoad } from '../../src/hooks/useLoad';
import {
  BreedingEvent, Cow, MilkLog, MilkSession, breedingEvents, cows, healthRecords, milkLogs,
} from '../../src/db/database';
import { ageText, daysBetween, isValidDate, toISODate } from '../../src/utils/dates';
import { colors, statusColors } from '../../src/constants/theme';
import { SESSION_LABEL } from '../../src/constants/sessions';
import { EVENT_LABEL } from '../../src/constants/breeding';
import { useLanguage } from '../../src/context/LanguageContext';

type Tab = 'profile' | 'milk' | 'care';
const TABS: { value: Tab; label: string }[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'milk', label: 'Milk' },
  { value: 'care', label: 'Health & Breeding' },
];
const SESSIONS: { value: MilkSession; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
];
const EVENT_ICON: Record<BreedingEvent['event_type'], string> = {
  heat: '🔥', insemination: '💉', pregnancy_check: '🔍', dry_off: '🌙', calving: '🐮', abortion: '⚠️',
};

export default function CowDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cowId = Number(id);
  const [tab, setTab] = useState<Tab>('profile');
  const [editing, setEditing] = useState(false);
  const [addOptionsOpen, setAddOptionsOpen] = useState(false);

  const [data, reload] = useLoad(async () => {
    const cow = await cows.getById(cowId);
    if (!cow) return null;
    const today = toISODate();
    const [milk, breeding, health, withdrawing, sire, dam, offspring] = await Promise.all([
      milkLogs.getByCow(cowId, 200),
      breedingEvents.getByCow(cowId),
      healthRecords.getByCow(cowId),
      healthRecords.isInWithdrawal(cowId, today),
      cow.sire_id ? cows.getById(cow.sire_id) : Promise.resolve(null),
      cow.dam_id ? cows.getById(cow.dam_id) : Promise.resolve(null),
      cows.getOffspring(cowId),
    ]);
    return { cow, milk, breeding, health, withdrawing, sire, dam, offspring };
  }, String(cowId));

  if (!data) return <Screen noTop><Muted>Loading...</Muted></Screen>;
  const { cow, milk, breeding, health, withdrawing, sire, dam, offspring } = data;

  const confirmDelete = () =>
    Alert.alert(
      'Delete cow?',
      'This permanently deletes all her milk, breeding and health records. Consider changing her status to Sold or Deceased instead.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => { await cows.remove(cowId); router.back(); },
        },
      ],
    );

  return (
    <Screen noTop>
      <Stack.Screen
        options={{
          title: cow.tag_number,
          headerRight: () => (
            <Pressable onPress={() => setEditing(true)} hitSlop={10}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 16 }}>Edit</Text>
            </Pressable>
          ),
        }}
      />

      <SegmentedTabs options={TABS} value={tab} onChange={setTab} />
      {tab === 'profile' && <><ProfileCard cow={cow} withdrawing={withdrawing} /><LineageCard sire={sire} dam={dam} offspring={offspring} /></>}
      {tab === 'milk' && <MilkTab cowId={cowId} logs={milk} withdrawing={withdrawing} onChange={reload} />}
      {tab === 'care' && <><SectionHeader title="Breeding events" /><BreedingTab events={breeding} onChange={reload} /><SectionHeader title="Health records" /><HealthTab records={health} onChange={reload} /></>}

      <View style={{ height: 24 }} />
      <Btn title="Delete cow" kind="danger" onPress={confirmDelete} />

      <Pressable accessibilityRole="button" accessibilityLabel="Add cow record" style={s.floatingAdd} onPress={() => setAddOptionsOpen(true)}>
        <Text style={s.floatingAddText}>＋</Text>
      </Pressable>

      <Modal visible={addOptionsOpen} transparent animationType="fade" onRequestClose={() => setAddOptionsOpen(false)}>
        <View style={s.addBackdrop}>
          <View style={s.addPanel}>
            <Text style={s.cardTitle}>Add a record</Text>
            <Btn title="Add AI / mating event" onPress={() => { setAddOptionsOpen(false); router.push('/breeding'); }} />
            <Btn title="Add medical treatment" kind="secondary" onPress={() => { setAddOptionsOpen(false); router.push('/health'); }} />
            <Btn title="Cancel" kind="secondary" onPress={() => setAddOptionsOpen(false)} />
          </View>
        </View>
      </Modal>

      <CowFormModal
        visible={editing}
        cow={cow}
        onClose={() => setEditing(false)}
        onSaved={() => { setEditing(false); reload(); }}
      />
    </Screen>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={s.careHeading}>{title}</Text>;
}

/* ----------------------------- Profile + lineage ----------------------------- */

function ProfileCard({ cow, withdrawing }: { cow: Cow; withdrawing: boolean }) {
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={s.bigTag}>{cow.tag_number}</Text>
          <Text style={s.name}>{cow.name ?? 'Unnamed'}</Text>
        </View>
        <Badge text={cow.status} color={statusColors[cow.status]} />
      </Row>
      {withdrawing && (
        <View style={s.alert}>
          <Text style={s.alertText}>Milk withdrawal active - do not sell or tank her milk.</Text>
        </View>
      )}
      <View style={s.infoGrid}>
        <Info label="Breed" value={cow.breed ?? '-'} />
        <Info label="Date of birth" value={cow.dob ?? '-'} />
        <Info label="Age" value={ageText(cow.dob)} />
      </View>
    </Card>
  );
}

const Info = ({ label, value }: { label: string; value: string }) => (
  <View style={{ flex: 1 }}>
    <Muted>{label}</Muted>
    <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{value}</Text>
  </View>
);

function CowLink({ cow, role }: { cow: Cow | null; role: string }) {
  return (
    <Pressable
      disabled={!cow}
      onPress={() => cow && router.push(`/cow/${cow.id}`)}
      style={s.lineageItem}
    >
      <Muted>{role}</Muted>
      <Text style={[s.lineageValue, cow && { color: colors.primary }]}>
        {cow ? `${cow.tag_number}${cow.name ? ` ${cow.name}` : ''}` : 'Unknown'}
      </Text>
    </Pressable>
  );
}

function LineageCard({ sire, dam, offspring }: { sire: Cow | null; dam: Cow | null; offspring: Cow[] }) {
  return (
    <Card>
      <Text style={s.cardTitle}>Lineage</Text>
      <Row style={{ alignItems: 'flex-start' }}>
        <CowLink cow={sire} role="Sire (father)" />
        <CowLink cow={dam} role="Dam (mother)" />
      </Row>
      <View style={{ marginTop: 10 }}>
        <Muted>Offspring ({offspring.length})</Muted>
        {offspring.length === 0 ? (
          <Text style={{ color: colors.text }}>None recorded</Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
            {offspring.map((o) => (
              <Pressable key={o.id} style={s.pill} onPress={() => router.push(`/cow/${o.id}`)}>
                <Text style={{ color: colors.primary, fontWeight: '600' }}>{o.tag_number}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </Card>
  );
}

/* --------------------------------- Milk tab --------------------------------- */

function MilkTab({
  cowId, logs, withdrawing, onChange,
}: { cowId: number; logs: MilkLog[]; withdrawing: boolean; onChange: () => void }) {
  const today = toISODate();
  const [show, setShow] = useState(false);
  const [date, setDate] = useState(today);
  const [session, setSession] = useState<MilkSession>('morning');
  const [liters, setLiters] = useState('');

  // Group by date (logs are already newest first).
  const byDate = new Map<string, MilkLog[]>();
  logs.forEach((l) => byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]));
  const days = [...byDate.entries()].map(([d, rows]) => ({
    date: d, rows, total: rows.reduce((sum, r) => sum + r.liters, 0),
  }));

  const last7 = days.filter((d) => daysBetween(d.date, today) >= 0 && daysBetween(d.date, today) <= 6);
  const avg7 = last7.length ? last7.reduce((sum, d) => sum + d.total, 0) / last7.length : 0;
  const total30 = days
    .filter((d) => daysBetween(d.date, today) >= 0 && daysBetween(d.date, today) <= 29)
    .reduce((sum, d) => sum + d.total, 0);

  const save = async () => {
    const n = parseFloat(liters.replace(',', '.'));
    if (!isValidDate(date)) return Alert.alert('Date must be YYYY-MM-DD');
    if (isNaN(n) || n < 0) return Alert.alert('Enter the liters');
    await milkLogs.upsert({ cow_id: cowId, date, session, liters: n });
    setLiters(''); setShow(false); onChange();
  };

  const confirmDelete = (l: MilkLog) =>
    Alert.alert('Delete this milk record?', `${l.date} ${SESSION_LABEL[l.session]} - ${l.liters} L`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await milkLogs.remove(l.id); onChange(); } },
    ]);

  return (
    <View>
      <Row style={{ marginBottom: 10 }}>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <Text style={s.stat}>{avg7.toFixed(1)} L</Text>
          <Muted>Avg per day (7 days)</Muted>
        </Card>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <Text style={s.stat}>{total30.toFixed(1)} L</Text>
          <Muted>Total (30 days)</Muted>
        </Card>
      </Row>

      {withdrawing && <Muted>She is in milk withdrawal - keep this milk out of the tank.</Muted>}
      <Btn title={show ? 'Close' : '+ Log milk'} kind={show ? 'secondary' : 'primary'} onPress={() => setShow(!show)} />
      {show && (
        <Card>
          <DateField label="Date" value={date} onChangeText={setDate} />
          <Chips label="Session" options={SESSIONS} value={session} onChange={setSession} />
          <Field label="Liters" value={liters} onChangeText={setLiters} keyboardType="decimal-pad" placeholder="0.0" />
          <Btn title="Save" onPress={save} />
        </Card>
      )}

      {days.length === 0 ? (
        <Muted>No milk records yet.</Muted>
      ) : (
        <>
          <Muted>Long-press a session to delete it.</Muted>
          {days.map((d) => (
            <Card key={d.date}>
              <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{d.date}</Text>
                <Text style={{ fontWeight: '700', color: colors.primary }}>{d.total.toFixed(1)} L</Text>
              </Row>
              {d.rows.map((r) => (
                <Pressable key={r.id} onLongPress={() => confirmDelete(r)}>
                  <Row style={{ justifyContent: 'space-between', paddingVertical: 3 }}>
                    <Text style={{ color: colors.muted }}>{SESSION_LABEL[r.session]}</Text>
                    <Text style={{ color: colors.text }}>{r.liters} L</Text>
                  </Row>
                </Pressable>
              ))}
            </Card>
          ))}
        </>
      )}
    </View>
  );
}

/* ------------------------------- Breeding tab ------------------------------- */

function BreedingTab({ events, onChange }: { events: BreedingEvent[]; onChange: () => void }) {
  const today = toISODate();
  const upcomingCalving = events.find((e) => e.expected_calving_date && e.expected_calving_date >= today);
  const upcomingDryOff = events.find((e) => e.dry_off_date && e.dry_off_date >= today);
  const nextCheck = events
    .filter((e) => e.next_check_date && e.next_check_date >= today)
    .sort((a, b) => (a.next_check_date! < b.next_check_date! ? -1 : 1))[0];

  const confirmDelete = (e: BreedingEvent) =>
    Alert.alert('Delete this event?', `${EVENT_LABEL[e.event_type]} - ${e.event_date}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await breedingEvents.remove(e.id); onChange(); } },
    ]);

  return (
    <View>
      {(upcomingCalving || upcomingDryOff || nextCheck) && (
        <Card>
          <Text style={s.cardTitle}>Coming up</Text>
          {upcomingCalving && (
            <Text style={s.upLine}>
              Expected calving: {upcomingCalving.expected_calving_date} (in {daysBetween(today, upcomingCalving.expected_calving_date!)} days)
            </Text>
          )}
          {upcomingDryOff && (
            <Text style={s.upLine}>
              Dry off: {upcomingDryOff.dry_off_date} (in {daysBetween(today, upcomingDryOff.dry_off_date!)} days)
            </Text>
          )}
          {nextCheck && (
            <Text style={s.upLine}>
              Next check: {nextCheck.next_check_date} (in {daysBetween(today, nextCheck.next_check_date!)} days)
            </Text>
          )}
        </Card>
      )}

      {events.length === 0 ? (
        <Muted>No breeding events yet. Add them from the Breeding tab.</Muted>
      ) : (
        <>
          <Muted>Newest first. Long-press an event to delete it.</Muted>
          <View style={{ marginTop: 10 }}>
            {events.map((e, i) => (
              <Pressable key={e.id} onLongPress={() => confirmDelete(e)} style={{ flexDirection: 'row' }}>
                <View style={{ width: 34, alignItems: 'center' }}>
                  <Text style={{ fontSize: 20 }}>{EVENT_ICON[e.event_type]}</Text>
                  {i < events.length - 1 && <View style={s.rail} />}
                </View>
                <View style={{ flex: 1, paddingBottom: 16 }}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>
                    {EVENT_LABEL[e.event_type]}
                  </Text>
                  <Muted>{e.event_date}</Muted>
                  {e.next_check_date && <Muted>Next check: {e.next_check_date}</Muted>}
                  {e.expected_calving_date && <Muted>Expected calving: {e.expected_calving_date}</Muted>}
                  {e.dry_off_date && <Muted>Dry off: {e.dry_off_date}</Muted>}
                </View>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/* -------------------------------- Health tab -------------------------------- */

function HealthTab({
  records, onChange,
}: { records: Awaited<ReturnType<typeof healthRecords.getByCow>>; onChange: () => void }) {
  const { formatETB } = useLanguage();
  const today = toISODate();
  const totalCost = records.reduce((sum, r) => sum + r.cost, 0);

  const confirmDelete = (id: number) =>
    Alert.alert('Delete this record?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await healthRecords.remove(id); onChange(); } },
    ]);

  return (
    <View>
      <Card>
          <Text style={s.stat}>{formatETB(totalCost)}</Text>
        <Muted>Total treatment cost ({records.length} record{records.length === 1 ? '' : 's'})</Muted>
      </Card>
      {records.length === 0 ? (
        <Muted>No health records. Add treatments from the Health tab.</Muted>
      ) : (
        <>
          <Muted>Long-press a record to delete it.</Muted>
          {records.map((h) => {
            const active = !!h.withdrawal_end_date && h.withdrawal_end_date >= today;
            return (
              <Card key={h.id} onLongPress={() => confirmDelete(h.id)}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '700', color: colors.text, flex: 1 }}>{h.diagnosis}</Text>
                  {active && <Badge text="withdrawal" />}
                </Row>
                <Muted>{h.treatment_date} - {h.medication ?? 'no medication'}</Muted>
                <Muted>Cost: {formatETB(h.cost)}</Muted>
                {h.withdrawal_end_date && <Muted>Milk withdrawal ends: {h.withdrawal_end_date}</Muted>}
              </Card>
            );
          })}
        </>
      )}
    </View>
  );
}

/* ---------------------------------- styles ---------------------------------- */

const s = StyleSheet.create({
  bigTag: { fontSize: 28, fontWeight: '800', color: colors.text },
  name: { fontSize: 16, color: colors.muted },
  infoGrid: { flexDirection: 'row', gap: 8, marginTop: 14 },
  alert: { backgroundColor: '#fff3e0', borderRadius: 8, padding: 10, marginTop: 10 },
  alertText: { color: colors.warn, fontWeight: '600' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
  lineageItem: { flex: 1 },
  lineageValue: { fontSize: 16, fontWeight: '600', color: colors.text },
  pill: { borderWidth: 1, borderColor: colors.primary, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4 },
  careHeading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 10, marginBottom: 4 },
  floatingAdd: { position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  floatingAddText: { color: '#fff', fontSize: 34, lineHeight: 38, fontWeight: '500' },
  addBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(17,24,39,0.4)', padding: 16 },
  addPanel: { backgroundColor: colors.bg, borderRadius: 20, padding: 16 },
  stat: { fontSize: 22, fontWeight: '700', color: colors.text },
  upLine: { color: colors.text, marginBottom: 4 },
  rail: { width: 2, flex: 1, backgroundColor: colors.border, marginTop: 2 },
});
