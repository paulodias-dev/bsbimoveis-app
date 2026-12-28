import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthLink, AuthMessage, AuthShell } from '@/components/ui/Auth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Kit';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, spacing } from '@/theme/tokens';
import { getErrorMessage } from '@/utils/format';

const schema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordScreen() {
  const { forgotPassword } = useAuth();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async (values) => {
    setMessage(null);
    setSuccess(false);

    try {
      const response = await forgotPassword(values.email);
      setSuccess(true);
      setMessage(response.message || 'Enviamos as instruções para o seu e-mail.');
    } catch (error) {
      setMessage(getErrorMessage(error, 'Não foi possível enviar as instruções agora.'));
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
      eyebrow="Recuperação"
      title="Esqueceu sua senha?"
      description="Informe seu e-mail para receber as instruções de recuperação."
    >
      {success ? (
        <Card style={styles.card}>
          <View style={styles.result}>
            <View style={styles.resultIcon}>
              <Ionicons name="mail-open-outline" size={26} color={colors.brand} />
            </View>
            <Text accessibilityRole="header" style={styles.resultTitle}>
              Confira seu e-mail
            </Text>
            <Text style={styles.resultText}>
              {message || 'Enviamos as instruções para o seu e-mail.'}
            </Text>
            <Button label="Voltar para entrar" onPress={goToLogin} />
            <AuthLink
              label="Enviar novamente"
              onPress={() => {
                setSuccess(false);
                setMessage(null);
              }}
            />
          </View>
        </Card>
      ) : (
        <Card style={styles.card}>
          <View style={styles.form}>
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
                  returnKeyType="send"
                  error={errors.email?.message}
                />
              )}
            />

            <AuthMessage message={message} />

            <Button
              label={isSubmitting ? 'Enviando...' : 'Enviar instruções'}
              loading={isSubmitting}
              onPress={() => void submit()}
            />
          </View>
        </Card>
      )}

      {!success ? (
        <View style={styles.backLink}>
          <AuthLink label="Voltar para entrar" onPress={goToLogin} />
        </View>
      ) : null}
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
  result: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  resultIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  resultText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  backLink: {
    alignItems: 'center',
  },
});
