export type ResultView = 'list' | 'grid';
export const viewPreferenceKey = 'bsb:discovery:result-view:v1';
export function parseResultView(value: unknown): ResultView {
  return value === 'grid' ? 'grid' : 'list';
}
export function gridLayout(width: number) {
  const available = Math.max(0, Math.min(width, 960) - 24);
  const gap = 10;
  const columns = Math.max(1, Math.min(4, Math.floor((available + gap) / 145)));
  return {
    columns,
    gap,
    cardWidth: (available - gap * (columns - 1)) / columns,
  };
}
