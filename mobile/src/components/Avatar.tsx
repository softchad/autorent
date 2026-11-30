import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';

type Props = {
  // Kliento inicialai, pvz. „JP“.
  initials: string;
  // Viso apskritimo skersmuo kartu su žiedu.
  size: number;
  // Spalvoto žiedo storis.
  ring?: number;
};

// Kliento avataras: inicialai tamsiame apskritime su mėlynai oranžiniu žiedu (kaip paskyros ekrane).
// Tik dekoracija – kliento vardą ekrano skaitytuvui pasako tėvinis elementas.
export function Avatar({ initials, size, ring = Math.max(2, Math.round(size / 26)) }: Readonly<Props>) {
  return (
    <LinearGradient
      colors={[colors.primary, colors.brand, colors.accent]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.ring, { width: size, height: size, padding: ring }]}
      testID="avatar"
    >
      <View style={styles.inner} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={[styles.text, { fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.44) }]}>{initials}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  ring: { borderRadius: radius.pill },
  inner: { flex: 1, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bold, color: colors.text, letterSpacing: 0.5 },
});
