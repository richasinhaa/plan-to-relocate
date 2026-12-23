"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

export type DropdownOption = { value: string; label: string; disabled?: boolean; note?: string; /** Heading shown above the first option of each group. */ group?: string };

type Props = {
  options: DropdownOption[];
  /** Controlled value; leave out and use defaultValue inside forms. */
  value?: string;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  /** Form field name: the value is sent like a normal select. */
  name?: string;
  form?: string;
  required?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /** Classes for the button, to match the form it sits in. */
  className?: string;
  /** Width of the open list when it should be wider than the button. */
  menuClassName?: string;
};

/**
 * The site's dropdown, used instead of the browser's own select (which on iPhone opens a grey system menu that looks out
 * of place). Works with a mouse, touch and the keyboard, opens upward near the bottom of the screen, and posts its
 * value with forms.
 */
export function Dropdown({ options, value, defaultValue, onChange, name, form, required, placeholder = "Choose one", ariaLabel, ariaLabelledBy, className, menuClassName }: Props) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selected = options.find((o) => o.value === current);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);

  const choose = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
    setOpen(false);
    button.current?.focus();
  };

  const show = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) setUp(window.innerHeight - r.bottom < 300 && r.top > window.innerHeight - r.bottom);
    const i = options.findIndex((o) => o.value === current);
    setActive(i >= 0 ? i : enabled[0] ?? -1);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    list.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const move = (step: number) => {
    if (!enabled.length) return;
    const at = enabled.indexOf(active);
    setActive(enabled[Math.min(enabled.length - 1, Math.max(0, at < 0 ? 0 : at + step))]);
  };

  const onListKey = (e: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "ArrowDown") move(1);
      else if (e.key === "ArrowUp") move(-1);
      else setActive((e.key === "Home" ? enabled[0] : enabled.at(-1)) ?? -1);
    }
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (active >= 0 && !options[active].disabled) choose(options[active].value);
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key.length === 1) {
      const k = e.key.toLowerCase();
      const hit = enabled.find((i) => options[i].label.toLowerCase().startsWith(k) && i > active) ?? enabled.find((i) => options[i].label.toLowerCase().startsWith(k));
      if (hit !== undefined) setActive(hit);
    }
  };

  return (
    <div ref={root} className="relative min-w-0">
      {name && (
        // Sent with the form; also lets the browser ask for a choice when the field is required.
        <input
          tabIndex={-1}
          aria-hidden
          name={name}
          form={form}
          required={required}
          value={current}
          onChange={() => {}}
          onFocus={() => button.current?.focus()}
          className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
        />
      )}
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
        className={`flex w-full min-w-0 items-center justify-between gap-2 border bg-white text-left transition ${open ? "border-navy-700 ring-2 ring-navy-700/15" : "border-slate-300 hover:border-slate-400"} ${className ?? "mt-1 rounded-xl px-3 py-2.5 text-base"}`}
      >
        <span className={`truncate ${selected && selected.value !== "" ? "font-medium text-navy-900" : "text-slate-500"}`}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={`size-4 shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          onKeyDown={onListKey}
          className={`absolute z-50 max-h-72 min-w-full overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-1.5 text-left shadow-xl shadow-navy-900/10 outline-none ${up ? "bottom-full mb-2" : "top-full mt-2"} ${menuClassName ?? "left-0 right-0"}`}
        >
          {options.map((o, i) => [
            o.group && o.group !== options[i - 1]?.group && (
              <li key={`g-${o.group}`} role="presentation" className={`px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 ${i ? "mt-1.5 border-t border-slate-100 pt-3" : "pt-1.5"}`}>
                {o.group}
              </li>
            ),
            <li
              key={`${o.value}-${i}`}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={o.value === current}
              aria-disabled={o.disabled || undefined}
              onMouseEnter={() => !o.disabled && setActive(i)}
              onClick={() => !o.disabled && choose(o.value)}
              className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] leading-snug ${
                o.disabled ? "cursor-default text-slate-400" : `cursor-pointer ${i === active ? "bg-mist-50" : ""} ${o.value === current ? "font-semibold text-navy-900" : "text-slate-700"}`
              }`}
            >
              <span>{o.label}</span>
              {o.note ? <span className="shrink-0 text-xs text-slate-400">{o.note}</span> : o.value === current && <Check className="size-4 shrink-0 text-orange-600" aria-hidden />}
            </li>,
          ])}
        </ul>
      )}
    </div>
  );
}
