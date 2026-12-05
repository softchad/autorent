import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { ArchivoNarrow_700Bold } from '@expo-google-fonts/archivo-narrow/700Bold';
import { fonts } from './fonts';

export { useFonts } from '@expo-google-fonts/archivo/useFonts';

// Įkeliami tik naudojami šriftai.
export const fontAssets = {
  [fonts.regular]: Archivo_400Regular,
  [fonts.medium]: Archivo_500Medium,
  [fonts.semibold]: Archivo_600SemiBold,
  [fonts.bold]: Archivo_700Bold,
  [fonts.numeric]: ArchivoNarrow_700Bold,
};