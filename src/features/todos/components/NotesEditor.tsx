import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, TextInput, type TextInputInstance } from 'react-native';

import {
  backspaceAtStart,
  inputSpill,
  parseBlocks,
  pressEnter,
  serializeBlocks,
  spillAfterCaret,
  typeInBlock,
  type BlockEdit,
  type Caret,
  type NoteBlock,
  type Spill,
} from '@/features/todos/noteBlocks';
import {
  headingLevel,
  NOTE_HEADING_CLASS,
  NOTE_HEADING_SPACE,
  NOTE_TEXT_CLASS,
} from '@/features/todos/noteType';
import { palette } from '@/theme/palette';

let lastBlockId = 0;
const newId = () => `note-${++lastBlockId}`;

/** How long a blurred line waits for another line to take focus before editing counts as done. */
const BLUR_GRACE_MS = 150;

/** A second Enter on the same line within this time is the key's release, not a new Enter. */
const REPEAT_SUBMIT_MS = 250;

/**
 * Looks the same but is a change of text style, so Android measures the input from the text it is
 * given instead of from its own copy of what was typed (which only a keystroke refreshes).
 */
const REMEASURE = { textTransform: 'none' } as const;

interface Selection {
  start: number;
  end: number;
}

interface LineInputProps {
  block: NoteBlock;
  first: boolean;
  placeholder: string;
  /** Set when an edit put the caret somewhere in this line. */
  caret: Caret | null;
  /** For the render before an edit of this line: see `REMEASURE`. */
  remeasure: boolean;
  onChangeText: (id: string, text: string) => void;
  onSubmit: (id: string) => void;
  onBackspace: (id: string) => void;
  onSelection: (id: string, selection: Selection) => void;
  onFocus: (id: string) => void;
  onBlur: (id: string) => void;
}

/** One line in its own input: a heading only differs in type, so typing never restyles text. */
function LineInput({
  block,
  first,
  placeholder,
  caret,
  remeasure,
  onChangeText,
  onSubmit,
  onBackspace,
  onSelection,
  onFocus,
  onBlur,
}: LineInputProps) {
  const input = useRef<TextInputInstance>(null);

  useLayoutEffect(() => {
    if (!caret) return;
    input.current?.focus();
    input.current?.setSelection(caret.at, caret.at);
  }, [caret]);

  const level = block.hashes ? headingLevel(block.hashes) : null;
  const type = level
    ? `${NOTE_HEADING_CLASS[level]} ${first ? '' : NOTE_HEADING_SPACE[level]}`
    : NOTE_TEXT_CLASS;
  return (
    <TextInput
      ref={input}
      accessibilityLabel={level ? `Kop ${level}` : 'Notitieregel'}
      className={`p-0 text-ink ${type}`}
      style={remeasure ? REMEASURE : undefined}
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
  );
}

const MemoLineInput = memo(LineInput);

interface NotesEditorProps {
  /** The notes when the editor opens; after that it keeps its own lines. */
  initial: string;
  /** The line to start in, with the caret at its end; without it the editor opens unfocused. */
  focusLine?: number;
  onChange: (notes: string) => void;
  /** A line took focus. */
  onStart: () => void;
  /** No line has focus anymore. */
  onDone: () => void;
}

interface EditorState {
  blocks: NoteBlock[];
  caret: Caret | null;
  /** The line rendered with `REMEASURE`, before its edit. */
  remeasure: string | null;
}

/**
 * Notes edited line by line, one input per line. `# ` at the start of a line makes it a heading
 * as you type; Enter splits a line, Backspace at its start joins it to the line above. The input
 * typed in keeps the caret through both, so keys typed right after never land in another line.
 */
export function NotesEditor({ initial, focusLine, onChange, onStart, onDone }: NotesEditorProps) {
  const [state, setState] = useState<EditorState>(() => {
    const blocks = parseBlocks(initial, newId);
    const line =
      focusLine === undefined ? undefined : blocks[Math.min(focusLine, blocks.length - 1)];
    return { blocks, caret: line ? { id: line.id, at: line.text.length } : null, remeasure: null };
  });
  // Event handlers read and write the lines here: several events can arrive before a render.
  const blocks = useRef(state.blocks);
  const selections = useRef(new Map<string, Selection>());
  const focused = useRef<string | null>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSubmit = useRef({ id: '', at: 0 });
  /** The line whose input may still show the text from before an edit. */
  const spill = useRef<Spill | null>(null);
  /** An edit waiting for the render that makes its line measure again (see `commit`). */
  const pending = useRef<BlockEdit | null>(null);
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

  useLayoutEffect(() => {
    const edit = pending.current;
    if (!edit) return;
    pending.current = null;
    // A caret still on its way to a line stays until that line has applied it.
    setState((previous) => ({
      blocks: edit.blocks,
      caret: edit.caret ?? previous.caret,
      remeasure: null,
    }));
    // The edit is queued together with a state change, so this runs after that render.
  }, [state]);

  /**
   * Shows an edit of the line `input` names, whose input shows `input.text`. If the edit gives the
   * line other text or another style, Android would size it from what the input showed; one render
   * of that text with `REMEASURE` first makes it measure the edit itself.
   */
  const commit = useCallback((edit: BlockEdit, input: { id: string; text: string }) => {
    if (edit.blocks === blocks.current) return;
    const before = blocks.current.find((block) => block.id === input.id);
    const after = edit.blocks.find((block) => block.id === input.id);
    blocks.current = edit.blocks;
    if (before && after && (after.text !== input.text || after.hashes !== before.hashes)) {
      pending.current = edit;
      setState((previous) => ({
        ...previous,
        blocks: previous.blocks.map((block) =>
          block.id === input.id ? { ...block, text: input.text } : block,
        ),
        remeasure: input.id,
      }));
    } else {
      setState((previous) => ({
        blocks: edit.blocks,
        caret: edit.caret ?? previous.caret,
        remeasure: null,
      }));
    }
    callbacks.current.onChange(serializeBlocks(edit.blocks));
  }, []);

  const handleChangeText = useCallback(
    (id: string, text: string) => {
      const typed = typeInBlock(blocks.current, id, text, newId, spill.current);
      spill.current = typed.spill;
      commit(typed.edit, { id, text });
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
      commit(edit, { id, text: line.text });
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
      commit(edit, { id, text: line.text });
    },
    [commit],
  );

  const handleSelection = useCallback((id: string, selection: Selection) => {
    selections.current.set(id, selection);
    spill.current = spillAfterCaret(spill.current, id, selection.end);
  }, []);

  const handleFocus = useCallback((id: string) => {
    focused.current = id;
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

  /** A tap below the lines puts the caret at the end of the last one. */
  function focusEnd() {
    const last = blocks.current[blocks.current.length - 1];
    if (last)
      setState((previous) => ({ ...previous, caret: { id: last.id, at: last.text.length } }));
  }

  return (
    <Pressable
      accessibilityLabel="Notities"
      onPress={focusEnd}
      className="min-h-24 border-t border-line py-3"
    >
      {state.blocks.map((block, index) => (
        <MemoLineInput
          key={block.id}
          block={block}
          first={index === 0}
          // An empty input measures shorter than a line of text; a blank placeholder evens it out.
          placeholder={state.blocks.length === 1 ? 'Notities' : ' '}
          caret={state.caret?.id === block.id ? state.caret : null}
          remeasure={state.remeasure === block.id}
          onChangeText={handleChangeText}
          onSubmit={handleSubmit}
          onBackspace={handleBackspace}
          onSelection={handleSelection}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      ))}
    </Pressable>
  );
}
