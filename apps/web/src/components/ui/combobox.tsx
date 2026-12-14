'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Texto adicional que participa en la búsqueda (p. ej. departamento). */
  keywords?: string;
  /** Texto secundario mostrado en la lista (p. ej. el departamento). */
  hint?: string;
}

interface ComboboxProps {
  name: string;
  options: ComboboxOption[];
  placeholder?: string;
  /** Opción "sin selección" (p. ej. "Mi propia ficha"). */
  emptyOption?: { value: string; label: string } | null;
  required?: boolean;
  defaultValue?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Selector desplegable con búsqueda inteligente: filtra en vivo por
 * cualquier parte del texto (ficha, nombre, apellido, departamento),
 * sin distinguir acentos ni mayúsculas.
 */
export function Combobox({
  name,
  options,
  placeholder = 'Buscar…',
  emptyOption = null,
  required = false,
  defaultValue = '',
  id,
  disabled = false,
  className,
}: ComboboxProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return options;
    return options.filter((o) => {
      if (normalize(o.label).includes(q)) return true;
      if (o.keywords && normalize(o.keywords).includes(q)) return true;
      return false;
    });
  }, [options, query]);

  const selectedOption = options.find((o) => o.value === selected);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    setHighlight(0);
  }, [query]);

  function select(value: string) {
    setSelected(value);
    setQuery('');
    setOpen(false);
    setHighlight(0);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, Math.max(filtered.length - 1, 0)));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
      return;
    }
    if (event.key === 'Enter') {
      if (open && filtered[highlight]) {
        event.preventDefault();
        select(filtered[highlight].value);
      }
      return;
    }
    if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  const shownValue = open ? query : (selectedOption?.label ?? '');

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <input type="hidden" name={name} value={selected} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={shownValue}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={cn(
            'flex h-9 w-full rounded-md border border-input bg-transparent pl-8 pr-8 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            required && !selected && 'border-destructive',
          )}
        />
        <ChevronsUpDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>

      {open ? (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {emptyOption ? (
            <li role="option" aria-selected={selected === emptyOption.value}>
              <button
                type="button"
                onClick={() => select(emptyOption.value)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted',
                  selected === emptyOption.value && 'font-medium',
                )}
              >
                <span className="flex-1 truncate">{emptyOption.label}</span>
                {selected === emptyOption.value ? <Check className="size-4" /> : null}
              </button>
            </li>
          ) : null}

          {filtered.map((o, i) => (
            <li key={o.value} role="option" aria-selected={selected === o.value}>
              <button
                type="button"
                onMouseEnter={() => setHighlight(i)}
                onClick={() => select(o.value)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm',
                  i === highlight ? 'bg-muted' : 'hover:bg-muted',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.label}</span>
                  {o.hint ? (
                    <span className="block truncate text-xs text-muted-foreground">{o.hint}</span>
                  ) : null}
                </span>
                {selected === o.value ? <Check className="size-4 shrink-0" /> : null}
              </button>
            </li>
          ))}

          {filtered.length === 0 ? (
            <li className="px-2 py-2 text-sm text-muted-foreground">
              Sin resultados para «{query}».
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
