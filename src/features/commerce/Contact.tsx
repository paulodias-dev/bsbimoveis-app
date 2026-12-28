import { Sheet, Row } from '@/components/ui/Kit';
import { useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, Linking, View, Switch } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { apiClient } from '@/services/apiClient';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { colors } from '@/theme/tokens';
import { leadPayload, alertPayload, whatsapp } from './model';

export function Contact({
  id,
  title,
  advertiser,
  alertOnly = false,
}: {
  id: number;
  title: string;
  advertiser: number;
  alertOnly?: boolean;
}) {
  const { user } = useAuth();
  const [mode, setMode] = useState<'leads' | 'price-alerts' | null>(null);
  const [name, setName] = useState(user?.name ?? ''),
    [phone, setPhone] = useState(''),
    [email, setEmail] = useState(user?.email ?? '');
  const [message, setMessage] = useState(
    'Olá! Tenho interesse no imóvel ' + title + '. Podemos conversar?',
  );
  const [consent, setConsent] = useState(false);
  const lead = mode === 'leads';
  const send = useMutation({
    mutationFn: async () => {
      if (!mode) throw new Error('Selecione uma opção.');
      const body = lead
        ? leadPayload(name, phone, message)
        : alertPayload(name, email, consent);
      return apiClient.post<{ message: string; whatsapp_url?: string }>(
        '/properties/' + id + '/' + mode,
        body,
        { auth: !!user },
      );
    },
  });
  function choose(next: typeof mode) {
    send.reset();
    setConsent(false);
    setMode(next === mode ? null : next);
  }
  if (user?.id === advertiser) return null;
  const link = whatsapp(send.data?.whatsapp_url);
  return (
    <View style={{ gap: 10 }}>
      {alertOnly ? (
        <Row
          icon="notifications-outline"
          label="Alerta de preço"
          onPress={() => choose('price-alerts')}
        />
      ) : (
        <Button label="Falar com anunciante" onPress={() => choose('leads')} />
      )}
      {mode && (
        <Sheet
          title={lead ? 'Falar com anunciante' : 'Alerta de preço'}
          close={() => {
            if (!send.isPending) choose(null);
          }}
        >
          <View style={{ gap: 14, paddingHorizontal: 8 }}>
            <Text numberOfLines={2} style={{ color: colors.textMuted }}>
              {title}
            </Text>
            {send.isSuccess ? (
              <>
                <Text accessibilityLiveRegion="polite">{send.data.message}</Text>
                {link && (
                  <Button
                    label="Continuar no WhatsApp"
                    onPress={() =>
                      void Linking.openURL(link).catch(() =>
                        Alert.alert('Não foi possível abrir o WhatsApp.'),
                      )
                    }
                  />
                )}
              </>
            ) : (
              <>
                <TextField label="Nome" value={name} maxLength={120} onChangeText={setName} />
                {lead ? (
                  <>
                    <TextField
                      label="WhatsApp com DDD"
                      keyboardType="phone-pad"
                      value={phone}
                      maxLength={20}
                      onChangeText={setPhone}
                    />
                    <TextField
                      label="Mensagem"
                      multiline
                      value={message}
                      maxLength={3000}
                      onChangeText={setMessage}
                    />
                    <Text>Seu nome, telefone e mensagem serão enviados ao anunciante.</Text>
                  </>
                ) : (
                  <>
                    <TextField
                      label="E-mail"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      maxLength={254}
                      value={email}
                      onChangeText={setEmail}
                    />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Switch
                        accessibilityLabel="Autorizar alertas de preço"
                        value={consent}
                        onValueChange={setConsent}
                      />
                      <Text style={{ flex: 1 }}>
                        Quero receber avisos de alteração de preço deste imóvel.
                      </Text>
                    </View>
                  </>
                )}
                {send.error && (
                  <Text style={{ color: colors.danger }}>{send.error.message}</Text>
                )}
                <Button
                  label={lead ? 'Enviar mensagem' : 'Ativar alerta'}
                  disabled={!lead && !consent}
                  loading={send.isPending}
                  onPress={() => send.mutate()}
                />
              </>
            )}
            <Button
              label="Fechar"
              variant="secondary"
              disabled={send.isPending}
              onPress={() => choose(null)}
            />
          </View>
        </Sheet>
      )}
    </View>
  );
}
