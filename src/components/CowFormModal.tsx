import { useEffect, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chips, CowPicker, DateField, Field } from './ui';
import { Cow, CowStatus, cows } from '../db/database';
import { isValidDate } from '../utils/dates';
import { colors } from '../constants/theme';

const STATUSES: { value: CowStatus; label: string }[] = [
  { value: 'lactating', label: 'Lactating' },
  { value: 'dry', label: 'Dry' },
  { value: 'heifer', label: 'Heifer' },
  { value: 'calf', label: 'Calf' },
  { value: 'sold', label: 'Sold' },
  { value: 'deceased', label: 'Deceased' },
];

type Props = {
  visible: boolean;
  /** Pass a cow to edit it; omit/null to add a new one. */
  cow?: Cow | null;
  onClose: () => void;
  onSaved: (id: number) => void;
};

export function CowFormModal({ visible, cow, onClose, onSaved }: Props) {
  if (!visible) return null;
  return (
    <CowFormModalContent
      key={cow?.id ?? 'new'}
      cow={cow}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function CowFormModalContent({ cow, onClose, onSaved }: Omit<Props, 'visible'>) {
  const editing = !!cow;
  const [tag, setTag] = useState(cow?.tag_number ?? '');
  const [name, setName] = useState(cow?.name ?? '');
  const [breed, setBreed] = useState(cow?.breed ?? '');
  const [dob, setDob] = useState(cow?.dob ?? '');
  const [status, setStatus] = useState<CowStatus>(cow?.status ?? 'lactating');
  const [sireId, setSireId] = useState<number | null>(cow?.sire_id ?? null);
  const [damId, setDamId] = useState<number | null>(cow?.dam_id ?? null);
  const [others, setOthers] = useState<Cow[]>([]);

  useEffect(() => {
    let cancelled = false;
    cows.getAll().then((all) => {
      if (!cancelled) setOthers(all.filter((candidate) => candidate.id !== cow?.id));
    });
    return () => { cancelled = true; };
  }, [cow?.id]);

  const save = async () => {
    if (!tag.trim()) return Alert.alert('Tag number is required');
    if (dob && !isValidDate(dob)) return Alert.alert('Date of birth must be YYYY-MM-DD');
    const payload = {
      tag_number: tag.trim(),
      name: name.trim() || null,
      breed: breed.trim() || null,
      dob: dob || null,
      status,
      sire_id: sireId,
      dam_id: damId,
    };
    try {
      let id: number;
      if (cow) {
        await cows.update(cow.id, payload);
        id = cow.id;
      } else {
        id = await cows.create(payload);
      }
      onSaved(id);
    } catch (e: any) {
      const msg = String(e?.message ?? e);
      Alert.alert('Could not save', msg.includes('UNIQUE') ? 'A cow with this tag number already exists.' : msg);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.root}>
        <View style={s.header}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={s.cancel}>Cancel</Text></Pressable>
          <Text style={s.title}>{editing ? 'Edit cow' : 'Add cow'}</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={s.save}>Save</Text></Pressable>
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Field label="Tag ID *" value={tag} onChangeText={setTag} autoCapitalize="characters" />
            <Field label="Name" value={name} onChangeText={setName} />
            <Field label="Breed" value={breed} onChangeText={setBreed} placeholder="Holstein, Jersey, ..." />
            <DateField label="Date of birth" value={dob} onChangeText={setDob} />
            <Chips label="Status" options={STATUSES} value={status} onChange={setStatus} />
            <CowPicker label="Sire (father)" cows={others} value={sireId} onChange={setSireId} allowNone />
            <CowPicker label="Dam (mother)" cows={others} value={damId} onChange={setDamId} allowNone />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: '#fff',
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  cancel: { fontSize: 16, color: colors.muted },
  save: { fontSize: 16, fontWeight: '700', color: colors.primary },
});
