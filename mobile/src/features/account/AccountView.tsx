import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { lt } from '@/i18n/lt';
import { colors, radius, spacing, typography } from '@/theme';
import { formatDateLong } from '@/utils/format';
import { ProfileForm } from './ProfileForm';

// Pirmosios vardo ir pavardės raidės apskritime vietoje nuotraukos (nuotraukų programėlė nerenka).
export function initials(firstName: string, lastName: string): string {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase();
}

type IconName = ComponentProps<typeof Ionicons>['name'];

// Viena duomenų eilutė: piktograma, pavadinimas ir reikšmė; ekrano skaitytuvui skaitoma kartu.
function Row({ icon, label, value, last = false }: Readonly<{ icon: IconName; label: string; value: string; last?: boolean }>) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} accessible={false} />
      </View>
      <View style={styles.rowTexts}>
        <Text style={typography.label}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

type ProfileLoad = 'idle' | 'loading' | 'failed';

// Paskyros ekranas „Mano paskyra“: didelis avataras su vardu, kliento duomenų kortelė ir atsijungimas.
// Rezervacijos ir žinutės turi savo skirtukus apatinėje juostoje, todėl čia nedubliuojamos.
export function AccountView() {
  const { customer, signOut, refreshCustomer } = useAuth();

  const mountedRef = useRef(true);
  useEffect(
    () => () => {
      mountedRef.current = false;
    },
    [],
  );

  // Atkūrus sesiją AuthContext profilį užklausia fone ir jo nesėkmės nepraneša (customer lieka null).
  // Todėl, kai profilio nėra, šis ekranas užklausia pats ir rodo savo užklausos būseną.
  const [profileLoad, setProfileLoad] = useState<ProfileLoad>(customer ? 'idle' : 'loading');
  const profileBusyRef = useRef(false);
  const loadProfile = useCallback(async () => {
    if (profileBusyRef.current) {
      return;
    }
    profileBusyRef.current = true;
    setProfileLoad('loading');
    try {
      await refreshCustomer();
      if (mountedRef.current) setProfileLoad('idle');
    } catch {
      if (mountedRef.current) setProfileLoad('failed');
    } finally {
      profileBusyRef.current = false;
    }
  }, [refreshCustomer]);

  const hasCustomer = customer !== null && customer !== undefined;
  useEffect(() => {
    if (!hasCustomer) {
      void loadProfile();
    }
    // Tik atidarius ekraną; vėliau – mygtuku „Bandyti dar kartą“.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nepavykęs atsijungimas (pvz. nepavyko ištrinti tokeno) sesijos nekeičia, todėl rodoma klaida.
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const signingOutRef = useRef(false);
  async function handleSignOut() {
    if (signingOutRef.current) {
      return;
    }
    signingOutRef.current = true;
    setSigningOut(true);
    setLogoutError(null);
    try {
      await signOut();
    } catch {
      if (mountedRef.current) setLogoutError(lt.account.logoutFailed);
    } finally {
      signingOutRef.current = false;
      if (mountedRef.current) setSigningOut(false);
    }
  }

  const [editing, setEditing] = useState(false);
  let content;
  if (customer) {
    const memberSince = customer.registracijos_data ? formatDateLong(customer.registracijos_data.slice(0, 10)) : null;
    content = (
      <>
        {/* Profilio antraštė: didelis avataras su švytinčiu spalvotu žiedu ir vardas. */}
        <View style={styles.hero} testID="account-hero">
          <View style={styles.glow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
          <Avatar initials={initials(customer.vardas, customer.pavarde)} size={AVATAR + RING * 2} ring={RING} />
          <Text style={styles.name} accessibilityRole="header" testID="account-name">
            {customer.vardas} {customer.pavarde}
          </Text>
          <View style={styles.memberPill}>
            <Ionicons name="ribbon-outline" size={14} color={colors.primary} accessible={false} />
            <Text style={styles.memberText}>{lt.account.memberPill}</Text>
          </View>
        </View>

        <Card testID="account-profile">
          <Text style={styles.cardTitle}>{lt.account.profileTitle}</Text>
          <Row icon="mail-outline" label={lt.account.email} value={customer.el_pastas} />
          {editing ? <ProfileForm customer={customer} onClose={() => setEditing(false)} /> : (
            <>
              <Row icon="call-outline" label={lt.account.phone} value={customer.telefono_nr} last={!memberSince} />
              {memberSince ? <Row icon="calendar-outline" label={lt.account.memberSince} value={memberSince} last /> : null}
              <Button label={lt.account.edit} onPress={() => setEditing(true)} variant="secondary" icon="create-outline" />
            </>
          )}
        </Card>
      </>
    );
  } else if (profileLoad === 'loading') {
    content = <LoadingView />;
  } else {
    content = <ErrorView message={lt.account.profileUnavailable} onRetry={() => void loadProfile()} />;
  }

  return (
    <View style={styles.page}>
      <ScreenHeader title={lt.account.title} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {content}
        {logoutError ? (
          <Text style={styles.error} accessibilityRole="alert" testID="account-logout-error">
            {logoutError}
          </Text>
        ) : null}
        <View style={styles.spacer} />
        <Button
          label={lt.account.logout}
          accessibilityHint={lt.account.logoutHint}
          onPress={() => void handleSignOut()}
          loading={signingOut}
          variant="secondary"
          icon="log-out-outline"
          testID="account-logout"
        />
      </ScrollView>
    </View>
  );
}

const AVATAR = 104;
const RING = 4;
const GLOW = AVATAR + RING * 2 + 40;

const styles = StyleSheet.create({
  page: { flex: 1, paddingBottom: 72 + spacing.lg },
  body: { flexGrow: 1, paddingHorizontal: spacing.lg },
  // Atsijungimo mygtukas nustumiamas į apačią, tiesiai virš juostos.
  spacer: { flex: 1, minHeight: spacing.md },
  // Tarpas nuo antraštės: švytėjimas už avataro nesiekia „Mano paskyra“.
  hero: { alignItems: 'center', paddingTop: spacing.xxl + spacing.md, paddingBottom: spacing.xl },
  // Švelnus mėlynas švytėjimas už avataro.
  glow: {
    position: 'absolute',
    top: spacing.xxl + spacing.md - (GLOW - AVATAR - RING * 2) / 2,
    width: GLOW,
    height: GLOW,
    borderRadius: GLOW / 2,
    backgroundColor: colors.primarySoft,
    opacity: 0.35,
  },
  name: { ...typography.title, fontSize: 26, lineHeight: 32, marginTop: spacing.lg, textAlign: 'center' },
  memberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
  },
  memberText: { ...typography.caption, color: colors.primary },
  cardTitle: { ...typography.heading, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 2 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTexts: { flex: 1, gap: 2 },
  rowValue: { ...typography.bodyStrong },
  error: { ...typography.bodyStrong, color: colors.danger, marginVertical: spacing.md },
});
