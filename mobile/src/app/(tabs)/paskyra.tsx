import { useAccountKey } from '@/auth/accountKey';
import { RequireAuth } from '@/auth/RequireAuth';
import { useAuthNavigation } from '@/auth/useAuthNavigation';
import { Screen } from '@/components/Screen';
import { AccountView } from '@/features/account/AccountView';
import { lt } from '@/i18n/lt';

// Rezervacijos ir žinutės turi savo skirtukus, todėl paskyroje rodomi tik kliento duomenys.
export default function AccountTab() {
  const { goLogin, goRegister } = useAuthNavigation();
  const accountKey = useAccountKey();

  return (
    <Screen scroll={false} padded={false} topInset grid testID="screen-account">
      <RequireAuth message={lt.account.signedOutMessage} onLogin={goLogin} onRegister={goRegister}>
        <AccountView key={accountKey} />
      </RequireAuth>
    </Screen>
  );
}
