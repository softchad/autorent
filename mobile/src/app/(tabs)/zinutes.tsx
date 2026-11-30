import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequireCustomer } from '@/auth/RequireCustomer';
import { useAuthNavigation } from '@/auth/useAuthNavigation';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AccountAvatarButton } from '@/features/account/AccountAvatarButton';
import { InboxView } from '@/features/support/InboxView';
import { lt } from '@/i18n/lt';

export default function MessagesTab() {
  const router = useRouter();
  const { goLogin, goRegister } = useAuthNavigation();
  const [refreshKey, setRefreshKey] = useState(0);
  const focused = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focused.current) setRefreshKey((key) => key + 1);
    focused.current = true;
  }, []));

  return (
    <Screen scroll={false} padded={false} topInset grid testID="screen-messages">
      <RequireAuth message={lt.support.signedOutMessage} onLogin={goLogin} onRegister={goRegister}>
        <ScreenHeader
          title={lt.tabs.messages}
          subtitle={lt.support.service}
          right={<AccountAvatarButton />}
        />
        <RequireCustomer>
          <InboxView
            refreshKey={refreshKey}
            onOpen={(conversation) => router.push({ pathname: '/pokalbis/[id]', params: { id: String(conversation.pokalbio_id) } })}
            onNew={() => router.push('/pokalbis/naujas')}
          />
        </RequireCustomer>
      </RequireAuth>
    </Screen>
  );
}

