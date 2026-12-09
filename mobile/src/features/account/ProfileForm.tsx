import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toUserMessage } from '@/api/errors';
import type { Customer, ProfileUpdate } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { utcTodayIso, validateProfile, hasErrors, type FieldErrors } from '@/features/auth/validation';
import { lt } from '@/i18n/lt';
import { colors, spacing, typography } from '@/theme';

export function ProfileForm({ customer, onClose }: { customer: Customer; onClose: () => void }) {
  const { updateProfile } = useAuth();
  const [values, setValues] = useState<ProfileUpdate>({
    vardas: customer.vardas,
    pavarde: customer.pavarde,
    telefono_nr: customer.telefono_nr,
    gimimo_data: customer.gimimo_data,
  });
  const [errors, setErrors] = useState<FieldErrors<keyof ProfileUpdate>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function field(name: keyof ProfileUpdate) {
    return {
      value: values[name],
      onChangeText: (value: string) => setValues((current) => ({ ...current, [name]: value })),
      error: errors[name],
      editable: !saving,
      testID: `profile-${name}`,
    };
  }

  async function save() {
    if (busy.current) return;
    const payload = {
      vardas: values.vardas.trim(), pavarde: values.pavarde.trim(),
      telefono_nr: values.telefono_nr.trim(), gimimo_data: values.gimimo_data,
    };
    setFailure(null);
    const found = validateProfile(payload, utcTodayIso(new Date()));
    setErrors(found);
    if (hasErrors(found)) return;
    busy.current = true;
    setSaving(true);
    try {
      await updateProfile(payload);
      if (mounted.current) onClose();
    } catch (error) {
      if (mounted.current) setFailure(toUserMessage(error));
    } finally {
      busy.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  return (
    <View>
      <TextField label={lt.register.vardas} autoComplete="given-name" {...field('vardas')} />
      <TextField label={lt.register.pavarde} autoComplete="family-name" {...field('pavarde')} />
      <TextField label={lt.account.phone} keyboardType="phone-pad" autoComplete="tel" {...field('telefono_nr')} />
      <TextField label={lt.register.gimimo_data} keyboardType="numbers-and-punctuation" maxLength={10}
        placeholder="YYYY-MM-DD" {...field('gimimo_data')} />
      {failure ? <Text style={styles.error} accessibilityRole="alert">{failure}</Text> : null}
      <View style={styles.actions}>
        <Button label={lt.account.save} onPress={() => void save()} loading={saving} />
        <Button label={lt.account.cancelEdit} onPress={() => { if (!busy.current) onClose(); }} disabled={saving} variant="secondary" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  error: { ...typography.bodyStrong, color: colors.danger, marginBottom: spacing.sm },
});