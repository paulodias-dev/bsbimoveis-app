import { View, type StyleProp, type ViewStyle } from 'react-native';
import type { PropsWithChildren } from 'react';
import { colors } from '@/theme/tokens';
export function Card({ style, children }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return (
    <View
      style={[
        {
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: 'white',
          borderRadius: 18,
          gap: 10,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
