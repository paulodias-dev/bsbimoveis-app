import { useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, Linking, Pressable, StyleSheet } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { apiClient } from '@/services/apiClient';
import { env } from '@/config/env';
import { deletionPayload } from './account';
import { colors } from '@/theme/tokens';

export function DeleteRequest() {
  const [step, setStep] = useState<'closed' | 'edit' | 'confirm' | 'sent'>('closed');
  const [password, setPassword] = useState(''),
    [reason, setReason] = useState(''),
    [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  function reset() {
    setPassword('');
    setReason('');
    setMessage('');
    setStep('closed');
  }
  async function submit() {
    if (busy || step !== 'confirm') return;
    setBusy(true);
    try {
      const result = await apiClient.post<{
        message: string;
        data: { id: number; deadline_at: string };
      }>('/profile/deactivate', deletionPayload(reason, password));
      setReason('');
      setStep('sent');
      setMessage(
        result.message +
          ' Protocolo #' +
          result.data.id +
          ' · Prazo de análise até ' +
          new Date(result.data.deadline_at).toLocaleDateString('pt-BR') +
          '.',
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Não foi possível enviar o pedido.');
      setStep('edit');
    } finally {
      setPassword('');
      setBusy(false);
    }
  }

  function openPublicDeletionPage() {
    void Linking.openURL(env.accountDeletionUrl).catch(() =>
      Alert.alert('Não foi possível abrir a página de exclusão.'),
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Text style={{ fontSize: 17, fontWeight: '800' }}>Exclusão da conta</Text>
      <Text>O pedido será analisado pela equipe. A conta permanece ativa até a decisão.</Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Abrir página pública de exclusão de conta"
        onPress={openPublicDeletionPage}
        style={styles.publicLink}
      >
        <Text style={styles.publicLinkText}>Solicitar pela página pública</Text>
      </Pressable>
      {step === 'closed' ? (
        <Button
          label="Solicitar exclusão"
          variant="secondary"
          onPress={() => setStep('edit')}
        />
      ) : step === 'sent' ? (
        <Text selectable accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : (
        <>
          {step === 'edit' ? (
            <>
              <TextField
                label="Motivo"
                multiline
                maxLength={1000}
                value={reason}
                onChangeText={setReason}
              />
              <PasswordField
                label="Senha atual"
                value={password}
                onChangeText={setPassword}
                autoComplete="current-password"
              />
              {!!message && (
                <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                  {message}
                </Text>
              )}
              <Button
                label="Revisar pedido"
                variant="secondary"
                disabled={!reason.trim() || !password}
                onPress={() => setStep('confirm')}
              />
            </>
          ) : (
            <>
              <Text>Confirma o envio do pedido de exclusão da sua conta?</Text>
              <Text>Motivo · {reason.trim()}</Text>
              <Button
                label="Confirmar e enviar solicitação"
                variant="danger"
                loading={busy}
                onPress={() => void submit()}
              />
            </>
          )}
          <Button label="Cancelar" disabled={busy} variant="secondary" onPress={reset} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  publicLink: { minHeight: 36, justifyContent: 'center' },
  publicLinkText: { color: colors.brandDark, fontSize: 13, fontWeight: '800' },
});
