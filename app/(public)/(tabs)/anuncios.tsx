import { router } from 'expo-router';
import { useAuth } from '@/features/auth/AuthProvider';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Brand } from '@/components/ui/Kit';
import { PageHeader } from '@/components/ui/PageHeader';
import { StateView } from '@/components/ui/StateView';
import { Portfolio } from '@/features/properties/PortfolioScreen';
export default function Ads() {
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  if (isBootstrapping)
    return (
      <Screen>
        <StateView loading title="Carregando anúncios…" />
      </Screen>
    );
  if (isAuthenticated && user) return <Portfolio key={user.id} />;
  return (
    <Screen>
      <Brand />
      <PageHeader
        title="Meus anúncios"
        description="Publique seu imóvel e acompanhe os contatos recebidos."
      />
      <Button
        label="Entrar"
        onPress={() => router.push({ pathname: '/entrar', params: { returnTo: '/anuncios' } })}
      />
      <Button
        variant="secondary"
        label="Criar conta"
        onPress={() =>
          router.push({ pathname: '/cadastro', params: { returnTo: '/painel/imoveis/novo' } })
        }
      />
    </Screen>
  );
}
