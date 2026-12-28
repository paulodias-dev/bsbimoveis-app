import { feedback } from './Kit';
import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Text } from '@/components/ui/Kit';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius, spacing } from '@/theme/tokens';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  loading = false,
  variant = 'primary',
  disabled,
  icon,
  style,
  ...props
}: ButtonProps) {
  const pathname = usePathname();
  const isPanel = pathname.startsWith('/painel');
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isPanel && styles.panelBase,
        isPanel && variant === 'primary' && styles.panelPrimary,
        isPanel && variant === 'secondary' && styles.panelSecondary,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
      onPress={(event) => {
        feedback();
        props.onPress?.(event);
      }}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.brand : colors.white} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.label,
              variant === 'secondary' && styles.secondaryLabel,
              isPanel && styles.panelLabel,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  primary: {
    backgroundColor: colors.brand,
  },
  secondary: {
    backgroundColor: colors.brandSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.brand,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  panelBase: {
    minHeight: 48,
    borderRadius: 14,
  },
  panelPrimary: {},
  panelSecondary: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.52,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  panelLabel: {
    fontSize: 13,
    fontWeight: '900',
  },
  secondaryLabel: {
    color: colors.brandDark,
  },
});
