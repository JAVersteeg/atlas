import { useMemo } from 'react';
import { Linking, Pressable, Text as NativeText, View } from 'react-native';

import { Text } from '@/components/Text';
import { BulletMark } from '@/features/notes/components/BulletMark';
import { TaskBox } from '@/features/notes/components/TaskBox';
import { parseMarkdown, type MarkdownBlock, type Span } from '@/features/notes/markdown';
import {
  listIndent,
  NOTE_HEADING_BELOW,
  NOTE_HEADING_CLASS,
  NOTE_HEADING_SPACE,
  NOTE_TEXT_CLASS,
} from '@/features/notes/noteType';

interface MarkdownViewProps {
  source: string;
  /** Called with the source line that was tapped. */
  onPressLine?: (line: number) => void;
  /** Called with the source line whose checkbox was tapped. */
  onToggleTask?: (line: number) => void;
}

/** Room for a list number of two digits. */
const NUMBER_COLUMN_PX = 22;

function Spans({ spans }: { spans: Span[] }) {
  return (
    <>
      {spans.map((span, index) => (
        <NativeText
          key={index}
          className={`${span.href ? 'text-accent underline' : ''} ${span.bold ? 'font-medium' : ''}`}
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

interface BlockProps {
  block: MarkdownBlock;
  first: boolean;
  onToggleTask?: () => void;
}

function Block({ block, first, onToggleTask }: BlockProps) {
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
  if (block.type === 'task') {
    const { checked } = block;
    return (
      <View className="flex-row py-0.5" style={{ paddingLeft: listIndent(block.depth) }}>
        <TaskBox
          checked={checked}
          label={block.spans.map((span) => span.text).join('')}
          onToggle={onToggleTask}
        />
        <Text className={`flex-1 ${NOTE_TEXT_CLASS} ${checked ? 'text-ink-subtle' : ''}`}>
          <Spans spans={block.spans} />
        </Text>
      </View>
    );
  }
  return (
    <View className="flex-row" style={{ paddingLeft: listIndent(block.depth) }}>
      {/* Wrapped lines hang under the text, not under the marker. */}
      {block.type === 'bullet' ? (
        <BulletMark depth={block.depth} />
      ) : (
        <Text className={`text-accent ${NOTE_TEXT_CLASS}`} style={{ width: NUMBER_COLUMN_PX }}>
          {`${block.number}.`}
        </Text>
      )}
      <Text className={`flex-1 ${NOTE_TEXT_CLASS}`}>
        <Spans spans={block.spans} />
      </Text>
    </View>
  );
}

/** Notes as formatted text: headings, lists, checkboxes, links, bold and italic. */
export function MarkdownView({ source, onPressLine, onToggleTask }: MarkdownViewProps) {
  // The form re-renders on every key in its other fields; parse only when the notes change.
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <View>
      {blocks.map((block, line) =>
        onPressLine ? (
          <Pressable key={line} onPress={() => onPressLine(line)}>
            <Block
              block={block}
              first={line === 0}
              onToggleTask={onToggleTask ? () => onToggleTask(line) : undefined}
            />
          </Pressable>
        ) : (
          <Block key={line} block={block} first={line === 0} />
        ),
      )}
    </View>
  );
}
