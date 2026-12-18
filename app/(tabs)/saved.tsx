import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKnowledge } from '../../src/store';
import { Conversation, SavedItem } from '../../src/types';
import { colors, spacing, typography } from '../../src/theme';

const filters = ['All', 'Conversations', 'Sources', 'Profiles'] as const;
type Filter = (typeof filters)[number];

export default function SavedScreen() {
  const [filter, setFilter] = useState<Filter>('All');
  const {
    saved,
    conversations,
    toggleSaved,
    selectConversation,
    setConversationSaved,
  } = useKnowledge();

  const visibleSaved = saved.filter((item) => {
    if (filter === 'All') return true;
    if (filter === 'Sources') return item.kind === 'search-result';
    if (filter === 'Profiles') return item.kind === 'profile';
    return false;
  });
  const visibleConversations = filter === 'All' || filter === 'Conversations'
    ? conversations.filter((conversation) => conversation.saved)
    : [];

  const openItem = (item: SavedItem) => {
    if (item.sourceUrl) void WebBrowser.openBrowserAsync(item.sourceUrl);
    else if (item.expertId) router.push({ pathname: '/expert/[id]', params: { id: item.expertId } });
  };

  const openConversation = (conversation: Conversation) => {
    selectConversation(conversation.id);
    router.navigate('/(tabs)/discover');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.navigate('/(tabs)/discover')}
            accessibilityRole="button"
            accessibilityLabel="Back to chat"
          >
            <Ionicons name="arrow-back" size={19} color={colors.muted} />
          </Pressable>
          <Text style={styles.title}>Saved</Text>
        </View>

        <View style={styles.filters}>
          {filters.map((name) => (
            <Pressable key={name} style={[styles.filter, filter === name && styles.activeFilter]} onPress={() => setFilter(name)}>
              <Text style={[styles.filterText, filter === name && styles.activeFilterText]}>{name}</Text>
            </Pressable>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {visibleConversations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>CONVERSATIONS</Text>
              {visibleConversations.map((conversation) => (
                <View key={conversation.id} style={styles.row}>
                  <Pressable style={styles.rowMain} onPress={() => openConversation(conversation)}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.accent} />
                    <View style={styles.rowText}>
                      <Text style={styles.itemTitle} numberOfLines={1}>{conversation.title}</Text>
                      <Text style={styles.itemSubtitle}>
                        {conversation.messages.filter((message) => message.role === 'user').length} questions · Saved conversation
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
                  </Pressable>
                  <Pressable
                    style={styles.removeButton}
                    onPress={() => setConversationSaved(conversation.id, false)}
                    accessibilityLabel="Unsave conversation"
                    hitSlop={8}
                  >
                    <Ionicons name="bookmark" size={17} color={colors.accent} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {visibleSaved.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>SOURCES & PROFILES</Text>
              {visibleSaved.map((item) => (
                <View key={item.id} style={styles.row}>
                  <Pressable style={styles.rowMain} onPress={() => openItem(item)}>
                    <Ionicons
                      name={item.kind === 'profile' ? 'person-outline' : 'link-outline'}
                      size={18}
                      color={colors.accent}
                    />
                    <View style={styles.rowText}>
                      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
                      <Text style={styles.itemSubtitle} numberOfLines={1}>{item.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
                  </Pressable>
                  <Pressable
                    style={styles.removeButton}
                    onPress={() => toggleSaved(item)}
                    accessibilityLabel="Remove saved item"
                    hitSlop={8}
                  >
                    <Ionicons name="bookmark" size={17} color={colors.accent} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {visibleConversations.length === 0 && visibleSaved.length === 0 && (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing saved yet</Text>
              <Text style={styles.emptyText}>Save a conversation or source to keep it close.</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.xs, width: '100%', maxWidth: 760, alignSelf: 'center' },
  header: { height: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.body, color: colors.text, fontWeight: '500' },
  filters: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  filter: { paddingVertical: 6 },
  activeFilter: { borderBottomWidth: 1, borderBottomColor: colors.accent },
  filterText: { color: colors.muted, fontSize: 12 },
  activeFilterText: { color: colors.accent },
  list: { paddingBottom: spacing.lg },
  section: { marginTop: spacing.md },
  sectionLabel: { color: colors.subtle, fontSize: 10, letterSpacing: 0.6, marginBottom: 4 },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowText: { flex: 1, minWidth: 0 },
  itemTitle: { ...typography.small, color: colors.text, fontWeight: '600' },
  itemSubtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  removeButton: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { ...typography.body, color: colors.text },
  emptyText: { ...typography.small, color: colors.muted, textAlign: 'center', marginTop: spacing.xs },
});
