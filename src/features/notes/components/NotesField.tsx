import { useState } from 'react';
import { Pressable } from 'react-native';

import { MarkdownView } from '@/features/notes/components/MarkdownView';
import { NotesEditor } from '@/features/notes/components/NotesEditor';
import { toggleTask } from '@/features/notes/markdown';
import { NOTE_FIELD_CLASS } from '@/features/notes/noteType';

interface NotesFieldProps {
  value: string;
  onChange: (notes: string) => void;
  /** A checkbox was tapped while reading; gets the notes with it toggled. */
  onToggleTask: (notes: string) => void;
  placeholder?: string;
}

/** While editing: the line to start in. */
interface Editing {
  line?: number;
}

/**
 * Notes as markdown: formatted to read, tap a line to edit it there, below the text to go on at its
 * end, or a checkbox to check it.
 */
export function NotesField({
  value,
  onChange,
  onToggleTask,
  placeholder = 'Notities',
}: NotesFieldProps) {
  const [editing, setEditing] = useState<Editing | null>(null);

  if (!editing && value.trim()) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notities bewerken"
        onPress={() => setEditing({ line: value.split('\n').length - 1 })}
        className={NOTE_FIELD_CLASS}
      >
        <MarkdownView
          source={value}
          onPressLine={(line) => setEditing({ line })}
          onToggleTask={(line) => onToggleTask(toggleTask(value, line))}
        />
      </Pressable>
    );
  }
  return (
    <NotesEditor
      initial={value}
      focusLine={editing?.line}
      placeholder={placeholder}
      onChange={onChange}
      onStart={() => setEditing((current) => current ?? {})}
      onDone={() => setEditing(null)}
    />
  );
}
