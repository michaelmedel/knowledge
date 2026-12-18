import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useKnowledge } from '../store';
import { ExpertAnswer } from '../types';
import { colors, spacing } from '../theme';

function formatPublishedDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function VerifiedReply({
  answer,
  onMore,
}: {
  answer: ExpertAnswer;
  onMore?: (query: string) => void;
}) {
  const { isSaved, toggleSaved } = useKnowledge();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const saved = isSaved(answer.id);
  const date = answer.source.publishedDate ? formatPublishedDate(answer.source.publishedDate) : null;
  const attribution = `${answer.person}, ${answer.profession}`;
  const paraphrase = answer.answer.replace(/[.!?]+$/, '');
  const sourceLabel = `Original source${date ? ` · ${date}` : ''}`;
  const complete = answer.completeAnswer;
  const disclosureLabel = complete?.format === 'recipe'
    ? (detailsOpen ? 'Hide full recipe' : 'View full recipe')
    : (detailsOpen ? 'Hide complete answer' : 'View complete answer');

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

  if (!complete) {
    const sourceDetailsOpenLabel = detailsOpen ? 'Hide source details' : 'View source details';
    return (
      <View>
        {reply}
        <View style={styles.actionsRow}>
          {onMore ? (
            <Pressable
              style={styles.moreButton}
              onPress={() => {
                Haptics.selectionAsync();
                onMore('Tell me more about this expert’s actual guidance and the missing practical details.');
              }}
              accessibilityRole="button"
              accessibilityLabel="Tell me more"
            >
              <Text style={styles.moreText}>MORE</Text>
              <Ionicons name="ellipsis-horizontal" size={16} color={colors.accent} />
            </Pressable>
          ) : null}
          {answer.sourceDocument ? (
            <Pressable
              style={styles.readButton}
              onPress={() => setDocumentOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Read available source text"
            >
              <Text style={styles.readText}>Read source</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={styles.disclosure}
          onPress={() => setDetailsOpen((open) => !open)}
          accessibilityRole="button"
          accessibilityLabel={sourceDetailsOpenLabel}
        >
          <Text style={styles.disclosureText}>{sourceDetailsOpenLabel}</Text>
          <View style={styles.disclosureIcon}>
            <Ionicons name={detailsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.accent} />
          </View>
        </Pressable>
        {detailsOpen ? (
          <View style={styles.details}>
            <View style={styles.detailSection}>
              <Text style={styles.detailTitle}>Source</Text>
              <Text style={styles.detailItem}>{answer.source.title}</Text>
            </View>
            <View style={styles.detailSection}>
              <Text style={styles.detailTitle}>Publisher</Text>
              <Text style={styles.detailItem}>{answer.source.publisher}</Text>
            </View>
            {date ? (
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>Publication</Text>
                <Text style={styles.detailItem}>{date}</Text>
              </View>
            ) : null}
            {answer.sourceDocument ? (
              <Modal
                visible={documentOpen}
                animationType="slide"
                transparent
                onRequestClose={() => setDocumentOpen(false)}
              >
                <View style={styles.sheetBackdrop}>
                  <Pressable style={StyleSheet.absoluteFill} onPress={() => setDocumentOpen(false)} accessibilityLabel="Close source document" />
                  <View style={styles.sheet}>
                    <View style={styles.sheetHandle} />
                    <View style={styles.sheetHeader}>
                      <Text style={styles.sheetTitle} numberOfLines={2}>{answer.sourceDocument.title}</Text>
                      <Pressable onPress={() => setDocumentOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                        <Ionicons name="close" size={22} color={colors.muted} />
                      </Pressable>
                    </View>
                    {answer.sourceDocument.limitation ? (
                      <Text style={styles.extractionNotice}>{answer.sourceDocument.limitation}</Text>
                    ) : null}
                    <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent}>
                      <Text selectable style={styles.sourceText}>{answer.sourceDocument.content}</Text>
                    </ScrollView>
                  </View>
                </View>
              </Modal>
            ) : null}
          </View>
        ) : null}
        {answer.sourceDocument ? (
          <Modal
            visible={documentOpen}
            animationType="slide"
            transparent
            onRequestClose={() => setDocumentOpen(false)}
          >
            <View style={styles.sheetBackdrop}>
              <Pressable style={StyleSheet.absoluteFill} onPress={() => setDocumentOpen(false)} accessibilityLabel="Close source document" />
              <View style={styles.sheet}>
                <View style={styles.sheetHandle} />
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle} numberOfLines={2}>{answer.sourceDocument.title}</Text>
                  <Pressable onPress={() => setDocumentOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                    <Ionicons name="close" size={22} color={colors.muted} />
                  </Pressable>
                </View>
                {answer.sourceDocument.limitation ? (
                  <Text style={styles.extractionNotice}>{answer.sourceDocument.limitation}</Text>
                ) : null}
                <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent}>
                  <Text selectable style={styles.sourceText}>{answer.sourceDocument.content}</Text>
                </ScrollView>
              </View>
            </View>
          </Modal>
        ) : null}
      </View>
    );
  }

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
      <View style={styles.actionsRow}>
        {onMore ? (
          <Pressable
            style={styles.moreButton}
            onPress={() => {
              Haptics.selectionAsync();
              onMore('Tell me more about this expert’s actual guidance and cover important missing details.');
            }}
            accessibilityRole="button"
            accessibilityLabel="Tell me more"
          >
            <Text style={styles.moreText}>MORE</Text>
            <Ionicons name="ellipsis-horizontal" size={16} color={colors.accent} />
          </Pressable>
        ) : null}
        {answer.sourceDocument ? (
          <Pressable
            style={styles.readButton}
            onPress={() => setDocumentOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Read available source text"
          >
            <Text style={styles.readText}>Read source</Text>
          </Pressable>
        ) : null}
      </View>
      {sections.length > 0 || complete.missingInformation.length > 0 ? (
        <Pressable
          style={styles.disclosure}
          onPress={() => setDetailsOpen((open) => !open)}
          accessibilityRole="button"
          accessibilityLabel={disclosureLabel}
        >
          <Text style={styles.disclosureText}>{disclosureLabel}</Text>
          <View style={styles.disclosureIcon}>
            <Ionicons name={detailsOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.accent} />
          </View>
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
    alignSelf: 'stretch',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accent,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
  },
  disclosureText: { color: colors.accent, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  disclosureIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.background },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  moreButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
  },
  moreText: { color: colors.accent, fontSize: 14, lineHeight: 20, fontWeight: '800', letterSpacing: 0.6 },
  readButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  readText: { color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  details: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  detailSection: { marginBottom: spacing.sm },
  detailTitle: { color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '700', marginBottom: 4 },
  detailItem: { color: colors.muted, fontSize: 14, lineHeight: 22 },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  sheet: {
    maxHeight: '88%',
    minHeight: '58%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  sheetHandle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: spacing.sm, marginBottom: spacing.sm },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingBottom: spacing.sm },
  sheetTitle: { flex: 1, color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  extractionNotice: { color: colors.amber, fontSize: 13, lineHeight: 18, marginBottom: spacing.sm },
  sheetScroll: { flex: 1 },
  sheetContent: { paddingBottom: 48 },
  sourceText: { color: colors.text, fontSize: 16, lineHeight: 25 },
});
