import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, TextInput, View, type TextInputInstance } from 'react-native';

import { Text } from '@/components/Text';
import { BulletMark } from '@/features/notes/components/BulletMark';
import { TaskBox } from '@/features/notes/components/TaskBox';
import { depthOf } from '@/features/notes/markdown';
import {
  backspaceAtStart,
  inputSpill,
  parseBlocks,
  pressEnter,
  serializeBlocks,
  spillAfterCaret,
  toggleBlock,
  typeInBlock,
  type BlockEdit,
  type Caret,
  type NoteBlock,
  type Spill,
} from '@/features/notes/noteBlocks';
import {
  headingLevel,
  listIndent,
  NOTE_FIELD_CLASS,
  NOTE_HEADING_BELOW,
  NOTE_HEADING_CLASS,
  NOTE_HEADING_SPACE,
  NOTE_TEXT_CLASS,
} from '@/features/notes/noteType';
import { palette } from '@/theme/palette';

let lastBlockId = 0;
const newId = () => `note-${++lastBlockId}`;

/** How long a blurred line waits for another line to take focus before editing counts as done. */
const BLUR_GRACE_MS = 150;

/** A second Enter on the same line within this time is the key's release, not a new Enter. */
const REPEAT_SUBMIT_MS = 250;

/**
 * Room under the active line's text, more than a row of any type. The keyboard's return key types a
 * line break into the input before the editor splits the line; without room for the new row the
 * input would scroll its text out of sight until the split.
 */
const ROW_ROOM = 40;

interface Selection {
  start: number;
  end: number;
}

interface LineInputProps {
  block: NoteBlock;
  first: boolean;
  placeholder?: string;
  /** Set when an edit put the caret somewhere in this line. */
  caret: Caret | null;
  /** The line typed in: its input reaches `ROW_ROOM` below its text. */
  active: boolean;
  onChangeText: (id: string, text: string) => void;
  onSubmit: (id: string) => void;
  onBackspace: (id: string) => void;
  onSelection: (id: string, selection: Selection) => void;
  onFocus: (id: string) => void;
  onBlur: (id: string) => void;
  onToggle: (id: string) => void;
}

/**
 * One line in its own input: a heading only differs in type, so typing never restyles text. A list
 * line has its marker beside the input, which stays the same input when the marker comes or goes.
 */
function LineInput({
  block,
  first,
  placeholder,
  caret,
  active,
  onChangeText,
  onSubmit,
  onBackspace,
  onSelection,
  onFocus,
  onBlur,
  onToggle,
}: LineInputProps) {
  const input = useRef<TextInputInstance>(null);

  useLayoutEffect(() => {
    if (!caret) return;
    input.current?.focus();
    input.current?.setSelection(caret.at, caret.at);
  }, [caret]);

  const level = block.hashes ? headingLevel(block.hashes) : null;
  const type = level ? NOTE_HEADING_CLASS[level] : NOTE_TEXT_CLASS;
  const { mark } = block;
  const depth = mark ? depthOf(mark.indent) : 0;
  const isTask = mark?.checked !== undefined;
  const space = level
    ? `${first ? '' : NOTE_HEADING_SPACE[level]} ${NOTE_HEADING_BELOW[level]}`
    : isTask
      ? 'py-0.5'
      : '';
  return (
    <View className={`flex-row ${space}`} style={{ paddingLeft: listIndent(depth) }}>
      {mark?.checked !== undefined ? (
        <TaskBox checked={mark.checked} label={block.text} onToggle={() => onToggle(block.id)} />
      ) : mark ? (
        <BulletMark depth={depth} />
      ) : null}
      <View className="flex-1">
        {/* The line's height comes from this hidden copy of its text: Android sizes an input from what
          was typed into it, which can be ahead of the line (a line break that is about to go). */}
        <Text
          className={`opacity-0 ${type}`}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {block.text || ' '}
        </Text>
        <TextInput
          ref={input}
          accessibilityLabel={level ? `Kop ${level}` : isTask ? 'Taak' : 'Notitieregel'}
          className={`absolute inset-x-0 top-0 p-0 font-sans ${mark?.checked ? 'text-ink-subtle' : 'text-ink'} ${type}`}
          style={{ bottom: active ? -ROW_ROOM : 0 }}
          value={block.text}
          placeholder={placeholder}
          placeholderTextColor={palette.ink.subtle}
          // Wraps long lines. "none" keeps the keyboard's return key (submitting shows a done tick);
          // it types a line break that the editor splits off. A hardware Enter submits instead.
          multiline
          scrollEnabled={false}
          submitBehavior="submit"
          returnKeyType="none"
          textAlignVertical="top"
          onChangeText={(text) => onChangeText(block.id, text)}
          onSubmitEditing={() => onSubmit(block.id)}
          onKeyPress={(event) => {
            if (event.nativeEvent.key === 'Backspace') onBackspace(block.id);
          }}
          onSelectionChange={(event) => onSelection(block.id, event.nativeEvent.selection)}
          onFocus={() => onFocus(block.id)}
          onBlur={() => onBlur(block.id)}
        />
      </View>
    </View>
  );
}

const MemoLineInput = memo(LineInput);

interface NotesEditorProps {
  /** The notes when the editor opens; after that it keeps its own lines. */
  initial: string;
  /** The line to start in, with the caret at its end; without it the editor opens unfocused. */
  focusLine?: number;
  /** Shown while there is nothing yet. */
  placeholder: string;
  onChange: (notes: string) => void;
  /** A line took focus. */
  onStart: () => void;
  /** No line has focus anymore. */
  onDone: () => void;
}

interface EditorState {
  blocks: NoteBlock[];
  caret: Caret | null;
  /** The line that last took focus. */
  active: string | null;
}

/**
 * Notes edited line by line, one input per line. `# ` at the start of a line makes it a heading
 * as you type, `- ` a bullet and `[]` with a space or Enter a checkbox; Enter splits a line, Backspace at its start joins it to the line above. The input
 * typed in keeps the caret through both, so keys typed right after never land in another line.
 */
export function NotesEditor({
  initial,
  focusLine,
  placeholder,
  onChange,
  onStart,
  onDone,
}: NotesEditorProps) {
  const [state, setState] = useState<EditorState>(() => {
    const blocks = parseBlocks(initial, newId);
    const line =
      focusLine === undefined ? undefined : blocks[Math.min(focusLine, blocks.length - 1)];
    return { blocks, caret: line ? { id: line.id, at: line.text.length } : null, active: null };
  });
  // Event handlers read and write the lines here: several events can arrive before a render.
  const blocks = useRef(state.blocks);
  const selections = useRef(new Map<string, Selection>());
  const focused = useRef<string | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSubmit = useRef({ id: '', at: 0 });
  /** The line whose input may still show the text from before an edit. */
  const spill = useRef<Spill | null>(null);
  const callbacks = useRef({ onChange, onStart, onDone });

  useEffect(() => {
    callbacks.current = { onChange, onStart, onDone };
  });

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  const commit = useCallback((edit: BlockEdit) => {
    if (edit.blocks === blocks.current) return;
    blocks.current = edit.blocks;
    // A caret still on its way to a line stays until that line has applied it.
    setState((previous) => ({
      ...previous,
      blocks: edit.blocks,
      caret: edit.caret ?? previous.caret,
    }));
    callbacks.current.onChange(serializeBlocks(edit.blocks));
  }, []);

  const handleChangeText = useCallback(
    (id: string, text: string) => {
      const typed = typeInBlock(blocks.current, id, text, newId, spill.current);
      spill.current = typed.spill;
      commit(typed.edit);
    },
    [commit],
  );

  const handleSubmit = useCallback(
    (id: string) => {
      // A hardware Enter submits a multiline input twice, on key down and key up.
      const now = Date.now();
      if (lastSubmit.current.id === id && now - lastSubmit.current.at < REPEAT_SUBMIT_MS) return;
      lastSubmit.current = { id, at: now };
      const line = blocks.current.find((block) => block.id === id);
      if (!line) return;
      const length = line.text.length;
      const selection = selections.current.get(id) ?? { start: length, end: length };
      const edit = pressEnter(blocks.current, id, selection, newId);
      spill.current = inputSpill(id, line.text, edit.blocks);
      commit(edit);
    },
    [commit],
  );

  const handleBackspace = useCallback(
    (id: string) => {
      const line = blocks.current.find((block) => block.id === id);
      if (!line) return;
      const selection = selections.current.get(id) ?? (line.text ? null : { start: 0, end: 0 });
      if (selection?.start !== 0 || selection.end !== 0) return;
      const edit = backspaceAtStart(blocks.current, id);
      spill.current = inputSpill(id, line.text, edit.blocks);
      commit(edit);
    },
    [commit],
  );

  const handleSelection = useCallback((id: string, selection: Selection) => {
    selections.current.set(id, selection);
    spill.current = spillAfterCaret(spill.current, id, selection.end);
  }, []);

  const handleFocus = useCallback((id: string) => {
    focused.current = id;
    setState((previous) => (previous.active === id ? previous : { ...previous, active: id }));
    callbacks.current.onStart();
  }, []);

  const handleBlur = useCallback((id: string) => {
    if (focused.current === id) focused.current = null;
    // Once the caret has left, the input has had its text replaced and gets no more keys.
    if (spill.current?.id === id) spill.current = null;
    if (blurTimer.current) clearTimeout(blurTimer.current);
    blurTimer.current = setTimeout(() => {
      if (focused.current === null) callbacks.current.onDone();
    }, BLUR_GRACE_MS);
  }, []);

  const handleToggle = useCallback(
    (id: string) => commit({ blocks: toggleBlock(blocks.current, id), caret: null }),
    [commit],
  );

  /** A tap anywhere below the lines puts the caret at the end of the last one. */
  function focusEnd() {
    const last = blocks.current[blocks.current.length - 1];
    if (!last) return;
    // After Back closed the keyboard the line still has focus, and focusing it again would not open
    // the keyboard.
    if (!Keyboard.isVisible()) TextInput.State.currentlyFocusedInput()?.blur();
    setState((previous) => ({ ...previous, caret: { id: last.id, at: last.text.length } }));
  }

  return (
    <Pressable accessibilityLabel="Notities" onPress={focusEnd} className={NOTE_FIELD_CLASS}>
      {state.blocks.map((block, index) => (
        <MemoLineInput
          key={block.id}
          block={block}
          first={index === 0}
          placeholder={state.blocks.length === 1 && !block.mark ? placeholder : undefined}
          caret={state.caret?.id === block.id ? state.caret : null}
          active={state.active === block.id}
          onChangeText={handleChangeText}
          onSubmit={handleSubmit}
          onBackspace={handleBackspace}
          onSelection={handleSelection}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onToggle={handleToggle}
        />
      ))}
    </Pressable>
  );
}
