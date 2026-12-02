import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Screen, Title, Card, Btn, Muted, Chips, CowPicker, DateField, Field } from '../../src/components/ui';
import { useLoad } from '../../src/hooks/useLoad';
import { BreedingEventType, breedingEvents, cows } from '../../src/db/database';
import { EVENT_LABEL, EVENT_OPTIONS } from '../../src/constants/breeding';
import { aiSchedule, isValidDate, toISODate } from '../../src/utils/dates';
import { colors } from '../../src/constants/theme';

export default function BreedingScreen() {
  const [show, setShow] = useState(false);
  const [cowId, setCowId] = useState<number | null>(null);
  const [type, setType] = useState<BreedingEventType>('insemination');
  const [eventDate, setEventDate] = useState(toISODate());
  const [nextCheck, setNextCheck] = useState('');
  const [serviceFee, setServiceFee] = useState('');

  const [data, reload] = useLoad(async () => {
    const [events, active, all] = await Promise.all([breedingEvents.getAll(), cows.getActive(), cows.getAll()]);
    return { events, active, tag: new Map(all.map((c) => [c.id, c.tag_number])) };
  });

  const isAI = type === 'insemination';
  const preview = isAI && isValidDate(eventDate) ? aiSchedule(eventDate) : null;

  const save = async () => {
    if (!cowId) return Alert.alert('Pick a cow');
    if (!isValidDate(eventDate)) return Alert.alert('Event date must be YYYY-MM-DD');
    if (!isAI && nextCheck && !isValidDate(nextCheck)) return Alert.alert('Next check date must be YYYY-MM-DD');
    const fee = serviceFee ? Number(serviceFee.replace(',', '.')) : 0;
    if (!Number.isFinite(fee) || fee < 0) return Alert.alert('Service fee must be a valid amount');

    // For AI / Mating the three dates are calculated and stored automatically by the database layer.
    await breedingEvents.create({
      cow_id: cowId,
      event_type: type,
      event_date: eventDate,
      next_check_date: isAI ? null : nextCheck || null,
      dry_off_date: null,
      expected_calving_date: null,
      service_fee: fee,
    });

    // Keep the cow's status in step with what just happened.
    let note = '';
    if (type === 'dry_off') { await cows.update(cowId, { status: 'dry' }); note = 'Her status was set to Dry.'; }
    if (type === 'calving') { await cows.update(cowId, { status: 'lactating' }); note = 'Her status was set to Lactating.'; }

    setShow(false);
    setNextCheck('');
    setServiceFee('');
    await reload();
    if (isAI && preview) {
      Alert.alert(
        'AI / Mating saved',
        `Heat check: ${preview.next_check_date}\nDry-off: ${preview.dry_off_date}\nExpected calving: ${preview.expected_calving_date}`,
      );
    } else if (note) {
      Alert.alert('Saved', note);
    }
  };

  const confirmDelete = (id: number) =>
    Alert.alert('Delete this event?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await breedingEvents.remove(id); reload(); } },
    ]);

  return (
    <Screen>
      <Title>Breeding</Title>
      <Btn title={show ? 'Close form' : '+ Add event'} kind={show ? 'secondary' : 'primary'} onPress={() => setShow(!show)} />

      {show && (
        <Card>
          <CowPicker label="Cow" cows={data?.active ?? []} value={cowId} onChange={setCowId} />
          <Chips label="Event type" options={EVENT_OPTIONS} value={type} onChange={setType} />
          <DateField label="Event date" value={eventDate} onChangeText={setEventDate} />
          {isAI && <Field label="AI / service fee (ETB)" value={serviceFee} onChangeText={setServiceFee} keyboardType="decimal-pad" placeholder="0" />}

          {isAI ? (
            <View style={{ backgroundColor: '#e8f5e9', borderRadius: 10, padding: 12, marginBottom: 8 }}>
              <Text style={{ fontWeight: '700', color: colors.primaryDark, marginBottom: 6 }}>Calculated automatically</Text>
              {preview ? (
                <>
                  <Text style={{ color: colors.text }}>Heat check (+21 days): {preview.next_check_date}</Text>
                  <Text style={{ color: colors.text }}>Dry-off (+223 days): {preview.dry_off_date}</Text>
                  <Text style={{ color: colors.text }}>Expected calving (+283 days): {preview.expected_calving_date}</Text>
                </>
              ) : (
                <Muted>Enter a valid date to see the schedule.</Muted>
              )}
            </View>
          ) : (
            <DateField label="Next check date (optional)" value={nextCheck} onChangeText={setNextCheck} />
          )}

          {type === 'dry_off' && <Muted>Saving will set this cow&apos;s status to Dry.</Muted>}
          {type === 'calving' && <Muted>Saving will set this cow&apos;s status to Lactating.</Muted>}
          <Btn title="Save event" onPress={save} />
        </Card>
      )}

      <Muted>Long-press an event to delete it.</Muted>
      {data?.events.map((e) => (
        <Card key={e.id} onLongPress={() => confirmDelete(e.id)}>
          <Text style={{ fontWeight: '600' }}>
            {data.tag.get(e.cow_id) ?? `#${e.cow_id}`} - {EVENT_LABEL[e.event_type]} - {e.event_date}
          </Text>
          {e.next_check_date && <Muted>Next check: {e.next_check_date}</Muted>}
          {e.dry_off_date && <Muted>Dry off: {e.dry_off_date}</Muted>}
          {e.expected_calving_date && <Muted>Expected calving: {e.expected_calving_date}</Muted>}
        </Card>
      ))}
    </Screen>
  );
}
