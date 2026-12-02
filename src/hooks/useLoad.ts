import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** Runs `loader` every time the screen gains focus (and when deps change). */
export function useLoad<T>(loader: () => Promise<T>, refreshKey?: string) {
  const [data, setData] = useState<T | null>(null);
  const loaderRef = useRef(loader);
  const previousRefreshKey = useRef(refreshKey);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const reload = useCallback(async () => {
    try {
      setData(await loaderRef.current());
    } catch (e) {
      console.warn('useLoad error', e);
    }
  }, []);

  useEffect(() => {
    if (previousRefreshKey.current === refreshKey) return;
    previousRefreshKey.current = refreshKey;
    void reload();
  }, [refreshKey, reload]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return [data, reload] as const;
}
