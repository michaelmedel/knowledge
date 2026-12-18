import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKnowledge } from '../../src/store';
import { colors, spacing, typography } from '../../src/theme';

export default function ProfileScreen() {
  const { saved, followed, conversations } = useKnowledge();
  const savedConversations = conversations.filter((conversation) => conversation.saved).length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.navigate('/(tabs)/discover')}
            accessibilityRole="button"
            accessibilityLabel="Back to chat"
          >
            <Ionicons name="arrow-back" size={19} color={colors.muted} />
          </Pressable>
          <Text style={styles.title}>Settings</Text>
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <Text style={styles.name}>Michael Medel</Text>
        <Text style={styles.bio}>Curious about how thoughtful people make decisions.</Text>

        <Text style={styles.sectionLabel}>YOUR SPACE</Text>
        <Pressable style={styles.row} onPress={() => router.navigate('/(tabs)/saved')}>
          <Text style={styles.rowTitle}>Saved sources</Text>
          <Text style={styles.rowDetail}>{saved.length}</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.subtle} />
        </Pressable>
        <Pressable style={styles.row} onPress={() => router.navigate('/(tabs)/saved')}>
          <Text style={styles.rowTitle}>Saved conversations</Text>
          <Text style={styles.rowDetail}>{savedConversations}</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.subtle} />
        </Pressable>
        <View style={styles.row}>
          <Text style={styles.rowTitle}>Followed thinkers</Text>
          <Text style={styles.rowDetail}>{followed.length}</Text>
        </View>

        <Text style={styles.note}>
          Responses are grounded in retrieved source text. Direct quotations are checked against the original wording.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  header: { height: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.body, color: colors.text, fontWeight: '500' },
  sectionLabel: { color: colors.subtle, fontSize: 10, letterSpacing: 0.6, marginTop: spacing.xl, marginBottom: spacing.sm },
  name: { ...typography.section, color: colors.text, fontWeight: '500' },
  bio: { ...typography.small, color: colors.muted, marginTop: 4 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowTitle: { ...typography.small, color: colors.text, flex: 1 },
  rowDetail: { ...typography.small, color: colors.muted, marginRight: spacing.sm },
  note: { ...typography.small, color: colors.muted, marginTop: spacing.xl, maxWidth: 420 },
});
