import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConversationTurn } from '../../src/components/ConversationTurn';
import { searchSources, warmSearchService } from '../../src/services/search';
import { useKnowledge } from '../../src/store';
import { ChatMessage } from '../../src/types';
import type { ResearchAction } from '../../src/types';
import { colors, spacing, typography } from '../../src/theme';
import { experts, topics } from '../../src/data';
import { ExpertAvatar } from '../../src/components/ExpertAvatar';

export default function ChatScreen() {
  const { q } = useLocalSearchParams<{ q?: string | string[] }>();
  const routeQuery = Array.isArray(q) ? q[0] : q;
  const {
    conversations,
    activeConversationId,
    addQuestion,
    startNewConversation,
    updateAssistantMessage,
    setConversationSaved,
  } = useKnowledge();
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const [inputError, setInputError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const handledRouteQuery = useRef<string | null>(null);

  const conversation = conversations.find((item) => item.id === activeConversationId);
  const messages = useMemo(() => conversation?.messages ?? [], [conversation?.messages]);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const completeSearch = useCallback(async (
    query: string,
    conversationId: string,
    messageId: string,
    context?: string,
    action?: ResearchAction,
  ) => {
    updateAssistantMessage(conversationId, messageId, {
      text: 'Finding the most relevant expert…',
      state: 'loading',
      expertAnswer: undefined,
    });
    const stages = [
      setTimeout(() => updateAssistantMessage(conversationId, messageId, {
        text: 'Checking original source material…',
        state: 'loading',
      }), 3_000),
      setTimeout(() => updateAssistantMessage(conversationId, messageId, {
        text: 'Comparing expertise and practical guidance…',
        state: 'loading',
      }), 10_000),
    ];

    try {
      const response = await searchSources(query, undefined, context, action);
      stages.forEach(clearTimeout);
      updateAssistantMessage(conversationId, messageId, {
        text: response.answer
          ? ''
          : 'I couldn’t verify an original source that fully answers this question. Try a more specific detail, or submit it again to search for additional work.',
        state: 'complete',
        expertAnswer: response.answer ?? undefined,
      });
    } catch (error) {
      stages.forEach(clearTimeout);
      updateAssistantMessage(conversationId, messageId, {
        text: error instanceof Error ? error.message : 'Search failed. Please try again.',
        state: 'error',
        expertAnswer: undefined,
      });
    }
  }, [updateAssistantMessage]);

  const submit = useCallback(async (value: string, action?: ResearchAction) => {
    const query = value.trim();
    if (query.length < 3) {
      setInputError('Enter at least 3 characters.');
      return;
    }

    setInputError('');
    setDraft('');
    Keyboard.dismiss();
    const context = messagesRef.current
      .slice(-6)
      .map((message) => {
        if (message.role === 'user') return `User: ${message.text}`;
        if (message.expertAnswer) {
          const attribution = `${message.expertAnswer.person}, ${message.expertAnswer.profession}`;
          const account = message.expertAnswer.answerType === 'quotation'
            ? `said "${message.expertAnswer.answer}"`
            : `explains that ${message.expertAnswer.answer}`;
          return `Assistant: ${attribution} ${account} Source: ${message.expertAnswer.source.url}`;
        }
        return `Assistant: ${message.text}`;
      })
      .join('\n')
      .slice(-1_500);
    const { conversationId, assistantMessageId } = addQuestion(query, context);
    await completeSearch(query, conversationId, assistantMessageId, context, action);
  }, [addQuestion, completeSearch]);

  useEffect(() => {
    void warmSearchService();
  }, []);

  useEffect(() => {
    if (!routeQuery || routeQuery === handledRouteQuery.current) return;
    handledRouteQuery.current = routeQuery;
    setDraft(routeQuery);
    void submit(routeQuery);
  }, [routeQuery, submit]);

  const retryMessage = useCallback((query: string, messageId: string) => {
    if (!activeConversationId) return;
    const message = conversations
      .find((item) => item.id === activeConversationId)
      ?.messages.find((item) => item.id === messageId);
    void completeSearch(query, activeConversationId, messageId, message?.context);
  }, [activeConversationId, completeSearch, conversations]);

  const renderMessage = (message: ChatMessage) => (
    <ConversationTurn
      key={message.id}
      message={message}
      onRetry={retryMessage}
      onMore={(query, action) => void submit(query, action)}
    />
  );

  const closeMenu = () => setMenuOpen(false);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.header}>
          <View style={styles.headerInner}>
            <View style={styles.actions}>
              <Pressable
                style={styles.iconButton}
                onPress={() => {
                  startNewConversation();
                  setDraft('');
                  setInputError('');
                }}
                accessibilityLabel="New conversation"
                hitSlop={6}
              >
                <Ionicons name="create-outline" size={20} color={colors.muted} />
              </Pressable>
              <Pressable
                style={styles.iconButton}
                onPress={() => setMenuOpen(true)}
                accessibilityLabel="Open menu"
                hitSlop={6}
              >
                <Ionicons name="ellipsis-horizontal" size={21} color={colors.muted} />
              </Pressable>
            </View>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.thread}
          contentContainerStyle={[
            styles.threadContent,
            messages.length === 0 ? styles.emptyThread : styles.activeThread,
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          <View style={styles.conversationColumn}>
            {messages.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEyebrow}>CREATOR-FIRST DISCOVERY</Text>
                <Text style={styles.emptyTitle}>Find what people have actually created.</Text>
                <Text style={styles.emptyCopy}>Explore ideas from creators, researchers, writers, and experts worth reading.</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.topicRow}
                >
                  {topics.slice(0, 6).map((topic) => (
                    <Pressable
                      key={topic}
                      style={styles.topicChip}
                      onPress={() => {
                        setDraft(topic);
                        void submit(topic);
                      }}
                    >
                      <Text style={styles.topicText}>{topic}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <View style={styles.featuredCreators}>
                  <Text style={styles.featuredTitle}>Featured creators</Text>
                  <View style={styles.creatorRow}>
                    {experts.map((expert) => (
                      <Pressable
                        key={expert.id}
                        style={styles.featuredCreator}
                        onPress={() => router.push({ pathname: '/expert/[id]', params: { id: expert.id } })}
                      >
                        <ExpertAvatar uri={expert.avatar} size={52} />
                        <Text style={styles.featuredName} numberOfLines={1}>{expert.name}</Text>
                        <Text style={styles.featuredField} numberOfLines={1}>{expert.field}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            ) : messages.map(renderMessage)}
          </View>
        </ScrollView>

        <View style={styles.composerArea}>
          <View style={styles.composerColumn}>
            {inputError ? <Text style={styles.inputError}>{inputError}</Text> : null}
            <View style={[styles.composer, focused && styles.composerFocused]}>
              <TextInput
                value={draft}
                onChangeText={(text) => {
                  setDraft(text);
                  if (inputError) setInputError('');
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={() => void submit(draft)}
                placeholder={messages.length > 0 ? 'Ask a follow-up question...' : 'Ask a question...'}
                placeholderTextColor="#C1CBC4"
                style={styles.input}
                multiline
                maxLength={500}
                returnKeyType="send"
                blurOnSubmit={false}
                accessibilityLabel="Ask a question"
              />
              <Pressable
                style={[styles.sendButton, draft.trim().length < 3 && styles.sendDisabled]}
                onPress={() => void submit(draft)}
                disabled={draft.trim().length < 3}
                accessibilityLabel="Send question"
              >
                <Ionicons name="arrow-up" size={17} color={colors.background} />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={closeMenu}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenu} accessibilityLabel="Close menu" />
          <View style={styles.menu}>
            {conversation ? (
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  setConversationSaved(conversation.id, !conversation.saved);
                  closeMenu();
                }}
              >
                <Ionicons name={conversation.saved ? 'bookmark' : 'bookmark-outline'} size={17} color={colors.muted} />
                <Text style={styles.menuText}>{conversation.saved ? 'Unsave conversation' : 'Save conversation'}</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                closeMenu();
                router.navigate('/(tabs)/saved');
              }}
            >
              <Ionicons name="bookmark-outline" size={17} color={colors.muted} />
              <Text style={styles.menuText}>Saved</Text>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                closeMenu();
                router.navigate('/(tabs)/profile');
              }}
            >
              <Ionicons name="settings-outline" size={17} color={colors.muted} />
              <Text style={styles.menuText}>Settings</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { height: 42, justifyContent: 'center' },
  headerInner: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: Platform.OS === 'ios' ? 22 : spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  thread: { flex: 1, width: '100%' },
  threadContent: { paddingHorizontal: Platform.OS === 'ios' ? 22 : spacing.md, paddingBottom: 44 },
  activeThread: { flexGrow: 0 },
  conversationColumn: { width: '100%', maxWidth: 680, alignSelf: 'center', flexGrow: 1 },
  emptyThread: { flexGrow: 1, justifyContent: 'center' },
  emptyState: { alignItems: 'stretch', paddingHorizontal: spacing.sm, paddingBottom: 28 },
  emptyEyebrow: { color: colors.accent, fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 1.2, textAlign: 'center', marginBottom: spacing.sm },
  emptyTitle: { ...typography.display, color: colors.text, textAlign: 'center', maxWidth: 420, alignSelf: 'center' },
  emptyCopy: { fontSize: 19, lineHeight: 27, color: colors.muted, textAlign: 'center', marginTop: spacing.sm, maxWidth: 360, alignSelf: 'center' },
  topicRow: { paddingTop: spacing.lg, paddingHorizontal: 2, gap: spacing.sm },
  topicChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  topicText: { ...typography.small, color: colors.text },
  featuredCreators: { marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  featuredTitle: { ...typography.section, fontSize: 17, lineHeight: 22, color: colors.text, marginBottom: spacing.md },
  creatorRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  featuredCreator: { width: '31%', alignItems: 'center' },
  featuredName: { ...typography.small, color: colors.text, fontWeight: '600', marginTop: spacing.sm, textAlign: 'center', width: '100%' },
  featuredField: { fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 2, textAlign: 'center', width: '100%' },
  composerArea: { width: '100%', paddingHorizontal: Platform.OS === 'ios' ? 14 : spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  composerColumn: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  inputError: { ...typography.small, color: colors.amber, marginHorizontal: spacing.sm, marginBottom: spacing.xs },
  composer: {
    minHeight: 56,
    maxHeight: 142,
    backgroundColor: '#151C18',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#526157',
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: spacing.md,
    paddingRight: 7,
    paddingVertical: 7,
  },
  composerFocused: { backgroundColor: '#19231D', borderColor: colors.accent },
  input: {
    ...typography.body,
    fontSize: 19,
    lineHeight: 26,
    flex: 1,
    minHeight: 38,
    maxHeight: 124,
    paddingTop: 8,
    paddingBottom: 8,
    color: colors.text,
    backgroundColor: 'transparent',
    borderWidth: 0,
    outlineWidth: 0,
  },
  sendButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, borderRadius: 16, marginLeft: spacing.sm },
  sendDisabled: { opacity: 0.5, backgroundColor: '#6F8977' },
  modalRoot: { flex: 1, backgroundColor: 'rgba(0,0,0,0.28)', alignItems: 'flex-end' },
  menu: {
    width: 220,
    marginTop: 54,
    marginRight: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  menuItem: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md },
  menuText: { ...typography.small, color: colors.text },
});
