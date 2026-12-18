import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useKnowledge } from '../store';
import { ExpertAnswer } from '../types';
import { colors, spacing } from '../theme';

function formatPublishedDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function VerifiedReply({ answer }: { answer: ExpertAnswer }) {
  const { isSaved, toggleSaved } = useKnowledge();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const saved = isSaved(answer.id);
  const date = answer.source.publishedDate ? formatPublishedDate(answer.source.publishedDate) : null;
  const attribution = `${answer.person}, ${answer.profession}`;
  const paraphrase = answer.answer.replace(/[.!?]+$/, '');
  const sourceLabel = `Original source${date ? ` · ${date}` : ''}`;
  const complete = answer.completeAnswer;

  const toggleSourceSaved = () => {
    Haptics.selectionAsync();
    toggleSaved({
      id: answer.id,
      kind: 'search-result',
      title: answer.person,
      subtitle: `${answer.source.publisher}${date ? ` · ${date}` : ''}`,
      sourceUrl: answer.source.url,
    });
  };

  const reply = (
    <View style={styles.replyRow}>
      <Text style={styles.reply}>
        {answer.answerType === 'quotation'
          ? `“${answer.answer}” — ${attribution}. `
          : `${attribution} explains that ${paraphrase}. `}
        <Text
          style={styles.sourceLink}
          onPress={() => void WebBrowser.openBrowserAsync(answer.source.url)}
          accessibilityRole="link"
          accessibilityLabel="Open original source"
        >
          {sourceLabel}
        </Text>
      </Text>
      <Pressable
        style={styles.saveButton}
        onPress={toggleSourceSaved}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={saved ? 'Remove saved source' : 'Save source'}
      >
        <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={17} color={saved ? colors.accent : colors.muted} />
      </Pressable>
    </View>
  );

  if (!complete) return reply;

  const sections = [
    { title: 'Ingredients', items: complete.ingredients },
    { title: 'How to do it', items: complete.instructions },
    { title: 'Timing', items: complete.timing },
    { title: 'Tips', items: complete.tips },
    { title: 'Cautions', items: complete.cautions },
  ].filter((section) => section.items.length > 0);

  return (
    <View>
      {reply}
      {sections.length > 0 || complete.missingInformation.length > 0 ? (
        <Pressable
          style={styles.disclosure}
          onPress={() => setDetailsOpen((open) => !open)}
          accessibilityRole="button"
          accessibilityLabel={detailsOpen ? 'Hide complete answer' : 'Show complete answer'}
        >
          <Text style={styles.disclosureText}>
            {detailsOpen ? 'Hide complete answer' : 'Show complete answer'}
          </Text>
          <Ionicons name={detailsOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.accent} />
        </Pressable>
      ) : null}
      {detailsOpen ? (
        <View style={styles.details}>
          {sections.map((section) => (
            <View key={section.title} style={styles.detailSection}>
              <Text style={styles.detailTitle}>{section.title}</Text>
              {section.items.map((item, index) => (
                <Text key={`${section.title}-${index}`} style={styles.detailItem}>• {item.text}</Text>
              ))}
            </View>
          ))}
          {complete.missingInformation.length > 0 ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailTitle}>Not provided by this source</Text>
              {complete.missingInformation.map((item, index) => (
                <Text key={`missing-${index}`} style={styles.detailItem}>• {item}</Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  replyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  reply: { flex: 1, color: colors.text, fontSize: 17, lineHeight: 28 },
  sourceLink: { color: colors.accent },
  saveButton: { padding: 4, marginTop: 3 },
  disclosure: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  disclosureText: { color: colors.accent, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  details: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  detailSection: { marginBottom: spacing.sm },
  detailTitle: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '700', marginBottom: 4 },
  detailItem: { color: colors.muted, fontSize: 14, lineHeight: 22 },
});
