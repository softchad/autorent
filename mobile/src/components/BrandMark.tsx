import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { colors, fonts } from '@/theme';

const LIGHTS = { sky: '#6FD6FF', white: '#FFFFFF' } as const;

const ROOF = 'M120 140 C160 80 190 40 250 28 C330 14 474 14 554 28 C614 40 644 80 684 140 C640 90 610 58 550 44 C474 30 330 30 254 44 C194 58 164 90 120 140 Z';
const HOOD = 'M15 197 C60 164 110 153 170 157 C260 163 320 189 402 189 C484 189 544 163 634 157 C694 153 744 164 789 197 C744 177 694 168 634 170 C544 177 484 216 402 216 C320 216 260 177 170 170 C110 168 60 177 15 197 Z';
const MIRROR = 'M5 120 C30 108 75 104 95 110 C102 113 108 130 111 142 C90 133 40 130 5 120 Z';
const LIGHT = 'M47 218 L235 257 C245 260 254 265 260 270 L118 268 C92 268 70 250 47 218 Z';
const FLIP = 'translate(804 0) scale(-1 1)';

type Props = { height?: number; light?: keyof typeof LIGHTS };

export function BrandMark({ height = 18, light = 'sky' }: Props) {
  const id = `brand${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const body = `url(#${id})`;
  const lamp = LIGHTS[light];
  return (
    <Svg width={(height * 804) / 284} height={height} viewBox="0 0 804 284" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="284" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#C9D0D6" />
        </LinearGradient>
      </Defs>
      <G opacity={0.35}>
        <Path d={LIGHT} fill={lamp} stroke={lamp} strokeWidth={22} strokeLinejoin="round" />
        <Path d={LIGHT} fill={lamp} stroke={lamp} strokeWidth={22} strokeLinejoin="round" transform={FLIP} />
      </G>
      <Path d={ROOF} fill={body} />
      <Path d={HOOD} fill={body} />
      <Path d={MIRROR} fill={body} />
      <Path d={MIRROR} fill={body} transform={FLIP} />
      <Path d={LIGHT} fill={lamp} />
      <Path d={LIGHT} fill={lamp} transform={FLIP} />
    </Svg>
  );
}

export function BrandLockup({ size = 20 }: { size?: number }) {
  return (
    <View style={styles.lockup} accessibilityRole="image" accessibilityLabel="AutoRent">
      <BrandMark height={Math.round(size * 0.9)} />
      <Text style={[styles.word, { fontSize: Math.round(size * 0.72), lineHeight: size, letterSpacing: size * 0.22 }]}>AUTORENT</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  word: { fontFamily: fonts.semibold, color: colors.text },
});
