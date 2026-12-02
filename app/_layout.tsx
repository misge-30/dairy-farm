import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { initDatabase } from '../src/db/database';
import { LanguageProvider } from '../src/context/LanguageContext';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initDatabase()
      .then(() => setReady(true))
      .catch((e) => console.error('DB init failed', e));
  }, []);

  if (!ready) return null;

  return (
    <>
      <LanguageProvider>
        <StatusBar style="dark" />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="cow/[id]" options={{ title: 'Cow details' }} />
        </Stack>
      </LanguageProvider>
    </>
  );
}
