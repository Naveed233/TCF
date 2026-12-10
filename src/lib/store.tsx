import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { AppState as RNAppState, Platform } from 'react-native';

import { initialState, migrate, reducer, type Action, type AppState } from './state';

// V2 has its own key: it never reads or overwrites V1 progress.
const STORAGE_KEY = 'parleo-v2:state';
const SAVE_DELAY_MS = 600;

type Store = { state: AppState; dispatch: (action: Action) => void; ready: boolean };
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (!cancelled && json) dispatch({ type: 'hydrate', state: migrate(JSON.parse(json)) });
      })
      .catch((err) => console.warn('Could not load saved progress', err))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced autosave (drafts, progress). Only after the first load, so we never overwrite saved data with defaults.
  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch((err) => console.warn('Autosave failed', err));
    }, SAVE_DELAY_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state, ready]);

  // Save right away when the tab is closed or the app goes to the background,
  // so a change made just before is not lost to the debounce.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  useEffect(() => {
    if (!ready) return;
    const flush = () => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current)).catch(() => undefined);
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('pagehide', flush);
      return () => window.removeEventListener('pagehide', flush);
    }
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s !== 'active') flush();
    });
    return () => sub.remove();
  }, [ready]);

  return <StoreContext.Provider value={{ state, dispatch, ready }}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
