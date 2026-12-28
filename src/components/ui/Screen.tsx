import { BlurTargetView } from 'expo-blur';
import { useScreenBlurTarget } from '@/navigation/TabSurface';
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
  underlayTabBar?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
}

export function Screen({
  children,
  scroll = true,
  underlayTabBar = false,
  header,
  footer,
  contentStyle,
  scrollProps,
}: ScreenProps) {
  const pathname = usePathname();
  const { ref, enabled, reserve } = useScreenBlurTarget();
  const Surface = enabled ? BlurTargetView : View;
  const isPanel = pathname.startsWith('/painel');
  const edges: Edge[] = isPanel
    ? ['left', 'right', 'bottom']
    : pathname.startsWith('/imoveis/')
      ? ['top', 'bottom', 'left', 'right']
      : ['/entrar', '/cadastro', '/recuperar-senha', '/comparar'].includes(pathname)
        ? ['bottom', 'left', 'right']
        : ['top', 'left', 'right'];
  const safeAreaReserve = !scroll && underlayTabBar ? 0 : reserve;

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
    <Surface ref={ref} style={{ flex: 1 }}>
      <SafeAreaView
        style={[
          styles.safeArea,
          isPanel && styles.panelSafeArea,
          !scroll && safeAreaReserve > 0 && { paddingBottom: safeAreaReserve },
        ]}
        edges={edges}
      >
        {scroll ? (
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            {...scrollProps}
            contentContainerStyle={[
              styles.scrollContent,
              scrollProps?.contentContainerStyle,
              reserve > 0 && { paddingBottom: reserve },
            ]}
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
    </Surface>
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
