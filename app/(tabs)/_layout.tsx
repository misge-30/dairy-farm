import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import { Btn, Chips, Muted } from '../../src/components/ui';
import { LANGUAGE_OPTIONS } from '../../src/constants/i18n';
import { colors } from '../../src/constants/theme';
import { useLanguage } from '../../src/context/LanguageContext';
import { exportBackup, pickBackupFile, restoreBackup } from '../../src/db/backup';

export default function TabsLayout() {
  const { language, setLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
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
  const openScreen = (path: '/' | '/cows' | '/milk' | '/finances') => {
    setMenuOpen(false);
    router.replace(path);
  };
  const headerLeft = () => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open navigation menu"
      hitSlop={10}
      onPress={() => setMenuOpen(true)}
      style={s.menuButton}
    >
      <Text style={s.menuIcon}>☰</Text>
    </Pressable>
  );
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
          headerLeft,
          headerRight,
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          tabBarStyle: { display: 'none' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('dashboard'), tabBarLabel: t('dashboard'), tabBarIcon: () => <Text style={s.tabIcon}>🏠</Text> }} />
        <Tabs.Screen name="cows" options={{ title: t('herd'), tabBarLabel: t('herd'), tabBarIcon: () => <Text style={s.tabIcon}>🐄</Text> }} />
        <Tabs.Screen name="milk" options={{ title: t('logMilk'), tabBarLabel: t('logMilk'), tabBarIcon: () => <Text style={s.tabIcon}>🥛</Text> }} />
        <Tabs.Screen name="finances" options={{ title: t('finance'), tabBarLabel: t('finance'), tabBarIcon: () => <Text style={s.tabIcon}>💰</Text> }} />
        <Tabs.Screen name="breeding" options={{ href: null }} />
        <Tabs.Screen name="health" options={{ href: null }} />
        <Tabs.Screen name="farm-report" options={{ href: null, title: t('farmReports') }} />
      </Tabs>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <View style={s.menuOverlay}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} style={s.menuScrim} onPress={() => setMenuOpen(false)} />
          <View style={s.drawer}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{t('dairyFarm')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={10} onPress={() => setMenuOpen(false)}>
                <Text style={s.close}>×</Text>
              </Pressable>
            </View>
            <MenuItem icon="🏠" title={t('dashboard')} onPress={() => openScreen('/')} />
            <MenuItem icon="🐄" title={t('herd')} onPress={() => openScreen('/cows')} />
            <MenuItem icon="🥛" title={t('logMilk')} onPress={() => openScreen('/milk')} />
            <MenuItem icon="💰" title={t('finance')} onPress={() => openScreen('/finances')} />
          </View>
        </View>
      </Modal>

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

function MenuItem({ icon, title, onPress }: { icon: string; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.menuItem}>
      <Text style={s.menuItemIcon}>{icon}</Text>
      <Text numberOfLines={2} style={s.menuItemText}>{title}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  menuButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 8, marginRight: 8 },
  menuIcon: { fontSize: 24, color: colors.text },
  gearButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  gear: { fontSize: 23 },
  tabIcon: { fontSize: 19 },
  menuOverlay: { flex: 1, flexDirection: 'row', backgroundColor: 'rgba(17,24,39,0.36)' },
  menuScrim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  drawer: { width: 300, maxWidth: '84%', height: '100%', padding: 16, paddingTop: 28, backgroundColor: colors.bg, borderTopRightRadius: 20, borderBottomRightRadius: 20 },
  menuItem: { minHeight: 58, paddingHorizontal: 12, marginTop: 8, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuItemIcon: { fontSize: 21 },
  menuItemText: { color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.36)', justifyContent: 'center', padding: 20 },
  panel: { padding: 16, backgroundColor: colors.bg, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 12 },
  close: { fontSize: 30, lineHeight: 32, color: colors.text },
  busy: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 8 },
});
