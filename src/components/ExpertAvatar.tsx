import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

export function ExpertAvatar({ uri, size = 46 }: { uri: string; size?: number }) {
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2 }]}>
      <Image source={{ uri }} style={styles.image} contentFit="cover" transition={180} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
