// src/components/ui/dialog.jsx
'use client';

import React, { createContext, useContext, useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const TitleIdContext = createContext(undefined);

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

export const Dialog = ({ open, onOpenChange, children }) => {
  const dialogRef = useRef(null);
  const titleId = useId();

  // Keyboard users stay inside the modal: focus moves in on open, Tab/Shift+Tab wrap around,
  // and focus goes back to whatever opened the dialog when it closes (WCAG 2.4.3).
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const node = dialogRef.current;
    node?.focus();
    const trapTab = (e) => {
      if (e.key !== 'Tab' || !node) return;
      const items = [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        node.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!node.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (active === first || active === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trapTab);
    return () => {
      document.removeEventListener('keydown', trapTab);
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, [open]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onOpenChange?.(false);
      }
    };

    if (open) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onOpenChange?.(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-auto bg-white rounded-lg shadow-xl m-4"
      >
        <TitleIdContext.Provider value={titleId}>{children}</TitleIdContext.Provider>
      </div>
    </div>
  );
};

export const DialogContent = ({ children, className = '' }) => {
  return <div className={`p-6 ${className}`}>{children}</div>;
};

export const DialogHeader = ({ children, className = '' }) => {
  return <div className={`mb-6 ${className}`}>{children}</div>;
};

export const DialogTitle = ({ children, className = '' }) => {
  const id = useContext(TitleIdContext);
  return (
    <h2 id={id} className={`text-xl font-semibold ${className}`}>
      {children}
    </h2>
  );
};

export const DialogDescription = ({ children, className = '' }) => {
  return <p className={`text-sm text-gray-500 mt-2 ${className}`}>{children}</p>;
};

export const DialogTrigger = ({ children, asChild }) => {
  return children;
};