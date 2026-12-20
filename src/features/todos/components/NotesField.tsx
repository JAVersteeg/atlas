import { useState } from 'react';
import { Pressable } from 'react-native';

import { MarkdownView } from '@/features/todos/components/MarkdownView';
import { NotesEditor } from '@/features/todos/components/NotesEditor';

interface NotesFieldProps {
  value: string;
  onChange: (notes: string) => void;
}

/** While editing: the line to start in. */
interface Editing {
  line?: number;
}

/** Notes as markdown: formatted to read, tap a line to edit it there. */
export function NotesField({ value, onChange }: NotesFieldProps) {
  const [editing, setEditing] = useState<Editing | null>(null);

  if (!editing && value.trim()) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notities bewerken"
        onPress={() => setEditing({ line: value.split('\n').length - 1 })}
        className="min-h-24 border-t border-line py-3"
      >
        <MarkdownView source={value} onPressLine={(line) => setEditing({ line })} />
      </Pressable>
    );
  }
  return (
    <NotesEditor
      initial={value}
      focusLine={editing?.line}
      onChange={onChange}
      onStart={() => setEditing((current) => current ?? {})}
      onDone={() => setEditing(null)}
    />
  );
}
