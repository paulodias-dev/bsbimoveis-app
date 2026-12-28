import { View } from 'react-native';
import { Text } from './Kit';
import { colors, typeScale } from '@/theme/tokens';
export function PageHeader({
  title,
  eyebrow,
  description,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      {eyebrow ? (
        <Text
          style={{
            color: colors.brand,
            fontSize: 12,
            fontWeight: '800',
            letterSpacing: 0.3,
            textTransform: 'uppercase',
          }}
        >
          {eyebrow}
        </Text>
      ) : null}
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
