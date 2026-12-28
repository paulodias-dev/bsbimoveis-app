import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Brand, Text } from '@/components/ui/Kit';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { colors, radius, spacing } from '@/theme/tokens';

type AuthMessageTone = 'error' | 'success' | 'info';

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <Screen contentStyle={styles.screenContent}>
      <Brand />
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      {children}
    </Screen>
  );
}

export function AuthMessage({
  message,
  tone = 'error',
}: {
  message?: string | null;
  tone?: AuthMessageTone;
}) {
  if (!message) return null;

  const icon =
    tone === 'success'
      ? 'checkmark-circle-outline'
      : tone === 'info'
        ? 'information-circle-outline'
        : 'alert-circle-outline';
  const toneStyle =
    tone === 'success'
      ? styles.messageSuccess
      : tone === 'info'
        ? styles.messageInfo
        : styles.messageError;

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      style={[styles.message, toneStyle]}
    >
      <Ionicons name={icon} size={19} color={messageColor(tone)} />
      <Text style={[styles.messageText, { color: messageColor(tone) }]}>{message}</Text>
    </View>
  );
}

function messageColor(tone: AuthMessageTone) {
  if (tone === 'success') return colors.success;
  if (tone === 'info') return colors.brandDark;
  return colors.danger;
}

export function AuthDivider({ label = 'ou entre com e-mail' }: { label?: string }) {
  return (
    <View style={styles.divider} accessible accessibilityLabel={label}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerLabel}>{label}</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

export function AuthLink({
  label,
  onPress,
  compact = false,
  disabled = false,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  compact?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.link,
        compact && styles.compactLink,
        pressed && !disabled && styles.linkPressed,
        disabled && styles.linkDisabled,
      ]}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
}

export function AuthFooter({
  prompt,
  label,
  onPress,
}: {
  prompt: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.footer}>
      <Text style={styles.footerPrompt}>{prompt}</Text>
      <AuthLink label={label} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  message: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  messageError: {
    backgroundColor: '#FEF3F2',
    borderColor: '#FECACA',
  },
  messageSuccess: {
    backgroundColor: '#ECFDF3',
    borderColor: '#ABEFC6',
  },
  messageInfo: {
    backgroundColor: colors.brandSoft,
    borderColor: '#B7DEC9',
  },
  messageText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  compactLink: {
    minHeight: 32,
    paddingVertical: spacing.xs,
  },
  linkText: {
    color: colors.brandDark,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  linkPressed: {
    opacity: 0.65,
  },
  linkDisabled: {
    opacity: 0.45,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xs,
  },
  footerPrompt: {
    color: colors.textMuted,
    textAlign: 'center',
  },
});
