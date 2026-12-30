import { typeScale } from '@/theme/tokens';
import { useMutation, useQuery } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Alert, Platform } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { StateView } from '@/components/ui/StateView';
import { useScope } from '@/features/discovery/queries';
import { getProperty } from '@/features/properties/propertyService';
import { owned, status } from '@/features/properties/portfolio';
import { useWallet, useRefreshCommerce } from '@/features/commerce/queries';
import { money, pendingOrder, retryKey } from '@/features/commerce/model';
import { TrackOrder } from '@/features/commerce/TrackOrder';
import type {
  PropertyFeatureHistoryResponse,
  PropertyFeatureOffersResponse,
  PropertyFeatureOrderResponse,
} from '@/features/commerce/rewards';
import type { Property } from '@/types/api';
import { apiClient } from '@/services/apiClient';
import { GooglePlayBillingButton } from '@/features/commerce/GooglePlayBillingButton';

export default function FeatureScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id),
    owner = useScope();
  const valid = !!owner && Number.isSafeInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ['owned-feature', owner, id],
    enabled: valid,
    queryFn: () => getProperty(id),
  });
  const p = query.data?.data;
  return (
    <Screen>
      {p && owner && owned(p, id, owner) ? (
        <Manage key={owner + '-' + id} p={p} owner={owner} />
      ) : (
        <StateView
          loading={query.isLoading}
          title={query.isLoading ? 'Carregando imóvel…' : 'Imóvel indisponível'}
          actionLabel={valid ? 'Repetir' : undefined}
          onAction={() => void query.refetch()}
        />
      )}
    </Screen>
  );
}
type Action =
  { type: 'credit' } | { type: 'pix'; offer: number } | { type: 'archive'; order: number };
function Manage({ p, owner }: { p: Property; owner: number }) {
  const [order, setOrder] = useState<number | null>(null);
  const wallet = useWallet(),
    refresh = useRefreshCommerce();
  const keys = useRef(new Map<string, string>());
  const base = '/me/properties/' + p.id + '/feature';
  const offers = useQuery({
    queryKey: ['feature-offers', owner],
    queryFn: () => apiClient.get<PropertyFeatureOffersResponse>('/me/property-feature-offers'),
  });
  const history = useQuery({
    queryKey: ['feature-history', owner, p.id],
    queryFn: () => apiClient.get<PropertyFeatureHistoryResponse>(base + '/history'),
  });
  const action = useMutation({
    mutationFn: async (a: Action) => {
      if (a.type === 'archive') {
        await apiClient.patch('/me/property-feature-orders/' + a.order + '/archive', {});
        if (order === a.order) setOrder(null);
        return;
      }
      const intent = a.type === 'credit' ? 'credit' : 'pix-' + a.offer;
      const key = retryKey(keys.current, intent, randomUUID);
      if (a.type === 'credit') {
        await apiClient.post(base, { idempotency_key: key }, { idempotencyKey: key });
        Alert.alert('Crédito aplicado ao imóvel.');
      } else {
        const { data } = await apiClient.post<PropertyFeatureOrderResponse>(
          base + '/payments/pix',
          { offer_id: a.offer, idempotency_key: key },
          { idempotencyKey: key },
        );
        setOrder(data.id);
      }
      keys.current.delete(intent);
    },
    onSuccess: async () => {
      await refresh();
    },
    onError: (e) => Alert.alert('Não foi possível concluir', e.message),
  });
  const confirm = (message: string, a: Action) =>
    Alert.alert('Confirmar ação', message, [
      { text: 'Cancelar' },
      { text: 'Confirmar', onPress: () => action.mutate(a) },
    ]);
  const rows = history.data?.data ?? [];
  const pending = pendingOrder(rows);
  const busy = action.isPending || history.isFetching || history.isError;
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Text style={{ fontSize: typeScale.section, fontWeight: '700' }}>{p.title}</Text>
        <Text>
          {p.is_featured
            ? 'Em destaque' +
              (p.featured_until
                ? ' até ' + new Date(p.featured_until).toLocaleDateString('pt-BR')
                : '')
            : 'Sem destaque ativo'}
        </Text>
        <Text>Créditos disponíveis · {wallet.data?.featured_credits.balance ?? '—'}</Text>
        <Button
          label="Atualizar dados"
          variant="secondary"
          disabled={action.isPending}
          onPress={() => void Promise.all([refresh(), offers.refetch()])}
        />
      </Card>
      {order && (
        <TrackOrder
          key={order}
          orderId={order}
          property={p.id}
          onClose={() => setOrder(null)}
        />
      )}
      {(offers.isError || wallet.isError || history.isError) && (
        <Text>Alguns dados estão indisponíveis. Atualize para tentar novamente.</Text>
      )}
      {status(p) !== 'approved' ? (
        <Text>Publique o imóvel para contratar destaque.</Text>
      ) : pending || order ? (
        <Text>Consulte o pedido no histórico antes de iniciar outra contratação.</Text>
      ) : (
        <>
          {(wallet.data?.featured_credits.balance ?? 0) > 0 && (
            <Button
              label="Usar um crédito"
              disabled={busy}
              onPress={() =>
                confirm('Consumir um crédito de destaque para este imóvel?', { type: 'credit' })
              }
            />
          )}
          {offers.data?.data
            .filter((o) => o.is_active)
            .map((o) => (
              <Card key={o.id} style={{ gap: 10 }}>
                <Text style={{ fontWeight: '800' }}>
                  {o.name} · {o.duration_days} dias
                </Text>
                {!!o.description && <Text>{o.description}</Text>}
                {Platform.OS === 'android' ? (
                  o.google_play_product_id ? (
                    <GooglePlayBillingButton
                      productId={o.google_play_product_id}
                      accountId={owner}
                      endpoint={base + '/payments/google-play'}
                      body={{ offer_id: o.id }}
                      label={'Comprar no Google Play · ' + money(o.price)}
                      disabled={busy}
                      onSuccess={async () => {
                        await Promise.all([refresh(), history.refetch()]);
                      }}
                    />
                  ) : (
                    <Text>Esta oferta ainda não está configurada para compras no Android.</Text>
                  )
                ) : (
                  <Button
                    label={'Gerar PIX · ' + money(o.price)}
                    disabled={busy}
                    onPress={() =>
                      confirm(
                        'Gerar PIX de ' +
                          money(o.price) +
                          ' por ' +
                          o.duration_days +
                          ' dias de destaque?',
                        { type: 'pix', offer: o.id },
                      )
                    }
                  />
                )}
              </Card>
            ))}
        </>
      )}
      <Text style={{ fontWeight: '800', fontSize: 18 }}>Histórico de destaques</Text>
      {history.isLoading ? (
        <Text>Carregando…</Text>
      ) : (
        history.isSuccess && !rows.length && <Text>Nenhum destaque registrado.</Text>
      )}
      {rows.map((r) => (
        <Card key={r.id} style={{ gap: 8 }}>
          <Text style={{ fontWeight: '700' }}>
            {r.offer_name || r.source_label} · {r.status_label}
          </Text>
          <Text>
            {r.occurred_at && new Date(r.occurred_at).toLocaleDateString('pt-BR')} ·{' '}
            {r.duration_days} dias {r.amount != null && money(r.amount)}
          </Text>
          {r.order_id != null && (
            <Button
              label={'Consultar pedido #' + r.order_id}
              disabled={busy}
              onPress={() => setOrder(r.order_id)}
            />
          )}
          {r.actions.can_archive && r.order_id != null && (
            <Button
              label="Arquivar"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                confirm(
                  'Ocultar pedido #' +
                    r.order_id +
                    ' do histórico? Arquivar não cancela o PIX.',
                  { type: 'archive', order: r.order_id! },
                )
              }
            />
          )}
        </Card>
      ))}
    </>
  );
}
