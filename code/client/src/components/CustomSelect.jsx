import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search } from 'lucide-react';

const ACCENT_STYLES = {
  thapar: {
    openTrigger: 'border-thapar-500 ring-2 ring-thapar-500/20',
    hoverTrigger: 'hover:border-thapar-400 dark:hover:border-thapar-600',
    icon: 'text-thapar-500',
    activeOption: 'bg-thapar-50 text-thapar-700 dark:bg-thapar-950/75 dark:text-thapar-300',
    activeBadge: 'bg-thapar-100 dark:bg-thapar-900/70 text-thapar-700 dark:text-thapar-300',
    check: 'text-thapar-600 dark:text-thapar-400'
  },
  indigo: {
    openTrigger: 'border-indigo-500 ring-2 ring-indigo-500/20',
    hoverTrigger: 'hover:border-indigo-400 dark:hover:border-indigo-600',
    icon: 'text-indigo-500',
    activeOption: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/75 dark:text-indigo-300',
    activeBadge: 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300',
    check: 'text-indigo-600 dark:text-indigo-400'
  },
  emerald: {
    openTrigger: 'border-emerald-500 ring-2 ring-emerald-500/20',
    hoverTrigger: 'hover:border-emerald-400 dark:hover:border-emerald-600',
    icon: 'text-emerald-500',
    activeOption: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    activeBadge: 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300',
    check: 'text-emerald-600 dark:text-emerald-400'
  },
  rose: {
    openTrigger: 'border-rose-500 ring-2 ring-rose-500/20',
    hoverTrigger: 'hover:border-rose-400 dark:hover:border-rose-600',
    icon: 'text-rose-500',
    activeOption: 'bg-rose-50 text-rose-700 dark:bg-rose-950/75 dark:text-rose-300',
    activeBadge: 'bg-rose-100 dark:bg-rose-900/70 text-rose-700 dark:text-rose-300',
    check: 'text-rose-600 dark:text-rose-400'
  }
};

export default function CustomSelect({
  label,
  options = [],
  value,
  onChange,
  icon: Icon,
  placeholder = 'Select...',
  accent = 'thapar',
  size = 'md',
  searchable,
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState(null);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.thapar;
  const enableSearch = searchable !== undefined ? searchable : options.length > 7;

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? opt
          : { label: String(opt), value: opt }
      ),
    [options]
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);
  const selectedLabel = selectedOption ? selectedOption.label : placeholder;

  const filteredOptions = useMemo(() => {
    if (!enableSearch || !query.trim()) return normalizedOptions;
    const q = query.trim().toLowerCase();
    return normalizedOptions.filter(
      (opt) =>
        (opt.label || '').toLowerCase().includes(q) ||
        (opt.sublabel || '').toLowerCase().includes(q) ||
        (opt.badge || '').toLowerCase().includes(q)
    );
  }, [normalizedOptions, enableSearch, query]);

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (rect.bottom < 20 || rect.top > window.innerHeight - 10) {
      setIsOpen(false);
      return;
    }

    const margin = 12;
    const gap = 8;
    const viewportW = window.innerWidth;
    const desiredWidth = Math.min(viewportW - margin * 2, Math.max(rect.width, 200));
    const clampedLeft = Math.max(margin, Math.min(rect.left, viewportW - desiredWidth - margin));

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;

    if (openUp) {
      setMenuStyle({
        position: 'fixed',
        left: `${clampedLeft}px`,
        width: `${desiredWidth}px`,
        bottom: `${window.innerHeight - rect.top + gap}px`,
        maxHeight: `${Math.min(280, Math.max(130, spaceAbove - gap))}px`
      });
    } else {
      setMenuStyle({
        position: 'fixed',
        left: `${clampedLeft}px`,
        width: `${desiredWidth}px`,
        top: `${rect.bottom + gap}px`,
        maxHeight: `${Math.min(280, Math.max(130, spaceBelow - gap))}px`
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return undefined;
    }
    updateMenuPosition();

    const handleScroll = (event) => {
      if (menuRef.current && menuRef.current.contains(event.target)) return;
      updateMenuPosition();
    };

    const handleResize = () => updateMenuPosition();
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    function handleClickOutside(event) {
      const inTrigger = containerRef.current && containerRef.current.contains(event.target);
      const inMenu = menuRef.current && menuRef.current.contains(event.target);
      if (!inTrigger && !inMenu) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
  };

  const triggerPadding = size === 'sm' ? 'px-3.5 py-2.5' : 'px-4 py-3';

  return (
    <div className={`relative w-full ${isOpen ? 'z-40' : ''}`} ref={containerRef}>
      {label && (
        <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        ref={triggerRef}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full ${triggerPadding} rounded-2xl bg-slate-50/95 dark:bg-slate-900/95 border text-xs font-bold flex items-center justify-between gap-2 transition-all duration-200 select-none text-left ${
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        } ${
          isOpen
            ? `${theme.openTrigger} bg-white dark:bg-darkcard shadow-md`
            : `border-slate-200/85 dark:border-slate-800 ${theme.hoverTrigger} hover:bg-white dark:hover:bg-darkcard`
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {Icon && <Icon className={`w-4 h-4 shrink-0 ${theme.icon}`} />}
          <span
            className={`truncate ${
              selectedOption
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-400 dark:text-slate-500 font-semibold'
            }`}
          >
            {selectedLabel}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? `rotate-180 ${theme.icon}` : ''
          }`}
        />
      </button>

      {/* Portaled Glassmorphic Menu */}
      {isOpen &&
        menuStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="flex flex-col bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 rounded-2xl shadow-2xl shadow-slate-950/25 z-[90] overflow-hidden animate-in"
          >
            {enableSearch && (
              <div className="p-2 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter options..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  />
                </div>
              </div>
            )}

            <div className="py-1.5 px-1.5 overflow-y-auto flex-1 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <div className="py-4 px-3 text-center text-xs text-slate-400">
                  No matching options
                </div>
              ) : (
                filteredOptions.map((option, idx) => {
                  const isSelected = option.value === value;
                  return (
                    <button
                      key={`${String(option.value)}-${idx}`}
                      type="button"
                      onClick={() => handleSelect(option.value)}
                      className={`w-full text-left flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                        isSelected
                          ? `${theme.activeOption} font-extrabold`
                          : 'text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100/90 dark:hover:bg-slate-800/80 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate">{option.label}</span>
                          {option.badge && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                                isSelected
                                  ? theme.activeBadge
                                  : 'bg-slate-200/75 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {option.badge}
                            </span>
                          )}
                        </div>
                        {option.sublabel && (
                          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {option.sublabel}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <Check className={`w-4 h-4 shrink-0 ${theme.check}`} />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
