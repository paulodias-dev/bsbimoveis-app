import { useAuth } from '@/features/auth/AuthProvider';
import { DashboardScreen } from '@/features/panel/DashboardScreen';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { router } from 'expo-router';
export default function UserPanel() {
  const { isAuthenticated, isBootstrapping, user } = useAuth();
  if (isBootstrapping)
    return (
      <Screen>
        <StateView title="Validando sessão…" loading />
      </Screen>
    );
  if (!isAuthenticated || !user)
    return (
      <Screen>
        <StateView
          title="Acesse seu painel"
          description="Entre para gerenciar seus anúncios e favoritos."
          actionLabel="Entrar"
          onAction={() =>
            router.push({ pathname: '/entrar', params: { returnTo: '/area-do-usuario' } })
          }
        />
      </Screen>
    );
  return <DashboardScreen key={user.id} />;
}
