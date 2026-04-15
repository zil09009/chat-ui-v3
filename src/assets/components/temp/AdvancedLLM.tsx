// src/assets/components/chat/AdvancedLLM.tsx

/**
 * AdvancedLLM
 *
 * Purpose:
 * - Collapsible panel for tuning LLM generation parameters.
 * - Emits a validated state object on any change via `onChange`.
 *
 * Behavior notes:
 * - Keeps local state derived from controlled `value` prop or config defaults.
 * - Click outside or press Escape will close the panel.
 * - All UI labels and ranges are resolved from config to avoid hardcoding.
 *
 * Config dependencies (recommended keys under UI.ADVANCED):
 * - LABEL: string                         -> Title of the trigger button
 * - MAX_TOKENS.LABEL: string              -> "Max tokens"
 * - MAX_TOKENS.RANGE: {min,max,step}      -> Slider bounds and step
 * - TEMPERATURE.LABEL: string             -> "Temperature"
 * - TEMPERATURE.RANGE: {min,max,step}     -> Slider bounds and step
 * - DEFAULTS: { maxTokens, temperature }  -> Default values when `value` not provided
 *
 * Notes for developers:
 * - If some keys are not present in config, safe fallbacks are used below,
 *   but the preferred approach is to define them in config to keep UI copy
 *   and numeric defaults in a single place.
 */

import { useEffect, useRef, useState } from 'react';
import styles from './AdvancedLLM.module.css';
import { UI } from '../config';
import InfoTooltip from '../common/InfoTooltip';

type AdvancedState = {
  maxTokens: number;
  temperature: number;
};

/**
 * Returns a safe config-backed value with an explicit fallback.
 * This avoids hardcoding in the component where possible.
 */
function fromConfig<T>(value: T | undefined, fallback: T): T {
  return typeof value !== 'undefined' ? value : fallback;
}

/**
 * Click-outside and Escape-to-close hook.
 * Closes the container when clicking outside or pressing Escape.
 */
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

export default function AdvancedLLM({
  value,
  onChange,
  label,
}: {
  value?: Partial<AdvancedState>;
  onChange?: (next: AdvancedState) => void;
  /** Optional override for the trigger label; falls back to UI.ADVANCED.LABEL */
  label?: string;
}) {
  // Resolve UI strings and numeric ranges from config with safe fallbacks.
  // Prefer defining these in config to avoid the fallbacks altogether.
  const ADV_LABEL = fromConfig<string>(label ?? UI?.ADVANCED?.LABEL, 'Advanced (LLM)');

  const MAX_TOKENS_LABEL = fromConfig<string>(UI?.ADVANCED?.MAX_TOKENS?.LABEL, 'Max tokens');
  const MAX_TOKENS_RANGE = {
    min: fromConfig<number>(UI?.ADVANCED?.MAX_TOKENS?.RANGE?.min, 64),
    max: fromConfig<number>(UI?.ADVANCED?.MAX_TOKENS?.RANGE?.max, 8192),
    step: fromConfig<number>(UI?.ADVANCED?.MAX_TOKENS?.RANGE?.step, 64),
  };

  const TEMPERATURE_LABEL = fromConfig<string>(UI?.ADVANCED?.TEMPERATURE?.LABEL, 'Temperature');
  const TEMPERATURE_RANGE = {
    min: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.min, 0),
    max: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.max, 1),
    step: fromConfig<number>(UI?.ADVANCED?.TEMPERATURE?.RANGE?.step, 0.1),
  };

  const DEFAULTS: AdvancedState = {
    maxTokens: fromConfig<number>(UI?.ADVANCED?.DEFAULTS?.maxTokens, 2048),
    temperature: fromConfig<number>(UI?.ADVANCED?.DEFAULTS?.temperature, 0.7),
  };

  const [open, setOpen] = useState(false);

  // Initialize internal state from props (if provided) or config defaults.
  const [state, setState] = useState<AdvancedState>({
    maxTokens: typeof value?.maxTokens === 'number' ? value.maxTokens : DEFAULTS.maxTokens,
    temperature: typeof value?.temperature === 'number' ? value.temperature : DEFAULTS.temperature,
  });

  const rootRef = useOutsideClose<HTMLDivElement>(() => setOpen(false));

  // Emit latest state to parent on change (including initial mount).
  useEffect(() => {
    onChange?.(state);
  }, [state, onChange]);

  // Partial state setter factory for precise updates.
  const setField =
    <K extends keyof AdvancedState>(k: K) =>
    (v: AdvancedState[K]) =>
      setState(prev => ({ ...prev, [k]: v }));

  return (
    <div className={styles.adv} ref={rootRef}>
      <button
        className={styles.trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(s => !s)}
        title={ADV_LABEL}
      >
        <span className={styles.triggerLabel}>{ADV_LABEL}</span>
        <svg
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
          viewBox="0 0 24 24"
          aria-hidden
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && (
        <div className={styles.panel} role="menu" aria-label={ADV_LABEL}>
          {/* Max tokens slider */}
          <div className={styles.row}>
            <div className={styles.sliderHeader}>
              <label className={styles.label} htmlFor="maxTokens">
                {MAX_TOKENS_LABEL}
              <InfoTooltip
              text={UI?.HELP?.MAX_TOKENS || 'Maximum tokens the model may generate.'}
              ariaLabel="About Max Tokens"
            />

              </label>
              <output className={styles.value} htmlFor="maxTokens">
                {state.maxTokens}
              </output>
            </div>

            <input
              id="maxTokens"
              type="range"
              min={MAX_TOKENS_RANGE.min}
              max={MAX_TOKENS_RANGE.max}
              step={MAX_TOKENS_RANGE.step}
              value={state.maxTokens}
              onChange={e => setField('maxTokens')(parseInt(e.target.value, 10))}
              className={styles.slider}
            />

            {/* Ticks are visual hints; make them configurable if needed */}
            <div className={styles.sliderTicks}>
              <span>{MAX_TOKENS_RANGE.min}</span>
              <span>{Math.round((MAX_TOKENS_RANGE.min + MAX_TOKENS_RANGE.max) / 2)}</span>
              <span>{MAX_TOKENS_RANGE.max}</span>
            </div>
          </div>

          {/* Temperature slider */}
          <div className={styles.row}>
            <div className={styles.sliderHeader}>
              <label className={styles.label} htmlFor="temperature">
                {TEMPERATURE_LABEL}
                
            <InfoTooltip
              text={UI?.HELP?.TEMPERATURE || 'Controls randomness: 0 = factual, 1 = creative.'}
              ariaLabel="About Temperature"
            />

              </label>
              <output className={styles.value} htmlFor="temperature">
                {state.temperature.toFixed(1)}
              </output>
            </div>

            <input
              id="temperature"
              type="range"
              min={TEMPERATURE_RANGE.min}
              max={TEMPERATURE_RANGE.max}
              step={TEMPERATURE_RANGE.step}
              value={state.temperature}
              onChange={e => setField('temperature')(parseFloat(e.target.value))}
              className={`${styles.slider} ${styles.sliderWarm}`}
            />

            <div className={styles.sliderTicks}>
              <span>{TEMPERATURE_RANGE.min.toFixed(1)}</span>
              <span>{TEMPERATURE_RANGE.max.toFixed(1)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}