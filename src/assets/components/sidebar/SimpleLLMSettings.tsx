// src/assets/components/chat/SimpleLLMSettings.tsx

/**
 * SimpleLLMSettings
 *
 * Purpose:
 * - Matches EXACT logic/structure/behavior of Settings.tsx
 * - Only displays:
 *      1. LLM dropdown
 *      2. Temperature slider (warm gradient)
 * - Emits: { LLM, temperature }
 *
 * Everything else remains the same.
 */

import { useEffect, useRef, useState } from 'react';
import styles from './SimpleLLMSettings.module.css';
import { UI } from '../config';
import InfoTooltip from '../common/InfoTooltip';

type SimpleState = {
  LLM: string;
  temperature: number;
};

/* ---------------------------
   Click-outside + Escape close
---------------------------- */
function useOutsideClose<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) onClose();
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [onClose]);

  return ref;
}

/* Safe config reader */
function fromConfig<T>(v: T | undefined, fallback: T): T {
  return typeof v !== 'undefined' ? v : fallback;
}

export default function SimpleLLMSettings({
  value,
  onChange,
}: {
  value?: Partial<SimpleState>;
  onChange?: (next: SimpleState) => void;
}) {
  const [open, setOpen] = useState(false);

  /* -------- Resolve labels from config -------- */
  const LABELS = {
    TRIGGER: fromConfig<string>(UI?.SETTINGS?.TRIGGER_LABEL, 'Model Settings'),
    PANEL_ARIA: fromConfig<string>(UI?.SETTINGS?.PANEL_ARIA_LABEL, 'Model Settings'),
    LLM: fromConfig<string>(UI?.SETTINGS?.LLM_LABEL, 'LLM for Answering'),
    TEMP: fromConfig<string>(UI?.ADVANCED?.TEMPERATURE?.LABEL, 'Temperature'),
  };

  /* -------- Options from config -------- */
  const OPTIONS = {
    LLMS: Array.isArray(UI?.SETTINGS?.LLM_MODELS)
      ? (UI!.SETTINGS!.LLM_MODELS as string[])
      : [],
  };

  const TEMP_RANGE = {
    min: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.min, 0),
    max: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.max, 1),
    step: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.step, 0.1),
    default: fromConfig<number>(UI?.ADVANCED?.DEFAULTS?.temperature, 0.7),
  };

  /* -------- Hydrate default values -------- */
  const initialLLM =
    typeof value?.LLM === 'string' ? value.LLM : OPTIONS.LLMS[0] ?? '';

  const initialTemp =
    typeof value?.temperature === 'number'
      ? value.temperature
      : TEMP_RANGE.default;

  const [state, setState] = useState<SimpleState>({
    LLM: initialLLM,
    temperature: initialTemp,
  });

  const rootRef = useOutsideClose<HTMLDivElement>(() => setOpen(false));

  const llmRef = useRef<HTMLSelectElement | null>(null);
  const hydrated = useRef(false);

  /* -------- Hydration pass -------- */
  useEffect(() => {
    if (hydrated.current) return;

    const id = requestAnimationFrame(() => {
      let llm = state.LLM;

      if (!llm && llmRef.current) llm = llmRef.current.value;

      if (llm !== state.LLM) {
        setState(prev => ({ ...prev, LLM: llm }));
      }

      hydrated.current = true;
    });

    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------- Emit state upward -------- */
  useEffect(() => {
    onChange?.(state);
  }, [state, onChange]);

  /* Update helper */
  const setField =
    <K extends keyof SimpleState>(k: K) =>
    (v: SimpleState[K]) =>
      setState(prev => ({ ...prev, [k]: v }));

  return (
    <div className={styles.settings} ref={rootRef}>
      <button
        className={styles.trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(s => !s)}
        title={LABELS.TRIGGER}
      >
        <span className={styles.triggerLabel}>{LABELS.TRIGGER}</span>
        <svg className={styles.chevron} viewBox="0 0 24 24" aria-hidden>
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* -------- Settings Panel -------- */}
      <div
        className={styles.panel}
        role="menu"
        aria-label={LABELS.PANEL_ARIA}
        aria-hidden={!open}
        data-open={open ? 'true' : 'false'}
      >
        {/* ---- LLM for Answering ---- */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="LLM">
            {LABELS.LLM}
            <InfoTooltip
              text={UI?.HELP?.LLM_FOR_ANSWERING || 'Info about LLM for Answering'}
            />
          </label>

          <select
            id="LLM"
            className={styles.select}
            ref={llmRef}
            value={state.LLM}
            onChange={e => setField('LLM')(e.target.value)}
          >
            {OPTIONS.LLMS.map(opt => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* ---- Temperature Slider ---- */}
        <div className={styles.row}>
          <div className={styles.sliderHeader}>
            <label className={styles.label} htmlFor="temperature">
              {LABELS.TEMP}
              <InfoTooltip
                text={UI?.HELP?.TEMPERATURE || '0 = factual, 1 = creative'}
              />
            </label>

            <output className={styles.value}>{state.temperature.toFixed(1)}</output>
          </div>

          <input
            id="temperature"
            type="range"
            min={TEMP_RANGE.min}
            max={TEMP_RANGE.max}
            step={TEMP_RANGE.step}
            value={state.temperature}
            onChange={e => setField('temperature')(parseFloat(e.target.value))}
            className={`${styles.slider} ${styles.sliderWarm}`}
          />

          <div className={styles.sliderTicks}>
            <span>{TEMP_RANGE.min.toFixed(1)}</span>
            <span>{TEMP_RANGE.max.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}