import { usePathname } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme/tokens';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
}

export function Screen({
  children,
  scroll = true,
  header,
  footer,
  contentStyle,
  scrollProps,
}: ScreenProps) {
  const pathname = usePathname();
  const isPanel = pathname.startsWith('/painel');
  const edges: Edge[] = isPanel
    ? ['left', 'right', 'bottom']
    : pathname.startsWith('/imoveis/')
      ? ['top', 'bottom', 'left', 'right']
      : ['/entrar', '/cadastro', '/recuperar-senha', '/comparar'].includes(pathname)
        ? ['bottom', 'left', 'right']
        : ['top', 'left', 'right'];

  const content = (
    <View
      style={[
        styles.content,
        !scroll && { flex: 1 },
        isPanel && styles.panelContent,
        contentStyle,
      ]}
    >
      {header}
      {children}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, isPanel && styles.panelSafeArea]} edges={edges}>
      {scroll ? (
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          {...scrollProps}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
      {footer && (
        <View
          style={{
            padding: 12,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: 'white',
            width: '100%',
            maxWidth: 960,
            alignSelf: 'center',
          }}
        >
          {footer}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  panelSafeArea: {
    backgroundColor: 'transparent',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  panelContent: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
});
