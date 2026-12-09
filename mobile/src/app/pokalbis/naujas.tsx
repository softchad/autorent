import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { fetchReservation } from '@/api/reservations';
import type { SupportConversationDetail } from '@/api/types';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { useAsync } from '@/hooks/useAsync';
import { parsePositiveId } from '@/features/support/supportLogic';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequireCustomer } from '@/auth/RequireCustomer';
import { useAuthNavigation } from '@/auth/useAuthNavigation';
import { Screen } from '@/components/Screen';
import { NewConversationForm } from '@/features/support/NewConversationForm';
import { lt } from '@/i18n/lt';

export default function NewConversationScreen() {
  const router = useRouter();
  const { rezervacija } = useLocalSearchParams<{ rezervacija?: string | string[] }>();
  const reservationId = parsePositiveId(rezervacija);
  const onCreated = (conversation: SupportConversationDetail) =>
    router.replace({ pathname: '/pokalbis/[id]', params: { id: String(conversation.pokalbio_id) } });
  const { goLogin, goRegister } = useAuthNavigation();

  return (
    <Screen testID="screen-new-conversation">
      <Stack.Screen options={{ title: lt.support.newTitle }} />
      <RequireAuth onLogin={goLogin} onRegister={goRegister}>
        {/* Forma montuojama tik žinant klientą ir raktuojama jo ID. */}
        <RequireCustomer>
          {reservationId !== null ? (
            <ReservationConversation key={reservationId} id={reservationId} onCreated={onCreated} />
          ) : rezervacija === undefined ? (
            <NewConversationForm onCreated={onCreated} />
          ) : <ErrorView message={lt.reservationDetail.invalid} />}
        </RequireCustomer>
      </RequireAuth>
    </Screen>
  );
}

function ReservationConversation({ id, onCreated }: {
  id: number; onCreated: (conversation: SupportConversationDetail) => void;
}) {
  const { status, data, reload } = useAsync((signal) => fetchReservation(id, signal), [id]);
  if (status === 'loading') return <LoadingView />;
  if (!data || data.rezervacijos_id !== id) {
    return <ErrorView message={lt.support.reservationUnavailable} onRetry={reload} />;
  }
  return <NewConversationForm reservation={data} onCreated={onCreated} />;
}
