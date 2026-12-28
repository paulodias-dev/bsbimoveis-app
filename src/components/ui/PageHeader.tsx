import { View } from 'react-native';
import { Text } from './Kit';
import { colors } from '@/theme/tokens';
export function PageHeader({
  title,
  description,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, letterSpacing: -0.8, fontWeight: '800' }}
      >
        {title}
      </Text>
      {description && (
        <Text style={{ color: colors.textMuted, fontSize: 14, lineHeight: 21 }}>
          {description}
        </Text>
      )}
    </View>
  );
}
