import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { ChatMessage, Conversation, SavedItem } from './types';

type Store = {
  saved: SavedItem[];
  followed: string[];
  conversations: Conversation[];
  activeConversationId: string | null;
  toggleSaved: (item: SavedItem) => void;
  isSaved: (id: string) => boolean;
  toggleFollow: (expertId: string) => void;
  startNewConversation: () => void;
  selectConversation: (conversationId: string | null) => void;
  addQuestion: (query: string, context?: string) => { conversationId: string; assistantMessageId: string };
  updateAssistantMessage: (conversationId: string, messageId: string, update: Partial<ChatMessage>) => void;
  setConversationSaved: (conversationId: string, saved: boolean) => void;
};

const SavedContext = createContext<Store | null>(null);

export function KnowledgeProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [followed, setFollowed] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const value = useMemo<Store>(() => ({
    saved,
    followed,
    conversations,
    activeConversationId,
    isSaved: (id) => saved.some((item) => item.id === id),
    toggleSaved: (item) => {
      setSaved((current) => current.some((entry) => entry.id === item.id)
        ? current.filter((entry) => entry.id !== item.id)
        : [item, ...current]);
    },
    toggleFollow: (expertId) => {
      setFollowed((current) => current.includes(expertId)
        ? current.filter((id) => id !== expertId)
        : [...current, expertId]);
    },
    startNewConversation: () => setActiveConversationId(null),
    selectConversation: (conversationId) => setActiveConversationId(conversationId),
    addQuestion: (query, context) => {
      const now = Date.now();
      const conversationId = activeConversationId ?? `conversation-${now}-${Math.random().toString(36).slice(2, 8)}`;
      const userMessage: ChatMessage = {
        id: `message-${now}-user`,
        role: 'user',
        text: query,
      };
      const assistantMessage: ChatMessage = {
        id: `message-${now}-assistant`,
        role: 'assistant',
        text: 'Searching trusted sources…',
        state: 'loading',
        query,
        context,
      };

      setConversations((current) => {
        const existing = current.find((conversation) => conversation.id === conversationId);
        if (existing) {
          return current.map((conversation) => conversation.id === conversationId
            ? {
              ...conversation,
              messages: [...conversation.messages, userMessage, assistantMessage],
              updatedAt: now,
            }
            : conversation);
        }

        return [{
          id: conversationId,
          title: query.length > 56 ? `${query.slice(0, 53).trimEnd()}…` : query,
          messages: [userMessage, assistantMessage],
          saved: false,
          updatedAt: now,
        }, ...current];
      });
      setActiveConversationId(conversationId);
      return { conversationId, assistantMessageId: assistantMessage.id };
    },
    updateAssistantMessage: (conversationId, messageId, update) => {
      setConversations((current) => current.map((conversation) => conversation.id === conversationId
        ? {
          ...conversation,
          updatedAt: Date.now(),
          messages: conversation.messages.map((message) => message.id === messageId
            ? { ...message, ...update }
            : message),
        }
        : conversation));
    },
    setConversationSaved: (conversationId, isSaved) => {
      setConversations((current) => current.map((conversation) => conversation.id === conversationId
        ? { ...conversation, saved: isSaved }
        : conversation));
    },
  }), [saved, followed, conversations, activeConversationId]);

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useKnowledge() {
  const context = useContext(SavedContext);
  if (!context) throw new Error('useKnowledge must be used inside KnowledgeProvider');
  return context;
}
