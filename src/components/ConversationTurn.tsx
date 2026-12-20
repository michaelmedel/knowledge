import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChatMessage } from '../types';
import type { ResearchAction } from '../types';
import { colors, spacing, typography } from '../theme';
import { VerifiedReply } from './VerifiedReply';

type Props = {
  message: ChatMessage;
  onRetry?: (query: string, messageId: string) => void;
  onMore?: (query: string, action?: ResearchAction) => void;
};

export function ConversationTurn({ message, onRetry, onMore }: Props) {
  if (message.role === 'user') {
    return (
      <View style={styles.userRow}>
        <Text style={styles.userLabel}>DISCOVER</Text>
        <Text style={styles.userText}>{message.text}</Text>
      </View>
    );
  }

  const retryQuery = message.query;

  return (
    <View style={styles.assistantRow}>
      {message.state === 'loading' ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={styles.loadingText}>{message.text || 'Finding the most relevant expert…'}</Text>
        </View>
      ) : null}
      {message.state !== 'loading' && message.expertAnswer ? (
        <VerifiedReply answer={message.expertAnswer} onMore={onMore} />
      ) : null}
      {message.state !== 'loading' && !message.expertAnswer && message.text ? (
        <Text style={[styles.assistantText, message.state === 'error' && styles.errorText]}>
          {message.text}
        </Text>
      ) : null}
      {message.state === 'error' && retryQuery && onRetry ? (
        <Pressable
          style={styles.retry}
          onPress={() => onRetry(retryQuery, message.id)}
          accessibilityRole="button"
        >
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    alignSelf: 'stretch',
    maxWidth: '100%',
    marginTop: spacing.md,
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  userLabel: { color: colors.accent, fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 1.1, marginBottom: 5 },
  userText: { ...typography.title, fontSize: 24, lineHeight: 31, color: colors.text },
  assistantRow: { width: '100%', marginTop: spacing.sm, marginBottom: spacing.lg },
  assistantText: { ...typography.body, color: colors.text },
  errorText: { color: colors.muted },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: spacing.sm },
  loadingText: { ...typography.small, color: colors.muted },
  retry: { alignSelf: 'flex-start', marginTop: spacing.xs, paddingVertical: spacing.xs },
  retryText: { ...typography.small, color: colors.accent },
});
