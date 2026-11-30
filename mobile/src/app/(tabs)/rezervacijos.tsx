import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequireCustomer } from '@/auth/RequireCustomer';
import { useAuthNavigation } from '@/auth/useAuthNavigation';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AccountAvatarButton } from '@/features/account/AccountAvatarButton';
import { ReservationsView } from '@/features/reservations/ReservationsView';
import { lt } from '@/i18n/lt';

export default function ReservationsTab() {
  const router = useRouter();
  const { goLogin, goRegister } = useAuthNavigation();
  const [refreshKey, setRefreshKey] = useState(0);
  useFocusEffect(useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []));

  return (
    <Screen scroll={false} padded={false} topInset grid testID="screen-reservations">
      <RequireAuth message={lt.reservations.signedOutMessage} onLogin={goLogin} onRegister={goRegister}>
        <ScreenHeader title={lt.reservations.title} right={<AccountAvatarButton />} />
        <RequireCustomer>
          <ReservationsView
            refreshKey={refreshKey}
            onOpen={(reservation) => router.push({ pathname: '/rezervacija/[id]', params: { id: String(reservation.rezervacijos_id) } })}
            onBrowse={() => router.navigate('/')}
          />
        </RequireCustomer>
      </RequireAuth>
    </Screen>
  );
}
