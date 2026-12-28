import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Kit';
import { colors } from '@/theme/tokens';
import { panelRouteTitle } from './navigation';
export function PanelHeader() {
  const path = usePathname();
  const account = ['perfil', 'seguranca', 'assinatura', 'indique-ganhe'].some((v) =>
    path.endsWith('/' + v),
  );
  return (
    <SafeAreaView edges={['top']} style={{ backgroundColor: 'white' }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 8,
          borderBottomWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={{ padding: 12 }}
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace(account ? '/conta' : '/area-do-usuario')
          }
        >
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            textAlign: 'center',
            fontWeight: '700',
            fontSize: 17,
            marginRight: 48,
          }}
        >
          {panelRouteTitle(path)}
        </Text>
      </View>
    </SafeAreaView>
  );
}
