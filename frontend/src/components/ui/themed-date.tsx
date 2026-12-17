"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toIso(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function parseIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [ys, ms, ds] = value.split("-").map(Number);
  const dt = new Date(ys, ms - 1, ds);
  if (dt.getFullYear() !== ys || dt.getMonth() !== ms - 1 || dt.getDate() !== ds) return null;
  return dt;
}

function formatDisplay(value: string) {
  const dt = parseIso(value);
  if (!dt) return "";
  return `${pad(dt.getDate())} ${MONTHS[dt.getMonth()].slice(0, 3)} ${dt.getFullYear()}`;
}

export function ThemedDateField({
  id,
  value,
  onChange,
  placeholder = "Select date",
  disabled,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = useMemo(() => parseIso(value), [value]);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const [cursor, setCursor] = useState(() => selected || today);

  useEffect(() => {
    if (!open) return;
    setCursor(parseIso(value) || new Date());
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const start = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();
    const items: Array<{ key: string; label: number; iso: string; outside: boolean }> = [];

    for (let i = start - 1; i >= 0; i -= 1) {
      const day = prevDays - i;
      const m = month === 0 ? 11 : month - 1;
      const y = month === 0 ? year - 1 : year;
      items.push({ key: `p-${day}`, label: day, iso: toIso(y, m, day), outside: true });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      items.push({ key: `c-${day}`, label: day, iso: toIso(year, month, day), outside: false });
    }
    let next = 1;
    while (items.length < 42) {
      const m = month === 11 ? 0 : month + 1;
      const y = month === 11 ? year + 1 : year;
      items.push({ key: `n-${next}`, label: next, iso: toIso(y, m, next), outside: true });
      next += 1;
    }
    return items;
  }, [cursor]);

  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div ref={rootRef} className={cn("relative w-full", open && "z-30", className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 text-[13px] text-left shadow-slim transition",
          "hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25",
          open && "border-primary ring-2 ring-primary/20",
          disabled && "cursor-not-allowed opacity-55"
        )}
      >
        <span className={cn("truncate", !value && "text-muted-foreground")}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 top-[calc(100%+4px)] z-40 w-[300px] rounded-xl border border-border bg-card p-3 shadow-[0_16px_40px_rgba(26,36,32,0.14)]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-primary hover:bg-primary-light"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-[13px] font-semibold text-foreground">
              {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
            </p>
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-primary hover:bg-primary-light"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-0.5">
            {DOW.map((d) => (
              <div key={d} className="py-1 text-center text-[11px] font-semibold text-muted-foreground">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg text-[13px] transition",
                    cell.outside && "text-muted-foreground/50",
                    !isSelected && !cell.outside && "text-foreground hover:bg-primary-light hover:text-primary-dark",
                    isToday && !isSelected && "ring-1 ring-primary/40",
                    isSelected && "bg-primary font-semibold text-white hover:bg-primary-dark"
                  )}
                >
                  {cell.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t border-border pt-2">
            <button
              type="button"
              className="rounded-md px-2 py-1 text-[12px] font-medium text-primary hover:bg-primary-light"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="rounded-md px-2 py-1 text-[12px] text-muted-foreground hover:bg-primary-light"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
