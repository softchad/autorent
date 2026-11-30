import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from '@/components/Avatar';
import { SCREEN_HEADER_ROW } from '@/components/ScreenHeader';
import { lt } from '@/i18n/lt';
import { initials } from './AccountView';

// Prisijungusio kliento avataras skirtukų antraštėse (viršuje dešinėje): paspaudus atidaroma paskyra.
// Kol profilis nežinomas, nerodomas.
export function AccountAvatarButton() {
  const router = useRouter();
  const { customer } = useAuth();
  if (!customer) {
    return null;
  }
  const name = `${customer.vardas} ${customer.pavarde}`;
  return (
    <Pressable
      onPress={() => router.navigate('/paskyra')}
      accessibilityRole="button"
      accessibilityLabel={lt.catalogue.accountSignedIn(name)}
      hitSlop={8}
      testID="header-account"
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Avatar initials={initials(customer.vardas, customer.pavarde)} size={SCREEN_HEADER_ROW} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
});
