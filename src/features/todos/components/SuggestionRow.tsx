import { Check, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import type { TodoSuggestion } from '@/features/todos/hooks/useTodoSuggestions';
import { palette } from '@/theme/palette';

interface SuggestionRowProps {
  suggestion: TodoSuggestion;
  onAccept: (suggestion: TodoSuggestion) => void;
  onDismiss: (suggestion: TodoSuggestion) => void;
  /** Opens the mail behind the suggestion. */
  onOpenMail: (messageId: string) => void;
  /** The last row of its group has no divider under it. */
  isLast?: boolean;
}

/** A todo suggested by an important mail: tap the text to read the mail, the buttons decide. */
export function SuggestionRow({
  suggestion,
  onAccept,
  onDismiss,
  onOpenMail,
  isLast = false,
}: SuggestionRowProps) {
  const messageId = suggestion.message_id;
  return (
    <View className={`flex-row items-center ${isLast ? '' : 'border-b border-line'}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Mail openen: ${suggestion.title}`}
        disabled={messageId === null}
        onPress={() => messageId && onOpenMail(messageId)}
        className="min-h-12 flex-1 justify-center py-2"
      >
        <Text className="text-base" numberOfLines={2}>
          {suggestion.title}
        </Text>
        {suggestion.sender ? (
          <Caption className="text-xs" numberOfLines={1}>
            {suggestion.sender}
          </Caption>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Todo toevoegen"
        onPress={() => onAccept(suggestion)}
        className="h-12 w-12 items-center justify-center"
      >
        <Check size={22} color={palette.accent.DEFAULT} strokeWidth={2.5} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Suggestie negeren"
        onPress={() => onDismiss(suggestion)}
        className="h-12 w-12 items-center justify-center"
      >
        <X size={22} color={palette.ink.subtle} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}
