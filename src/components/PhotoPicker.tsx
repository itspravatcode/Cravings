import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '@/lib/api';
import { imageUri, PermissionDeniedError, pickPhoto, uploadPhoto, type PhotoSource } from '@/lib/images';
import { colors, font, radius, spacing } from '@/lib/theme';
import { ActionSheet } from './ActionSheet';
import { Icon } from './Icon';

type Props = {
  /** The stored image path or URL, or null for none. */
  value: string | null;
  onChange: (url: string | null) => void;
  /** Lets the form disable its submit button until the upload has finished. */
  onBusyChange?: (busy: boolean) => void;
  /** circle: profile photo. square: group picture. banner: wide plan picture. */
  shape?: 'circle' | 'square' | 'banner';
  label?: string;
  /** Shown in a circle or square when there's no photo (e.g. the user's initials). */
  placeholder?: ReactNode;
};

/** Tap to take or choose a photo; it's shrunk on the phone, uploaded, and its path handed to the form. */
export function PhotoPicker({ value, onChange, onBusyChange, shape = 'banner', label, placeholder }: Props) {
  const [sheet, setSheet] = useState(false);
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setBusyBoth = (b: boolean) => {
    setBusy(b);
    onBusyChange?.(b);
  };

  const choose = async (source: PhotoSource) => {
    let picked: string | null;
    try {
      picked = await pickPhoto(source, shape === 'banner' ? { aspect: [16, 9], maxSize: 1280 } : { aspect: [1, 1], maxSize: 512 });
    } catch (e) {
      Alert.alert(e instanceof PermissionDeniedError ? 'Permission needed' : "Couldn't open photo", errorMessage(e));
      return;
    }
    if (!picked) return;
    setLocalUri(picked);
    setBusyBoth(true);
    try {
      onChange(await uploadPhoto(picked));
    } catch (e) {
      setLocalUri(null);
      Alert.alert("Couldn't upload photo", errorMessage(e));
    } finally {
      setBusyBoth(false);
    }
  };

  const shown = localUri ?? imageUri(value);
  const compact = shape !== 'banner';
  const frame = styles[shape];

  return (
    <View style={[styles.wrap, shape === 'circle' && { alignItems: 'center' }]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <Pressable
        onPress={() => setSheet(true)}
        disabled={busy}
        style={({ pressed }) => [compact ? null : { width: '100%' }, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel={shown ? 'Change photo' : 'Add photo'}
      >
        <View style={[frame, styles.frame]}>
          {shown ? (
            <Image source={{ uri: shown }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          ) : compact && placeholder ? (
            placeholder
          ) : (
            <View style={styles.empty}>
              <Icon name="camera-outline" size={26} color={colors.textMuted} />
              <Text style={font.small}>Add a photo</Text>
            </View>
          )}
          {busy && (
            <View style={[StyleSheet.absoluteFill, styles.overlay]}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
        </View>
        {!busy && (
          <View style={[styles.badge, compact ? styles.badgeCompact : styles.badgeBanner]}>
            <Icon name="camera" size={14} color="#fff" />
          </View>
        )}
      </Pressable>
      <ActionSheet
        visible={sheet}
        onClose={() => setSheet(false)}
        actions={[
          { label: 'Take photo', icon: 'camera-outline', onPress: () => void choose('camera') },
          { label: 'Choose from gallery', icon: 'images-outline', onPress: () => void choose('library') },
          ...(shown ? [{ label: 'Remove photo', icon: 'trash-outline' as const, destructive: true, onPress: () => { setLocalUri(null); onChange(null); } }] : []),
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  frame: { overflow: 'hidden', backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 96, height: 96, borderRadius: 48 },
  square: { width: 64, height: 64, borderRadius: 19 },
  banner: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, borderStyle: 'dashed' },
  empty: { alignItems: 'center', gap: spacing.xs },
  overlay: { backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
  badgeCompact: { right: -4, bottom: -4, width: 26, height: 26, borderRadius: 13 },
  badgeBanner: { right: spacing.sm, bottom: spacing.sm, width: 30, height: 30, borderRadius: 15 },
});
