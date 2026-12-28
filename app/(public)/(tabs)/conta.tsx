import { useState } from 'react';
import { Platform, Switch } from 'react-native';
import {
  Row,
  Brand,
  Sheet,
  useFeedbackPreference,
  setFeedbackEnabled,
} from '@/components/ui/Kit';
import { Terms } from '@/features/auth/Terms';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Kit';
import { Image, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useAuth } from '@/features/auth/AuthProvider';
import { resolveAvatarUrl } from '@/features/profile/profileService';
import { colors, spacing } from '@/theme/tokens';

function Help() {
  const [open, show] = useState(false);
  const enabled = useFeedbackPreference((s) => s.enabled);
  return (
    <>
      <Row label="Ajuda e preferências" icon="help-circle-outline" onPress={() => show(true)} />
      {open && (
        <Sheet title="Ajuda e preferências" close={() => show(false)}>
          {Platform.OS !== 'web' && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ flex: 1 }}>Vibração ao tocar</Text>
              <Switch
                accessibilityLabel="Vibração ao tocar"
                value={enabled}
                onValueChange={setFeedbackEnabled}
              />
            </View>
          )}
          <Text style={{ fontWeight: '700' }}>Como acompanhar uma busca?</Text>
          <Text>
            Entre na sua conta e salve a busca na lista de imóveis. A busca fica neste aparelho
            e pode ser substituída por outra.
          </Text>
          <Text style={{ fontWeight: '700' }}>Como receber alertas de preço?</Text>
          <Text>
            Abra um imóvel, toque em Alerta de preço e confirme o e-mail para os avisos.
          </Text>
          <Text style={{ fontWeight: '700' }}>Onde vejo quem se interessou?</Text>
          <Text>
            Entre em Meus anúncios e abra Contatos para consultar as mensagens recebidas.
          </Text>
        </Sheet>
      )}
    </>
  );
}
export default function AccountScreen() {
  const { user, isAuthenticated, isBootstrapping, logout, sessionWarning, retrySession } =
    useAuth();

  if (isBootstrapping) {
    return (
      <Screen>
        <StateView title="Validando sua sessão..." loading />
      </Screen>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Screen>
        <Brand />
        <PageHeader
          eyebrow="Conta"
          title="Sua conta"
          description="Acesse sua assinatura, favoritos e painel do anunciante."
        />
        {sessionWarning && (
          <Card style={{ gap: 10 }}>
            <Text accessibilityRole="alert">{sessionWarning}</Text>
            <Button label="Tentar recuperar sessão" onPress={retrySession} />
            <Button
              label="Esquecer sessão salva"
              variant="secondary"
              onPress={() => void logout()}
            />
          </Card>
        )}
        <View style={styles.actions}>
          <Button label="Entrar" onPress={() => router.push('/entrar')} />
          <Button
            label="Criar conta"
            variant="secondary"
            onPress={() => router.push('/cadastro')}
          />
        </View>
        <Help />
        <Terms />
      </Screen>
    );
  }

  const avatarUrl = resolveAvatarUrl(user.avatar_path);

  return (
    <Screen>
      <PageHeader
        eyebrow="Sua conta"
        title={`Olá, ${user.name.split(/\s+/)[0] || user.name}`}
        description="Gerencie sua conta e seus benefícios."
      />

      {sessionWarning && <Text accessibilityRole="alert">{sessionWarning}</Text>}
      <Card>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {user.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((item) => item[0]?.toUpperCase())
                  .join('')}
              </Text>
            )}
          </View>
          <View style={styles.profileText}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>
        </View>
      </Card>

      <Card style={{ padding: 5, gap: 0 }}>
        <Row
          icon="person-outline"
          label="Meu perfil"
          onPress={() => router.push('/painel/perfil')}
        />
        <Row
          icon="shield-checkmark-outline"
          label="Segurança e exclusão de conta"
          onPress={() => router.push('/painel/seguranca')}
        />
      </Card>
      <Text style={{ fontWeight: '700', fontSize: 18 }}>Planos e benefícios</Text>
      <Card style={{ padding: 5, gap: 0 }}>
        <Row
          icon="card-outline"
          label="Assinatura e pagamentos"
          onPress={() => router.push('/painel/assinatura')}
        />
        <Row
          icon="gift-outline"
          label="Indicações e créditos"
          onPress={() => router.push('/painel/indique-ganhe')}
        />
      </Card>
      <Text style={{ fontWeight: '700', fontSize: 18 }}>Privacidade</Text>
      <Help />
      <Terms />
      <Row
        icon="log-out-outline"
        label="Sair da conta"
        tone="danger"
        onPress={() => void logout()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: colors.brandDark, fontSize: 18, fontWeight: '900' },
  profileText: { flex: 1, gap: spacing.xs },
  name: { color: colors.text, fontSize: 18, fontWeight: '900' },
  email: { color: colors.textMuted, fontSize: 14 },
});
