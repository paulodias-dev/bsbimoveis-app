import { View } from 'react-native';
import { Text } from './Kit';
import { colors, typeScale } from '@/theme/tokens';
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
        style={{ fontSize: typeScale.page, letterSpacing: -0.3, fontWeight: '700' }}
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
