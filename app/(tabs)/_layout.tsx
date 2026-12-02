import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Btn, Chips, Muted } from '../../src/components/ui';
import { LANGUAGE_OPTIONS } from '../../src/constants/i18n';
import { colors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';
import { exportBackup, pickBackupFile, restoreBackup } from '../../src/db/backup';

export default function TabsLayout() {
  const { language, setLanguage, t } = useLanguage();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const restore = async () => {
    try {
      const backup = await pickBackupFile();
      if (!backup) return;
      Alert.alert(
        'Restore backup?',
        `This replaces the current farm data with the backup from ${backup.exported_at.slice(0, 10)}.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              setBusy(true);
              try {
                await restoreBackup(backup);
                Alert.alert('Restore complete', 'Farm data was restored.');
              } catch (error) {
                Alert.alert('Restore failed', String(error));
              } finally {
                setBusy(false);
              }
            },
          },
        ],
      );
    } catch (error) {
      Alert.alert('Could not read backup', String(error));
    }
  };

  const openSettings = () => setSettingsOpen(true);
  const headerRight = () => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('settings')}
      hitSlop={10}
      onPress={openSettings}
      style={s.gearButton}
    >
      <Text style={s.gear}>⚙️</Text>
    </Pressable>
  );

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerTitleAlign: 'left',
          headerRight,
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 62, paddingTop: 5, paddingBottom: 6 },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('dashboard'), tabBarLabel: t('dashboard'), tabBarIcon: () => <Text style={s.tabIcon}>🏠</Text> }} />
        <Tabs.Screen name="cows" options={{ title: t('herd'), tabBarLabel: t('herd'), tabBarIcon: () => <Text style={s.tabIcon}>🐄</Text> }} />
        <Tabs.Screen name="milk" options={{ title: t('logMilk'), tabBarLabel: t('logMilk'), tabBarIcon: () => <Text style={s.tabIcon}>🥛</Text> }} />
        <Tabs.Screen name="finances" options={{ title: t('finance'), tabBarLabel: t('finance'), tabBarIcon: () => <Text style={s.tabIcon}>💰</Text> }} />
        <Tabs.Screen name="breeding" options={{ href: null }} />
        <Tabs.Screen name="health" options={{ href: null }} />
      </Tabs>

      <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
        <View style={s.backdrop}>
          <View style={s.panel}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('settings')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={10} onPress={() => setSettingsOpen(false)}>
                <Text style={s.close}>×</Text>
              </Pressable>
            </View>
            <Chips label={t('languageName')} options={LANGUAGE_OPTIONS} value={language} onChange={setLanguage} />
            <Btn title="Export backup (JSON)" kind="secondary" onPress={() => {
              setBusy(true);
              exportBackup().catch((error) => Alert.alert('Export failed', String(error))).finally(() => setBusy(false));
            }} />
            <Btn title="Restore from backup" kind="secondary" onPress={() => void restore()} />
            {busy && <View style={s.busy}><ActivityIndicator color={colors.primary} /><Muted>Working...</Muted></View>}
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  gearButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  gear: { fontSize: 23 },
  tabIcon: { fontSize: 19 },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.36)', justifyContent: 'center', padding: 20 },
  panel: { padding: 16, backgroundColor: colors.bg, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 12 },
  close: { fontSize: 30, lineHeight: 32, color: colors.text },
  busy: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 8 },
});
