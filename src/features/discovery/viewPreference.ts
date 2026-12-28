import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { useEffect } from 'react';

import { parseResultView, viewPreferenceKey, type ResultView } from './viewLayout';

export const useResultView = create<{ mode: ResultView }>(() => ({
  mode: 'list',
}));
let revision = 0;
export function setResultView(mode: ResultView) {
  revision++;
  useResultView.setState({ mode });
  void AsyncStorage.setItem(viewPreferenceKey, mode).catch(() => undefined);
}
export function useLoadResultView() {
  useEffect(() => {
    let active = true;
    const initial = revision;
    void AsyncStorage.getItem(viewPreferenceKey)
      .then((value) => {
        if (active && initial === revision)
          useResultView.setState({ mode: parseResultView(value) });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
}
