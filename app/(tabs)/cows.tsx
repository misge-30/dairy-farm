import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Badge, Card, Chips, Muted, Row, StatusBadge } from '../../src/components/ui';
import { CowFormModal } from '../../src/components/CowFormModal';
import { useLoad } from '../../src/hooks/useLoad';
import { cows, healthRecords } from '../../src/db/database';
import { toISODate } from '../../src/utils/dates';
import { colors, statusColors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';

type HerdFilter = 'all' | 'lactating' | 'dry' | 'heifer_calf';

export default function HerdScreen() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HerdFilter>('all');
  const [showForm, setShowForm] = useState(false);
  const [data, reload] = useLoad(async () => {
    const [all, withdrawals] = await Promise.all([
      cows.getAll(),
      healthRecords.getActiveWithdrawals(toISODate()),
    ]);
    return { all, withheld: new Set(withdrawals.map((row) => row.cow_id)) };
  });

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return (data?.all ?? []).filter((cow) => {
      if (filter === 'heifer_calf' && !['heifer', 'calf'].includes(cow.status)) return false;
      if (filter !== 'all' && filter !== 'heifer_calf' && cow.status !== filter) return false;
      return !normalized || `${cow.tag_number} ${cow.name ?? ''} ${cow.breed ?? ''}`.toLocaleLowerCase().includes(normalized);
    });
  }, [data, filter, query]);

  const filters: { value: HerdFilter; label: string }[] = [
    { value: 'all', label: t('all') },
    { value: 'lactating', label: t('lactating') },
    { value: 'dry', label: t('dry') },
    { value: 'heifer_calf', label: t('heiferCalf') },
  ];

  return (
    <SafeAreaView style={s.screen} edges={['left', 'right', 'bottom']}>
      <View style={s.toolbar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('searchCow')}
          placeholderTextColor={colors.muted}
          autoCorrect={false}
          style={s.search}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={t('addCow')} style={s.addButton} onPress={() => setShowForm(true)}>
          <Text style={s.addIcon}>＋</Text>
        </Pressable>
      </View>
      <Chips value={filter} options={filters} onChange={setFilter} />
      <FlatList
        data={filtered}
        keyExtractor={(cow) => String(cow.id)}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Card><Muted>{data ? t('noCowsFound') : t('loading')}</Muted></Card>}
        renderItem={({ item: cow }) => (
          <Card onPress={() => router.push(`/cow/${cow.id}`)} style={s.cowCard}>
            <Row style={s.cowTop}>
              <Text style={s.tag}>{cow.tag_number}</Text>
              <Row style={s.badges}>
                {data?.withheld.has(cow.id) && <Badge text={t('withhold')} color={colors.danger} />}
                <StatusBadge text={['lactating', 'dry', 'heifer', 'calf'].includes(cow.status) ? t(cow.status as 'lactating' | 'dry' | 'heifer' | 'calf') : cow.status} color={statusColors[cow.status]} />
              </Row>
            </Row>
            <Text style={s.name}>{cow.name || t('unnamed')}</Text>
            <Muted>{cow.breed || t('breedUnknown')}</Muted>
          </Card>
        )}
      />
      <CowFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSaved={(id) => { setShowForm(false); reload(); router.push(`/cow/${id}`); }}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 12 },
  toolbar: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  search: { flex: 1, minHeight: 50, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, color: colors.text, fontSize: 16 },
  addButton: { width: 50, height: 50, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  addIcon: { color: '#fff', fontSize: 27, lineHeight: 30, fontWeight: '700' },
  list: { paddingTop: 4, paddingBottom: 28 },
  cowCard: { marginBottom: 12 },
  cowTop: { justifyContent: 'space-between', alignItems: 'flex-start' },
  badges: { flexShrink: 1, justifyContent: 'flex-end' },
  tag: { color: colors.text, fontSize: 18, fontWeight: '800', flexShrink: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600', marginTop: 5, marginBottom: 2 },
});
