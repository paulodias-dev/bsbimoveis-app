import { Stack } from 'expo-router';
import { PanelHeader } from '@/features/panel/PanelChrome';
import { colors } from '@/theme/tokens';
export default function PanelLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <PanelHeader />,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
