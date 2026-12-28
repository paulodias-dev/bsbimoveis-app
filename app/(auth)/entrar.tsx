import { Brand } from '@/components/ui/Kit';
import { useLocalSearchParams } from 'expo-router';
import { PasswordField } from '@/components/ui/PasswordField';
import { zodResolver } from '@hookform/resolvers/zod';
import { backOrHome } from '@/navigation/publicNavigation';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from '@/components/ui/Kit';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { GoogleAuthSessionButton } from '@/features/auth/GoogleAuthSessionButton';
import {
  getGoogleAuthNotice,
  isGoogleAuthAvailable,
  isGoogleAuthSessionMode,
  isGoogleNativeMode,
} from '@/features/auth/googleAuthConfig';
import { requestGoogleAccessToken } from '@/features/auth/googleSignIn';
import { colors, spacing } from '@/theme/tokens';
import { getErrorMessage } from '@/utils/format';

const schema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(6, 'Informe sua senha.'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginScreen() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const { login, socialLogin } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const googleEnabled = isGoogleAuthAvailable();
  const googleNotice = getGoogleAuthNotice();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      await login(values.email, values.password);
    } catch (error) {
      setMessage(getErrorMessage(error, 'Não foi possível entrar na conta.'));
    }
  });

  async function completeGoogleLogin(accessToken: string) {
    try {
      await socialLogin('google', accessToken);
    } catch (error) {
      setMessage(getErrorMessage(error, 'Não foi possível entrar com Google.'));
    }
  }

  async function handleGoogleLogin() {
    if (!googleEnabled || !isGoogleNativeMode()) {
      setMessage(googleNotice || 'O login com Google nao esta disponivel agora.');
      return;
    }

    setIsGoogleSubmitting(true);
    setMessage(null);

    try {
      const accessToken = await requestGoogleAccessToken();
      await completeGoogleLogin(accessToken);
    } catch (error) {
      setMessage(getErrorMessage(error, 'Não foi possível entrar com Google.'));
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  return (
    <Screen>
      <Brand />
      <PageHeader
        eyebrow="Painel do anunciante"
        title="Entre na sua conta"
        description="Acesse seus favoritos e anúncios."
      />

      <Card>
        <View style={styles.form}>
          {googleEnabled && (
            <>
              {isGoogleAuthSessionMode() ? (
                <GoogleAuthSessionButton
                  disabled={isSubmitting || isGoogleSubmitting}
                  loading={isGoogleSubmitting}
                  onAccessToken={completeGoogleLogin}
                  onLoadingChange={setIsGoogleSubmitting}
                  onMessageChange={setMessage}
                />
              ) : (
                <Button
                  label={isGoogleSubmitting ? 'Conectando ao Google...' : 'Entrar com Google'}
                  variant="secondary"
                  disabled={isSubmitting || isGoogleSubmitting}
                  loading={isGoogleSubmitting}
                  onPress={() => void handleGoogleLogin()}
                />
              )}

              <Text style={styles.divider}>ou continue com e-mail</Text>
            </>
          )}
          {__DEV__ && googleNotice ? (
            <Text style={styles.configurationNotice}>{googleNotice}</Text>
          ) : null}

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="E-mail"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordField
                label="Senha"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                returnKeyType="go"
                onSubmitEditing={() => {
                  if (!isGoogleSubmitting && !isSubmitting) void submit();
                }}
                autoComplete="current-password"
                error={errors.password?.message}
              />
            )}
          />

          {message ? <Text style={styles.error}>{message}</Text> : null}

          <Button
            label={isSubmitting ? 'Entrando...' : 'Entrar'}
            loading={isSubmitting}
            disabled={isGoogleSubmitting}
            onPress={() => void submit()}
          />

          <Button
            label="Esqueci minha senha"
            variant="secondary"
            onPress={() => router.push('/recuperar-senha')}
          />
        </View>
      </Card>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Ainda não tem conta?</Text>
        <Button
          label="Criar conta"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/cadastro',
              params: { returnTo: returnTo ?? '/area-do-usuario' },
            })
          }
        />
      </View>
      <Button
        label="Continuar como visitante"
        variant="secondary"
        onPress={() => backOrHome(router)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  divider: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  configurationNotice: {
    color: colors.warning,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    gap: spacing.md,
  },
  footerText: {
    color: colors.textMuted,
    textAlign: 'center',
  },
});
