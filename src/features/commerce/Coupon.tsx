import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Text } from '@/components/ui/Kit';
import {} from 'react-native';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { apiClient } from '@/services/apiClient';
import { normalizeCoupon } from './model';
import { useWallet, useRefreshCommerce } from './queries';

export function Coupon() {
  const [code, setCode] = useState('');
  const wallet = useWallet(),
    refresh = useRefreshCommerce();
  const check = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post<{
          data: {
            valid: boolean;
            message: string;
            benefits_preview?: { target: string; label: string }[];
          };
        }>('/referrals/validate-code', { code }, { auth: false })
      ).data,
  });
  const apply = useMutation({
    mutationFn: () => apiClient.post<{ message: string }>('/referrals/apply-code', { code }),
    onSuccess: async () => {
      await refresh();
    },
  });
  const busy = apply.isPending || check.isPending;
  return (
    <Card style={{ gap: 10 }}>
      {wallet.data && (
        <Text>
          {wallet.data.featured_credits.balance} créditos de destaque ·{' '}
          {wallet.data.property_slots.bonus_slots} vagas extras
        </Text>
      )}
      <TextField
        label="Cupom de indicação"
        value={code}
        maxLength={64}
        editable={!busy}
        autoCapitalize="characters"
        onChangeText={(v) => {
          check.reset();
          apply.reset();
          setCode(normalizeCoupon(v));
        }}
      />
      {check.data && !apply.isSuccess && (
        <>
          <Text>{check.data.message}</Text>
          {check.data.benefits_preview
            ?.filter((b) => b.target === 'referred')
            .map((b, i) => (
              <Text key={i}>{b.label}</Text>
            ))}
        </>
      )}
      {(apply.error || check.error) && <Text>{(apply.error ?? check.error)?.message}</Text>}
      {apply.isSuccess ? (
        <Text>{apply.data.message}</Text>
      ) : check.data?.valid ? (
        <Button
          label="Aplicar cupom à minha conta"
          loading={busy}
          onPress={() => apply.mutate()}
        />
      ) : (
        <Button
          label="Validar cupom"
          disabled={!code}
          loading={busy}
          onPress={() => check.mutate()}
        />
      )}
    </Card>
  );
}
