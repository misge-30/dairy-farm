import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Screen, Title, Card, Btn, Muted, Field, CowPicker, DateField, Badge, Row, Chips } from '../../src/components/ui';
import { useLoad } from '../../src/hooks/useLoad';
import { cows, healthRecords } from '../../src/db/database';
import { addDays, isValidDate, toISODate } from '../../src/utils/dates';
import { colors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';

const QUICK_DAYS = ['0', '3', '4', '5', '7', '14'];

export default function HealthScreen() {
  const { t, formatETB } = useLanguage();
  const [show, setShow] = useState(false);
  const [cowId, setCowId] = useState<number | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [date, setDate] = useState(toISODate());
  const [medication, setMedication] = useState('');
  const [days, setDays] = useState('0');
  const [cost, setCost] = useState('');

  const [data, reload] = useLoad(async () => {
    const [records, active, all] = await Promise.all([healthRecords.getAll(), cows.getActive(), cows.getAll()]);
    return { records, active, tag: new Map(all.map((c) => [c.id, c.tag_number])) };
  });

  const nDays = parseInt(days || '0', 10);
  const endDate = isValidDate(date) && nDays > 0 ? addDays(date, nDays) : null;

  const save = async () => {
    if (!cowId) return Alert.alert('Pick a cow');
    if (!diagnosis.trim()) return Alert.alert('Diagnosis is required');
    if (!isValidDate(date)) return Alert.alert('Treatment date must be YYYY-MM-DD');
    if (isNaN(nDays) || nDays < 0 || nDays > 60) return Alert.alert('Withdrawal days must be between 0 and 60');
    const amount = cost ? parseFloat(cost.replace(',', '.')) : 0;
    if (isNaN(amount) || amount < 0) return Alert.alert('Cost must be a number');

    await healthRecords.create({
      cow_id: cowId,
      diagnosis: diagnosis.trim(),
      treatment_date: date,
      medication: medication.trim() || null,
      withdrawal_end_date: endDate, // calculated: treatment date + withdrawal days
      cost: amount,
    });
    setShow(false);
    setDiagnosis(''); setMedication(''); setDays('0'); setCost('');
    await reload();
    if (endDate) Alert.alert('Milk withdrawal started', `Keep her milk out of the tank through ${endDate}.`);
  };

  const confirmDelete = (id: number) =>
    Alert.alert('Delete this record?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await healthRecords.remove(id); reload(); } },
    ]);

  const today = toISODate();

  return (
    <Screen>
      <Title>{t('health')}</Title>
      <Btn title={show ? t('close') : `+ ${t('addTreatment')}`} kind={show ? 'secondary' : 'primary'} onPress={() => setShow(!show)} />

      {show && (
        <Card>
          <CowPicker label="Cow" cows={data?.active ?? []} value={cowId} onChange={setCowId} />
          <Field label="Diagnosis *" value={diagnosis} onChangeText={setDiagnosis} placeholder="Mastitis, lameness, ..." />
          <DateField label={t('date')} value={date} onChangeText={setDate} />
          <Field label="Medication" value={medication} onChangeText={setMedication} />
          <Chips
            label="Milk withdrawal (days) - tap or type"
            options={QUICK_DAYS.map((d) => ({ value: d, label: d === '0' ? t('none') : `${d} d` }))}
            value={days}
            onChange={setDays}
          />
          <Field label="Withdrawal days" value={days} onChangeText={(v) => setDays(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" />
          <View style={{ backgroundColor: endDate ? '#fdecea' : '#f1f3f1', borderRadius: 10, padding: 10, marginBottom: 12 }}>
            <Text style={{ color: endDate ? colors.danger : colors.muted, fontWeight: '600' }}>
              {endDate ? `Milk withheld through ${endDate}` : 'No milk withdrawal'}
            </Text>
          </View>
          <Field label="Cost" value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0" />
          <Btn title="Save treatment" onPress={save} />
        </Card>
      )}

      <Muted>Long-press a record to delete it.</Muted>
      {data?.records.map((h) => (
        <Card key={h.id} onLongPress={() => confirmDelete(h.id)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '600', flex: 1 }}>{data.tag.get(h.cow_id) ?? `#${h.cow_id}`} - {h.diagnosis}</Text>
            {h.withdrawal_end_date && h.withdrawal_end_date >= today && <Badge text="withdrawal" />}
          </Row>
          <Muted>{h.treatment_date} - {h.medication ?? 'no medication'} - {formatETB(h.cost)}</Muted>
          {h.withdrawal_end_date && <Muted>Withdrawal ends {h.withdrawal_end_date}</Muted>}
        </Card>
      ))}
    </Screen>
  );
}
