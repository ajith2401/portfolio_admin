'use client';
// Tracks whether the editor holds unsaved work, and reports it to the dashboard so closing the
// dialog (Esc, backdrop, Cancel) or leaving the page can ask before discarding it.
//
// Two signals, either is enough:
//   1. the form fields (everything except the rich document) differ from what was loaded;
//   2. the user typed anywhere in the form, including the rich editor. The rich document is
//      normalised by the editor on mount, so comparing it would report changes nobody made.
import { useEffect, useRef, useState } from 'react';

const snapshot = (data) => {
  const { doc, contentFormat, ...rest } = data || {};
  return JSON.stringify(rest);
};

export function useDirtyTracking(formData, onDirtyChange) {
  const [baseline] = useState(() => snapshot(formData));
  const typed = useRef(false);

  useEffect(() => {
    onDirtyChange?.(typed.current || snapshot(formData) !== baseline);
  }, [formData, baseline, onDirtyChange]);

  const onInputCapture = () => {
    if (!typed.current) {
      typed.current = true;
      onDirtyChange?.(true);
    }
  };
  return { onInputCapture };
}
