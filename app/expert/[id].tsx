import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExpertAvatar } from '../../src/components/ExpertAvatar';
import { experts } from '../../src/data';
import { useKnowledge } from '../../src/store';
import { colors, spacing, typography } from '../../src/theme';

export default function ExpertProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const expert = experts.find((item) => item.id === id);
  const { followed, toggleFollow, isSaved, toggleSaved } = useKnowledge();

  if (!expert) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.notFound}>Expert not found.</Text>
      </SafeAreaView>
    );
  }

  const following = followed.includes(expert.id);
  const profileSaved = isSaved(`profile-${expert.id}`);
  const follow = () => {
    Haptics.selectionAsync();
    toggleFollow(expert.id);
  };

  const saveProfile = () => {
    Haptics.selectionAsync();
    toggleSaved({
      id: `profile-${expert.id}`,
      kind: 'profile',
      title: expert.name,
      subtitle: `${expert.role} · ${expert.field}`,
      expertId: expert.id,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={25} color={colors.text} />
        </Pressable>
        <Text style={styles.wordmark}>knowledge</Text>
        <Pressable onPress={saveProfile} hitSlop={12}>
          <Ionicons name={profileSaved ? 'bookmark' : 'bookmark-outline'} size={22} color={profileSaved ? colors.accent : colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.identity}>
          <ExpertAvatar uri={expert.avatar} size={92} />
          <Text style={styles.name}>{expert.name}</Text>
          <Text style={styles.field}>{expert.field}</Text>
          <Text style={styles.role}>{expert.role}</Text>
          <Pressable style={[styles.follow, following && styles.following]} onPress={follow}>
            <Text style={[styles.followText, following && styles.followingText]}>{following ? 'Following' : 'Follow'}</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.bio}>{expert.bio}</Text>

        <Text style={styles.sectionTitle}>Credentials</Text>
        {expert.credentials.map((credential) => (
          <View key={credential.label} style={styles.credential}>
            <Text style={styles.credentialLabel}>{credential.label}</Text>
            <Text style={styles.credentialDetail}>{credential.detail}</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Areas of expertise</Text>
        <View style={styles.areas}>
          {expert.areas.map((area) => (
            <View key={area} style={styles.area}><Text style={styles.areaText}>{area}</Text></View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Published works</Text>
        {expert.publishedWorks.map((source) => (
          <Pressable key={source.title} style={styles.source} onPress={() => WebBrowser.openBrowserAsync(source.url)}>
            <View style={styles.sourceText}>
              <Text style={styles.sourceTitle}>{source.title}</Text>
              <Text style={styles.sourceMeta}>{source.publisher}{source.date ? ` · ${source.date}` : ''}</Text>
            </View>
            <Ionicons name="open-outline" size={17} color={colors.muted} />
          </Pressable>
        ))}

        <Text style={styles.sectionTitle}>Interviews & source material</Text>
        {expert.interviews.map((source) => (
          <Pressable key={source.title} style={styles.source} onPress={() => WebBrowser.openBrowserAsync(source.url)}>
            <View style={styles.sourceText}>
              <Text style={styles.sourceTitle}>{source.title}</Text>
              <Text style={styles.sourceMeta}>{source.publisher}</Text>
            </View>
            <Ionicons name="open-outline" size={17} color={colors.muted} />
          </Pressable>
        ))}

        <Text style={styles.sectionTitle}>Questions addressed</Text>
        {expert.questions.map((question) => (
          <Pressable key={question} style={styles.question} onPress={() => router.push({ pathname: '/(tabs)/discover', params: { q: question } })}>
            <Text style={styles.questionText}>{question}</Text>
            <Ionicons name="arrow-forward" size={17} color={colors.muted} />
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    height: 54,
  },
  wordmark: { fontSize: 17, fontWeight: '700' },
  container: { paddingHorizontal: spacing.lg, paddingBottom: 52 },
  identity: { alignItems: 'center', marginTop: spacing.lg },
  name: { ...typography.title, marginTop: spacing.md },
  field: { ...typography.small, color: colors.accent, marginTop: 4, fontWeight: '700' },
  role: { ...typography.small, color: colors.muted, marginTop: 4 },
  follow: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    marginTop: spacing.md,
  },
  following: { backgroundColor: colors.accentSoft },
  followText: { ...typography.small, color: colors.white, fontWeight: '700' },
  followingText: { color: colors.accent },
  sectionTitle: { ...typography.section, marginTop: spacing.xl, marginBottom: spacing.md },
  bio: { ...typography.body, color: colors.muted },
  credential: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  credentialLabel: { ...typography.small, fontWeight: '700' },
  credentialDetail: { ...typography.small, color: colors.muted, marginTop: 3 },
  areas: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  area: { backgroundColor: colors.white, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: 9 },
  areaText: { ...typography.small, color: colors.text },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sourceText: { flex: 1, paddingRight: spacing.md },
  sourceTitle: { ...typography.small, fontWeight: '700' },
  sourceMeta: { ...typography.small, color: colors.muted, marginTop: 3 },
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  questionText: { ...typography.body, fontSize: 15, flex: 1, paddingRight: spacing.md },
  notFound: { ...typography.body, textAlign: 'center', marginTop: 100 },
});
