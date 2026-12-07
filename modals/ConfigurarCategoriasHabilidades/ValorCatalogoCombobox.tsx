import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { MdAdd, MdCheck, MdClose, MdKeyboardArrowDown } from 'react-icons/md';

export interface ValorCatalogoComboboxProps {
  value: string;
  options: string[];
  onChange: (nextValue: string) => void;
  onCreateCatalogValue?: (newValue: string) => void | Promise<any>;
  onDeleteCatalogValue?: (targetValue: string) => void | Promise<any>;
  placeholder?: string;
  ariaLabel?: string;
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const ValorCatalogoCombobox: React.FC<ValorCatalogoComboboxProps> = ({
  value,
  options,
  onChange,
  onCreateCatalogValue,
  onDeleteCatalogValue,
  placeholder = 'Seleccionar o crear valor...',
  ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasTypedFilter, setHasTypedFilter] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    openUpward: boolean;
  } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = useCallback(() => {
    if (!wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const estimatedHeight = 230;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const actualHeight = menuRef.current ? menuRef.current.offsetHeight : estimatedHeight;

    const width = Math.max(220, rect.width);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const top = openUpward
      ? Math.max(8, rect.top - actualHeight - 4)
      : Math.min(window.innerHeight - actualHeight - 8, rect.bottom + 4);

    setMenuPos({ top, left, width, openUpward });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
        setHasTypedFilter(false);
      }
    };

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      // Ignorar scroll horizontal interno del propio <input> o del menú desplegable
      if (
        target &&
        ((wrapRef.current && wrapRef.current.contains(target)) ||
          (menuRef.current && menuRef.current.contains(target)))
      ) {
        return;
      }
      if (wrapRef.current) {
        const rect = wrapRef.current.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          setIsOpen(false);
          setHasTypedFilter(false);
          return;
        }
        updatePosition();
      }
    };

    const handleResize = () => {
      updatePosition();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        setHasTypedFilter(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (isOpen && menuRef.current) {
      updatePosition();
    }
  }, [isOpen, options.length, value, updatePosition]);

  const filteredOptions = useMemo(() => {
    if (!hasTypedFilter || !value.trim()) {
      return options;
    }
    const q = normalize(value);
    return options.filter((opt) => normalize(opt).includes(q));
  }, [options, value, hasTypedFilter]);

  const trimmedValue = value.trim();
  const exactMatchExists = useMemo(
    () =>
      trimmedValue !== '' &&
      options.some((opt) => normalize(opt) === normalize(trimmedValue)),
    [options, trimmedValue]
  );

  const handleSelectOption = (opt: string) => {
    onChange(opt);
    setHasTypedFilter(false);
    setIsOpen(false);
  };

  const handleCreateNew = async () => {
    if (!trimmedValue) return;
    onChange(trimmedValue);
    setHasTypedFilter(false);
    setIsOpen(false);
    if (onCreateCatalogValue) {
      await onCreateCatalogValue(trimmedValue);
    }
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => {
            setHasTypedFilter(false);
            setIsOpen(true);
            updatePosition();
          }}
          onChange={(e) => {
            setHasTypedFilter(true);
            onChange(e.target.value);
            if (!isOpen) {
              setIsOpen(true);
              updatePosition();
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          autoComplete="off"
          className="w-full pl-2.5 pr-8 py-1.5 text-xs text-slate-800 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            setHasTypedFilter(false);
            setIsOpen((prev) => {
              const next = !prev;
              if (next) updatePosition();
              return next;
            });
          }}
          aria-label="Desplegar valores del área"
          className="absolute right-1.5 p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <MdKeyboardArrowDown
            className={`text-base transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`}
          />
        </button>
      </div>

      {mounted &&
        isOpen &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              left: `${menuPos.left}px`,
              width: `${menuPos.width}px`,
              zIndex: 10060,
            }}
            className="bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 max-h-60 flex flex-col text-xs"
          >
            {filteredOptions.length > 0 && (
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                Valores del área ({filteredOptions.length})
              </div>
            )}

            {filteredOptions.length > 0 && (
              <div className="overflow-y-auto max-h-40">
                {filteredOptions.map((opt) => {
                  const isSelected = normalize(opt) === normalize(value);
                  return (
                    <div
                      key={opt}
                      className={`flex items-center justify-between gap-1 px-2 py-1 mx-1 rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-blue-50 text-blue-800 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectOption(opt);
                        }}
                        className="flex items-start gap-1.5 flex-1 min-w-0 text-left py-0.5 cursor-pointer"
                      >
                        {isSelected && <MdCheck className="text-blue-600 shrink-0 text-sm mt-0.5" />}
                        <span className="break-words whitespace-normal leading-snug">{opt}</span>
                      </button>
                      {onDeleteCatalogValue && (
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onDeleteCatalogValue(opt);
                          }}
                          aria-label={`Quitar ${opt} del catálogo`}
                          title={`Quitar "${opt}" del catálogo del área`}
                          className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                        >
                          <MdClose className="text-xs" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {trimmedValue !== '' && !exactMatchExists && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleCreateNew();
                }}
                className="w-[calc(100%-0.5rem)] mx-1 mt-1 flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-left cursor-pointer border border-indigo-200/70 shrink-0"
              >
                <MdAdd className="text-sm shrink-0 mt-0.5" />
                <span className="break-words whitespace-normal leading-snug">
                  Crear &quot;{trimmedValue}&quot; para esta área
                </span>
              </button>
            )}

            {filteredOptions.length === 0 && (trimmedValue === '' || exactMatchExists) && (
              <div className="px-3 py-2 text-slate-400 italic">
                Escribe para crear el primer valor para esta área.
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export default ValorCatalogoCombobox;
