import React, { useState, useEffect, useMemo } from 'react';

const ACCENT_STYLES = {
  emerald: {
    nameGradient: 'from-emerald-600 to-teal-500 dark:from-emerald-400 dark:to-cyan-300',
    badge: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80',
    cursor: 'bg-emerald-500 dark:bg-emerald-400'
  },
  indigo: {
    nameGradient: 'from-thapar-600 to-indigo-500 dark:from-indigo-400 dark:to-cyan-300',
    badge: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/80',
    cursor: 'bg-indigo-500 dark:bg-indigo-400'
  },
  rose: {
    nameGradient: 'from-rose-600 to-amber-500 dark:from-rose-400 dark:to-amber-300',
    badge: 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/80',
    cursor: 'bg-rose-500 dark:bg-rose-400'
  }
};

export default function TypingGreeting({
  name,
  batch,
  fallbackName = 'Student',
  badgeText = 'Live Desk',
  accent = 'emerald',
  messages: customMessages
}) {
  const displayName = useMemo(() => {
    const trimmed = (name || '').trim();
    if (!trimmed) return fallbackName;
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }, [name, fallbackName]);

  const messages = useMemo(() => {
    if (Array.isArray(customMessages) && customMessages.length > 0) {
      return customMessages;
    }
    return [
      `Welcome back! Your ${batch ? `Batch ${batch} ` : ''}timetable & live alerts are ready.`,
      'Search any classroom or subject across campus in seconds.',
      'Stay ahead with real-time countdowns & 15-min class reminders.'
    ];
  }, [batch, customMessages]);

  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.emerald;

  const [msgIndex, setMsgIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setMsgIndex(0);
    setTypedText('');
    setIsDeleting(false);
  }, [messages]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTypedText(messages[0]);
      return;
    }

    const currentMessage = messages[msgIndex % messages.length];
    let timeoutId;

    if (!isDeleting && typedText === currentMessage) {
      timeoutId = setTimeout(() => setIsDeleting(true), 2400);
    } else if (isDeleting && typedText === '') {
      timeoutId = setTimeout(() => {
        setIsDeleting(false);
        setMsgIndex((prev) => (prev + 1) % messages.length);
      }, 280);
    } else {
      const nextLength = isDeleting ? typedText.length - 1 : typedText.length + 1;
      const delay = isDeleting ? 18 : 34;
      timeoutId = setTimeout(() => {
        setTypedText(currentMessage.slice(0, nextLength));
      }, delay);
    }

    return () => clearTimeout(timeoutId);
  }, [typedText, isDeleting, msgIndex, messages]);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
          Hi,{' '}
          <span className={`bg-gradient-to-r ${theme.nameGradient} bg-clip-text text-transparent`}>
            {displayName}
          </span>
        </span>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${theme.badge}`}
        >
          {badgeText}
        </span>
      </div>

      {/* Fixed min-height prevents layout shift during typing transition */}
      <div className="min-h-[1.5rem] flex items-center">
        <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
          <span>{typedText}</span>
          <span
            aria-hidden="true"
            className={`inline-block w-[2px] h-4 ml-0.5 align-middle animate-cursor-blink ${theme.cursor}`}
          />
        </p>
      </div>
    </div>
  );
}
