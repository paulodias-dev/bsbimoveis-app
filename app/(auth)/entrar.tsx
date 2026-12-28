import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthDivider, AuthFooter, AuthLink, AuthMessage, AuthShell } from '@/components/ui/Auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import {
  getGoogleAuthNotice,
  isGoogleAuthAvailable,
  isGoogleAuthSessionMode,
  isGoogleNativeMode,
} from '@/features/auth/googleAuthConfig';
import { GoogleAuthSessionButton } from '@/features/auth/GoogleAuthSessionButton';
import { getGoogleAuthErrorMessage } from '@/features/auth/authMessages';
import { requestGoogleAccessToken } from '@/features/auth/googleSignIn';
import { useAuth } from '@/features/auth/AuthProvider';
import { backOrHome } from '@/navigation/publicNavigation';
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
      const nextMessage = getGoogleAuthErrorMessage(error);
      if (nextMessage) setMessage(nextMessage);
    }
  }

  async function handleGoogleLogin() {
    if (!googleEnabled || !isGoogleNativeMode()) {
      setMessage('O login com Google não está disponível nesta versão do app.');
      return;
    }

    setIsGoogleSubmitting(true);
    setMessage(null);

    try {
      const accessToken = await requestGoogleAccessToken();
      await completeGoogleLogin(accessToken);
    } catch (error) {
      const nextMessage = getGoogleAuthErrorMessage(error);
      if (nextMessage) setMessage(nextMessage);
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Painel do anunciante"
      title="Entre na sua conta"
      description="Acesse seus favoritos e anúncios."
    >
      <Card style={styles.card}>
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
                  icon={<Ionicons name="logo-google" size={18} color={colors.brandDark} />}
                  disabled={isSubmitting || isGoogleSubmitting}
                  loading={isGoogleSubmitting}
                  onPress={() => void handleGoogleLogin()}
                />
              )}
              <AuthDivider />
            </>
          )}

          {__DEV__ && googleNotice ? <AuthMessage message={googleNotice} tone="info" /> : null}
          <AuthMessage message={message} />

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
                returnKeyType="next"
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
                labelAccessory={
                  <AuthLink
                    compact
                    label="Esqueci a senha"
                    onPress={() =>
                      router.push({
                        pathname: '/recuperar-senha',
                        params: { returnTo: returnTo ?? '/area-do-usuario' },
                      })
                    }
                  />
                }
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

          <Button
            label={isSubmitting ? 'Entrando...' : 'Entrar'}
            loading={isSubmitting}
            disabled={isGoogleSubmitting}
            onPress={() => void submit()}
          />
        </View>
      </Card>

      <AuthFooter
        prompt="Ainda não tem conta?"
        label="Criar conta"
        onPress={() =>
          router.push({
            pathname: '/cadastro',
            params: { returnTo: returnTo ?? '/area-do-usuario' },
          })
        }
      />
      <View style={styles.visitor}>
        <AuthLink label="Continuar como visitante" onPress={() => backOrHome(router)} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
  },
  form: {
    gap: spacing.lg,
  },
  visitor: {
    alignItems: 'center',
  },
});
