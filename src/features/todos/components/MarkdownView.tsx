import { useMemo } from 'react';
import { Linking, Pressable, Text as NativeText, View } from 'react-native';

import { Text } from '@/components/Text';
import { parseMarkdown, type MarkdownBlock, type Span } from '@/features/todos/markdown';
import {
  NOTE_HEADING_BELOW,
  NOTE_HEADING_CLASS,
  NOTE_HEADING_SPACE,
  NOTE_TEXT_CLASS,
} from '@/features/todos/noteType';

interface MarkdownViewProps {
  source: string;
  /** Called with the source line that was tapped. */
  onPressLine?: (line: number) => void;
}

/** The list as a whole, and each nesting level, sit this far in. */
const INDENT_PX = 16;

/** The marker column: a dot, or a number that may have two digits. */
const BULLET_COLUMN_PX = 12;
const NUMBER_COLUMN_PX = 24;

function Spans({ spans }: { spans: Span[] }) {
  return (
    <>
      {spans.map((span, index) => (
        <NativeText
          key={index}
          className={`${span.href ? 'text-accent underline' : ''} ${span.bold ? 'font-bold' : ''}`}
          style={span.italic ? { fontStyle: 'italic' } : undefined}
          onPress={span.href ? () => void Linking.openURL(span.href!) : undefined}
          accessibilityRole={span.href ? 'link' : undefined}
        >
          {span.text}
        </NativeText>
      ))}
    </>
  );
}

function Block({ block, first }: { block: MarkdownBlock; first: boolean }) {
  if (block.type === 'blank') {
    // A space keeps the empty line one line tall, as it is in the editor.
    return <Text className={NOTE_TEXT_CLASS}> </Text>;
  }
  if (block.type === 'heading') {
    return (
      <Text
        className={`${first ? '' : NOTE_HEADING_SPACE[block.level]} ${NOTE_HEADING_BELOW[block.level]} ${NOTE_HEADING_CLASS[block.level]}`}
        accessibilityRole="header"
      >
        <Spans spans={block.spans} />
      </Text>
    );
  }
  if (block.type === 'paragraph') {
    return (
      <Text className={NOTE_TEXT_CLASS}>
        <Spans spans={block.spans} />
      </Text>
    );
  }
  const bullet = block.type === 'bullet';
  return (
    <View className="flex-row" style={{ paddingLeft: INDENT_PX + block.depth * INDENT_PX }}>
      {/* The marker sits on the first line of the text; wrapped lines hang under the text. */}
      <View style={{ width: bullet ? BULLET_COLUMN_PX : NUMBER_COLUMN_PX }}>
        <Text className={`text-ink-subtle ${NOTE_TEXT_CLASS}${bullet ? 'opacity-0' : ''}`}>
          {bullet ? ' ' : `${block.number}.`}
        </Text>
        {bullet ? (
          <View className="absolute inset-0 justify-center">
            <View className="h-1.5 w-1.5 rounded-full bg-ink-subtle" />
          </View>
        ) : null}
      </View>
      <Text className={`flex-1 ${NOTE_TEXT_CLASS}`}>
        <Spans spans={block.spans} />
      </Text>
    </View>
  );
}

/** Notes as formatted text: headings, lists, links, bold and italic. */
export function MarkdownView({ source, onPressLine }: MarkdownViewProps) {
  // The form re-renders on every key in its other fields; parse only when the notes change.
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <View>
      {blocks.map((block, line) =>
        onPressLine ? (
          <Pressable key={line} onPress={() => onPressLine(line)}>
            <Block block={block} first={line === 0} />
          </Pressable>
        ) : (
          <Block key={line} block={block} first={line === 0} />
        ),
      )}
    </View>
  );
}
