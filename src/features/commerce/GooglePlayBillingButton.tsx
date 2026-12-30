import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text } from '@/components/ui/Kit';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/tokens';
import { apiClient } from '@/services/apiClient';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { useIAP, type Purchase } from 'expo-iap';

interface GooglePlayBillingButtonProps {
  productId: string;
  accountId: number;
  endpoint: string;
  body?: Record<string, unknown>;
  label: string;
  disabled?: boolean;
  onSuccess?: () => void | Promise<void>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : 'Não foi possível concluir a compra no Google Play.';
}

async function obfuscatedAccountId(accountId: number): Promise<string> {
  return digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    `bsbimoveis:google-play:user:${accountId}`,
  );
}

export function GooglePlayBillingButton({
  productId,
  accountId,
  endpoint,
  body,
  label,
  disabled = false,
  onSuccess,
}: GooglePlayBillingButtonProps) {
  const [busy, setBusy] = useState<'requesting' | 'processing' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const processingToken = useRef<string | null>(null);
  const handlePurchaseRef = useRef<(purchase: Purchase) => void>(() => undefined);
  const {
    connected,
    products,
    fetchProducts,
    requestPurchase,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: (purchase: Purchase) => {
      void handlePurchaseRef.current(purchase);
    },
    onPurchaseError: (error) => {
      setBusy(null);
      setMessage(errorMessage(error));
    },
    onError: (error) => {
      setMessage(errorMessage(error));
    },
  });

  const productAvailable = useMemo(
    () => products.some((product) => product.id === productId),
    [productId, products],
  );

  useEffect(() => {
    if (!connected) return;
    void fetchProducts({ skus: [productId], type: 'in-app' });
  }, [connected, fetchProducts, productId]);

  const handlePurchase = useCallback(
    async (purchase: Purchase) => {
      if (purchase.productId !== productId) return;

      if (purchase.purchaseState === 'pending') {
        setMessage('A compra está pendente no Google Play. Aguarde a confirmação.');
        return;
      }

      if (purchase.purchaseState !== 'purchased') {
        setMessage('O Google Play não confirmou esta compra.');
        return;
      }

      const purchaseToken = purchase.purchaseToken;
      if (!purchaseToken) {
        setMessage('O Google Play não forneceu o token da compra.');
        return;
      }

      if (processingToken.current === purchaseToken) return;
      processingToken.current = purchaseToken;
      setBusy('processing');
      setMessage('Validando a compra com segurança...');

      try {
        await apiClient.post(endpoint, {
          ...body,
          product_id: productId,
          purchase_token: purchaseToken,
        });

        await finishTransaction({ purchase, isConsumable: true });
        setMessage('Compra confirmada. Seu benefício já está disponível.');

        try {
          await onSuccess?.();
        } catch {
          // A compra já foi confirmada; a atualização visual pode ser repetida pela tela.
        }
      } catch (error) {
        setMessage(errorMessage(error));
      } finally {
        processingToken.current = null;
        setBusy(null);
      }
    },
    [body, endpoint, finishTransaction, onSuccess, productId],
  );

  useEffect(() => {
    handlePurchaseRef.current = handlePurchase;
  }, [handlePurchase]);

  const handlePress = useCallback(async () => {
    setMessage(null);

    if (!connected) {
      setMessage('Conectando ao Google Play. Tente novamente em instantes.');
      return;
    }

    if (!productAvailable) {
      setMessage('Este produto ainda não está disponível no Google Play.');
      return;
    }

    try {
      setBusy('requesting');
      const account = await obfuscatedAccountId(accountId);
      await requestPurchase({
        request: {
          google: {
            skus: [productId],
            obfuscatedAccountId: account,
          },
        },
        type: 'in-app',
      });
    } catch (error) {
      setMessage(errorMessage(error));
      setBusy(null);
    }
  }, [accountId, connected, productAvailable, productId, requestPurchase]);

  const buttonLabel = !connected
    ? 'Conectando ao Google Play...'
    : !productAvailable
      ? 'Produto indisponível no Google Play'
      : label;

  return (
    <>
      <Button
        label={buttonLabel}
        onPress={() => void handlePress()}
        disabled={disabled || busy !== null || !connected || !productAvailable}
        loading={busy !== null}
      />
      {message ? (
        <Card style={{ borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>{message}</Text>
        </Card>
      ) : null}
    </>
  );
}
