import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Text } from '@/components/ui/Kit';
import { Alert } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { apiClient } from '@/services/apiClient';
import { useScope } from '@/features/discovery/queries';
import { PixPaymentResult } from '@/features/subscription/PixPaymentResult';
import type { PaymentResponse } from '@/features/subscription/subscriptionService';
import { statusLabels, terminal, validateOrder } from './model';
import { useRefreshCommerce } from './queries';

type Props = {
  orderId: number;
  property?: number;
  payment?: PaymentResponse;
  onClose: () => void;
};
export function TrackOrder({ orderId, property, payment, onClose }: Props) {
  const owner = useScope(),
    refresh = useRefreshCommerce();
  const done = useRef(false);
  const order = useQuery({
    queryKey: ['commerce-order', owner, property, orderId],
    enabled: !!owner,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<{
        data: {
          id: number;
          property_id?: number;
          status: string;
          amount: number | string;
          pix?: PaymentResponse['pix'];
        };
      }>((property ? '/me/property-feature-orders/' : '/orders/') + orderId, { signal });
      validateOrder(data, orderId, property);
      return data;
    },
    retry: 1,
    refetchInterval: (q) =>
      q.state.dataUpdateCount + q.state.errorUpdateCount < 18 &&
      !terminal(q.state.data?.status ?? '')
        ? 10000
        : false,
  });
  const status = order.data?.status ?? payment?.status ?? '';
  const finished = terminal(status);
  useEffect(() => {
    if (finished && !done.current) {
      done.current = true;
      void refresh();
    }
  }, [finished, refresh]);
  const pix = order.data?.pix ?? payment?.pix;
  return (
    <Card style={{ gap: 12 }}>
      <Text style={{ fontWeight: '800' }}>
        Pedido #{orderId} · {statusLabels[status] ?? (status || 'Consultando…')}
      </Text>
      {order.isError && (
        <Text>
          Não foi possível confirmar o estado atual. Consulte novamente antes de pagar.
        </Text>
      )}
      {!finished && !order.isError && status === 'pending' && pix && (
        <PixPaymentResult
          payment={{
            order_id: orderId,
            status,
            pix,
            payment_method: 'pix',
            gateway_id: null,
            amount: Number(order.data?.amount ?? payment?.amount),
          }}
          onFeedback={(message) => Alert.alert(message)}
        />
      )}
      <Button
        label="Consultar pagamento"
        variant="secondary"
        loading={order.isFetching}
        onPress={() => void order.refetch()}
      />
      {finished && <Button label="Concluir" onPress={onClose} />}
    </Card>
  );
}
