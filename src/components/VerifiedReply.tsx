import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useKnowledge } from '../store';
import { ExpertAnswer, ResearchAction } from '../types';
import { colors, spacing, typography } from '../theme';

function formatPublishedDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function ResearchActionsSheet({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (query: string, action: ResearchAction) => void;
}) {
  const actions: { title: string; detail: string; action: ResearchAction; query: string }[] = [
    {
      title: 'More detail',
      detail: 'Expand on the same answer with relevant examples and caveats.',
      action: 'more_info',
      query: 'Provide more substantive detail about this answer, including relevant context, examples, caveats, and steps that remain useful.',
    },
    {
      title: 'Other perspectives',
      detail: 'Find genuinely different people and viewpoints.',
      action: 'perspectives',
      query: 'Find independent, identifiable people with genuinely different experiences or perspectives on the original question.',
    },
    {
      title: 'Additional sources',
      detail: 'Find sources that independently fill useful gaps.',
      action: 'additional_sources',
      query: 'Find independent sources that add meaningful, verifiable information beyond the existing answer without repeating it.',
    },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close research actions" />
        <View style={styles.actionsSheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.actionsSheetTitle}>Continue researching</Text>
          {actions.map((item) => (
            <Pressable
              key={item.action}
              style={styles.actionItem}
              onPress={() => {
                Haptics.selectionAsync();
                onClose();
                onSelect(item.query, item.action);
              }}
              accessibilityRole="button"
            >
              <View style={styles.actionCopy}>
                <Text style={styles.actionTitle}>{item.title}</Text>
                <Text style={styles.actionDetail}>{item.detail}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

export function VerifiedReply({
  answer,
  onMore,
}: {
  answer: ExpertAnswer;
  onMore?: (query: string, action?: ResearchAction) => void;
}) {
  const { isSaved, toggleSaved } = useKnowledge();
  const [actionsOpen, setActionsOpen] = useState(false);
  const saved = isSaved(answer.id);
  const date = answer.source.publishedDate ? formatPublishedDate(answer.source.publishedDate) : null;
  const attribution = `${answer.person}, ${answer.profession}`;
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

  const sections = complete ? [
    { title: 'Ingredients or materials', items: complete.ingredients },
    { title: 'How to do it', items: complete.instructions },
    { title: 'Timing and measurements', items: complete.timing },
    { title: 'Tips', items: complete.tips },
    { title: 'Cautions', items: complete.cautions },
  ].filter((section) => section.items.length > 0) : [];

  return (
    <View>
      <View style={styles.answerHeading}>
        <Text style={styles.attribution}>{attribution}</Text>
        <Pressable
          style={styles.saveButton}
          onPress={toggleSourceSaved}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove saved source' : 'Save source'}
        >
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={saved ? colors.accent : colors.muted} />
        </Pressable>
      </View>

      <Text selectable style={styles.reply}>
        {answer.answerType === 'quotation' ? `“${answer.answer}”` : answer.answer}
      </Text>

      {sections.map((section) => (
        <View key={section.title} style={styles.detailSection}>
          <Text style={styles.detailTitle}>{section.title}</Text>
          {section.items.map((item, index) => (
            <Text key={`${section.title}-${index}`} selectable style={styles.detailItem}>
              {item.text}
            </Text>
          ))}
        </View>
      ))}

      {complete && complete.missingInformation.length > 0 ? (
        <View style={styles.detailSection}>
          <Text style={styles.detailTitle}>Not provided by this source</Text>
          {complete.missingInformation.map((item, index) => (
            <Text key={`missing-${index}`} style={styles.detailItem}>{item}</Text>
          ))}
        </View>
      ) : null}

      <View style={styles.sourceSection}>
        <Text style={styles.sourceTitle} numberOfLines={2}>{answer.source.title}</Text>
        <Text style={styles.sourceMeta}>
          {answer.source.publisher}{date ? ` · ${date}` : ''}
        </Text>
        <Pressable
          style={styles.originalLink}
          onPress={() => void WebBrowser.openBrowserAsync(answer.source.url)}
          accessibilityRole="link"
          accessibilityLabel="Read original source"
        >
          <Text style={styles.originalLinkText}>Read original source</Text>
          <Ionicons name="open-outline" size={14} color={colors.accent} />
        </Pressable>
      </View>

      {onMore ? (
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.moreButton}
            onPress={() => {
              Haptics.selectionAsync();
              setActionsOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="More research options"
          >
            <Text style={styles.moreText}>More</Text>
            <Ionicons name="chevron-down" size={15} color={colors.accent} />
          </Pressable>
        </View>
      ) : null}

      {onMore ? (
        <ResearchActionsSheet
          visible={actionsOpen}
          onClose={() => setActionsOpen(false)}
          onSelect={(query, action) => onMore(query, action)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  answerHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  attribution: { ...typography.small, color: colors.accent, flex: 1 },
  saveButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  reply: { ...typography.body, color: colors.text, marginBottom: spacing.md },
  detailSection: { marginTop: spacing.sm, marginBottom: spacing.md },
  detailTitle: { ...typography.section, color: colors.text, fontSize: 17, lineHeight: 22, marginBottom: spacing.sm },
  detailItem: { ...typography.body, color: colors.text, marginBottom: spacing.sm },
  sourceSection: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sourceTitle: { ...typography.small, color: colors.text },
  sourceMeta: { ...typography.small, color: colors.muted, marginTop: 3 },
  originalLink: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  originalLinkText: { ...typography.small, color: colors.accent },
  actionsRow: { marginTop: spacing.xs },
  moreButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  moreText: { ...typography.small, color: colors.accent },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  actionsSheet: {
    minHeight: 330,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingBottom: 44,
  },
  sheetHandle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: spacing.sm, marginBottom: spacing.sm },
  actionsSheetTitle: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.sm },
  actionItem: { minHeight: 72, flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  actionCopy: { flex: 1, paddingRight: spacing.md },
  actionTitle: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  actionDetail: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
