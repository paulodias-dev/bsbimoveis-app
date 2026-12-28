import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthFooter, AuthMessage, AuthShell } from '@/components/ui/Auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordField } from '@/components/ui/PasswordField';
import { Text } from '@/components/ui/Kit';
import { TextField } from '@/components/ui/TextField';
import { Terms, useTerms } from '@/features/auth/Terms';
import { acceptedVersion } from '@/features/auth/account';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radius, spacing } from '@/theme/tokens';
import { getErrorMessage } from '@/utils/format';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Informe seu nome.'),
    email: z.string().trim().email('Informe um e-mail válido.'),
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
    passwordConfirmation: z.string(),
    referral_code: z
      .string()
      .trim()
      .refine(
        (v) => !v || /^[a-zA-Z0-9 _-]{3,32}$/.test(v),
        'Use de 3 a 32 caracteres válidos.',
      ),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não conferem.',
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterScreen() {
  const { registerAccount } = useAuth();
  const { referral_code, returnTo } = useLocalSearchParams<{
    referral_code?: string;
    returnTo?: string;
  }>();
  const terms = useTerms();
  const [accepted, setAccepted] = useState<number>();
  const [message, setMessage] = useState<string | null>(null);
  const [referralExpanded, setReferralExpanded] = useState(
    () => typeof referral_code === 'string' && referral_code.trim().length > 0,
  );
  const termsAccepted = acceptedVersion(terms.data?.version, accepted);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      passwordConfirmation: '',
      referral_code: typeof referral_code === 'string' ? referral_code : '',
    },
  });

  const submit = handleSubmit(async (values) => {
    if (!termsAccepted || !accepted) {
      setMessage('Aceite os Termos de Uso para continuar.');
      return;
    }

    setMessage(null);

    try {
      await registerAccount({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        terms_accepted: true,
        document_version: accepted,
        referral_code: values.referral_code || undefined,
      });
    } catch (error) {
      void terms.refetch();
      setMessage(getErrorMessage(error, 'Não foi possível criar sua conta.'));
    }
  });

  function goToLogin() {
    router.replace({
      pathname: '/entrar',
      params: { returnTo: returnTo ?? '/area-do-usuario' },
    });
  }

  return (
    <AuthShell
      eyebrow="Conta gratuita"
      title="Crie sua conta"
      description="Comece com os dados essenciais e complete seu perfil depois."
    >
      <Card style={styles.card}>
        <View style={styles.form}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextField
                label="Nome"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                error={errors.name?.message}
              />
            )}
          />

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
                hint="Mínimo de 8 caracteres."
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                autoComplete="new-password"
                returnKeyType="next"
                error={errors.password?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="passwordConfirmation"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordField
                label="Confirmar senha"
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                autoComplete="new-password"
                returnKeyType="done"
                error={errors.passwordConfirmation?.message}
              />
            )}
          />

          <View style={styles.referralSection}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                referralExpanded
                  ? 'Ocultar código de indicação'
                  : 'Tenho um código de indicação'
              }
              accessibilityState={{ expanded: referralExpanded }}
              onPress={() => setReferralExpanded((current) => !current)}
              style={styles.referralToggle}
            >
              <Text style={styles.referralToggleText}>
                {referralExpanded ? 'Ocultar código de indicação' : 'Tenho um código de indicação'}
              </Text>
            </Pressable>

            {referralExpanded ? (
              <Controller
                control={control}
                name="referral_code"
                render={({ field: { value, onBlur, onChange } }) => (
                  <TextField
                    label="Código de indicação (opcional)"
                    autoCorrect={false}
                    maxLength={32}
                    autoCapitalize="characters"
                    onChangeText={onChange}
                    value={value}
                    onBlur={onBlur}
                    error={errors.referral_code?.message}
                  />
                )}
              />
            ) : null}
          </View>

          <Terms />

          {terms.isError ? (
            <Button
              variant="secondary"
              label="Recarregar termos indisponíveis"
              onPress={() => void terms.refetch()}
            />
          ) : terms.isLoading ? (
            <Text style={styles.status}>Consultando a versão atual dos termos…</Text>
          ) : null}

          <Pressable
            disabled={!terms.data || terms.isError || terms.isFetching || isSubmitting}
            accessibilityRole="checkbox"
            accessibilityLabel="Li e concordo com os Termos de Uso"
            accessibilityState={{ checked: termsAccepted, disabled: !terms.data || terms.isError }}
            onPress={() => setAccepted(termsAccepted ? undefined : terms.data?.version)}
            style={styles.terms}
          >
            <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
              {termsAccepted ? <Text style={styles.check}>✓</Text> : null}
            </View>
            <Text style={styles.termsText}>
              Li e concordo com os Termos de Uso
              {terms.data ? ' · versão ' + terms.data.version : ''}.
            </Text>
          </Pressable>

          <AuthMessage message={message} />

          <Button
            label={isSubmitting ? 'Criando conta...' : 'Criar conta'}
            loading={isSubmitting}
            disabled={!termsAccepted || terms.isError || terms.isFetching}
            onPress={() => void submit()}
          />
        </View>
      </Card>

      <AuthFooter prompt="Já tenho uma conta?" label="Entrar" onPress={goToLogin} />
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
  referralSection: {
    gap: spacing.sm,
  },
  referralToggle: {
    minHeight: 36,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.xs,
  },
  referralToggleText: {
    color: colors.brandDark,
    fontSize: 13,
    fontWeight: '800',
  },
  terms: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: colors.brand,
    backgroundColor: colors.brand,
  },
  check: {
    color: colors.white,
    fontWeight: '900',
  },
  termsText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  status: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
});
