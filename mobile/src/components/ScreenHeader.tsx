import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography } from '@/theme';

type Props = {
  title: string;
  // Neprivaloma eilutė po antrašte (pvz. „Klientų aptarnavimas“).
  subtitle?: string;
  // Neprivalomas elementas dešinėje (pvz. piktograma), tokio pat dydžio kaip katalogo paskyros mygtukas.
  right?: ReactNode;
};

// Skirtukų ekranų antraštė: tas pats dydis, šriftas ir tarpai kaip katalogo „Sveiki sugrįžę“.
export function ScreenHeader({ title, subtitle, right }: Readonly<Props>) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {right}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

// Eilutės aukštis lygus katalogo paskyros mygtukui (48), todėl antraštės visuose skirtukuose stovi toje pačioje vietoje.
export const SCREEN_HEADER_ROW = 48;

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: SCREEN_HEADER_ROW },
  title: { ...typography.screenTitle, flex: 1 },
  subtitle: { ...typography.caption, marginTop: spacing.xs },
});
