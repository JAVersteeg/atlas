import { useMemo } from 'react';
import { Linking, Pressable, Text as NativeText, View } from 'react-native';

import { Text } from '@/components/Text';
import { parseMarkdown, type MarkdownBlock, type Span } from '@/features/todos/markdown';
import { NOTE_HEADING_CLASS, NOTE_HEADING_SPACE, NOTE_TEXT_CLASS } from '@/features/todos/noteType';

interface MarkdownViewProps {
  source: string;
  /** Called with the source line that was tapped. */
  onPressLine?: (line: number) => void;
}

const INDENT_PX = 16;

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
        className={`${first ? '' : NOTE_HEADING_SPACE[block.level]} ${NOTE_HEADING_CLASS[block.level]}`}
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
  const marker = block.type === 'bullet' ? '•' : `${block.number}.`;
  return (
    <View className="flex-row gap-2" style={{ paddingLeft: block.depth * INDENT_PX }}>
      <Text className={`min-w-4 text-ink-subtle ${NOTE_TEXT_CLASS}`}>{marker}</Text>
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
