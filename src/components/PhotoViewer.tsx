import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/lib/theme';
import { Icon } from './Icon';

/** A photo on the whole screen. Tap anywhere, or press back, to close. */
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!uri} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close photo">
        {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />}
        <Pressable style={[styles.close, { top: insets.top + spacing.md }]} onPress={onClose} hitSlop={12} accessible={false}>
          <Icon name="close" size={24} color="#fff" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', right: spacing.lg, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
});
