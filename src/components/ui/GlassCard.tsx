import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { PropsWithChildren } from 'react';
import { Card } from './Card';
export function GlassCard({
  children,
  style,
  contentStyle,
  padding = 16,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  padding?: number;
  intensity?: number;
}>) {
  return (
    <Card style={[{ padding: 0 }, style]}>
      <View style={[{ padding }, contentStyle]}>{children}</View>
    </Card>
  );
}
