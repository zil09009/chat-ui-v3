// src/assets/components/chat/Settings.tsx

/**
 * Settings
 *
 * Purpose:
 * - Allows the user to select embedding provider, LLM, and retrieval topK.
 * - Emits a normalized SettingsState on any change via `onChange`.
 *
 * Behavior notes:
 * - Options and labels are fully driven by config (UI.SETTINGS).
 * - Panel remains in the DOM at all times for hydration; visibility is CSS‑controlled.
 * - Hydration ensures missing initial props get default option values.
 */

import { useEffect, useRef, useState } from 'react';
import styles from './Settings.module.css';
import { UI } from '../config';

// NEW: import InfoTooltip
import InfoTooltip from '../common/InfoTooltip';

type SettingsState = {
  embeddingProvider: string;
  LLM: string;
  topK: number;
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

export default function Settings({
  value,
  onChange,
}: {
  value?: Partial<SettingsState>;
  onChange?: (next: SettingsState) => void;
}) {
  const [open, setOpen] = useState(false);

  /* -------- Resolve labels from config -------- */
  const LABELS = {
    TRIGGER: fromConfig<string>(UI?.SETTINGS?.TRIGGER_LABEL, 'Settings'),
    PANEL_ARIA: fromConfig<string>(UI?.SETTINGS?.PANEL_ARIA_LABEL, 'Settings'),
    EMBEDDING: fromConfig<string>(UI?.SETTINGS?.EMBEDDING_LABEL, 'Embedding Model'),
    LLM: fromConfig<string>(UI?.SETTINGS?.LLM_LABEL, 'LLM for Answering'),
    TOPK: fromConfig<string>(UI?.SETTINGS?.TOPK_LABEL, 'Top‑K PDF chunks'),
  };

  /* -------- Options from config -------- */
  const OPTIONS = {
    EMBEDDINGS: Array.isArray(UI?.SETTINGS?.EMBEDDING_PROVIDERS)
      ? (UI!.SETTINGS!.EMBEDDING_PROVIDERS as string[])
      : [],
    LLMS: Array.isArray(UI?.SETTINGS?.LLM_MODELS)
      ? (UI!.SETTINGS!.LLM_MODELS as string[])
      : [],
  };

  const TOPK_RANGE = {
    min: fromConfig<number>(UI?.SETTINGS?.TOPK_RANGE?.min, 1),
    max: fromConfig<number>(UI?.SETTINGS?.TOPK_RANGE?.max, 50),
    step: fromConfig<number>(UI?.SETTINGS?.TOPK_RANGE?.step, 1),
    default: fromConfig<number>(UI?.SETTINGS?.TOPK_DEFAULT, 10),
  };

  /* -------- Hydrate default values -------- */
  const initialEmbedding =
    typeof value?.embeddingProvider === 'string'
      ? value.embeddingProvider
      : OPTIONS.EMBEDDINGS[0] ?? '';

  const initialLLM =
    typeof value?.LLM === 'string'
      ? value.LLM
      : OPTIONS.LLMS[0] ?? '';

  const initialTopK =
    typeof value?.topK === 'number'
      ? value.topK
      : TOPK_RANGE.default;

  const [state, setState] = useState<SettingsState>({
    embeddingProvider: initialEmbedding,
    LLM: initialLLM,
    topK: initialTopK,
  });

  const rootRef = useOutsideClose<HTMLDivElement>(() => setOpen(false));

  const embedRef = useRef<HTMLSelectElement | null>(null);
  const llmRef = useRef<HTMLSelectElement | null>(null);
  const hydrated = useRef(false);

  /* -------- Hydration pass -------- */
  useEffect(() => {
    if (hydrated.current) return;

    const id = requestAnimationFrame(() => {
      let embedding = state.embeddingProvider;
      let llm = state.LLM;

      if (!embedding && embedRef.current) embedding = embedRef.current.value;
      if (!llm && llmRef.current) llm = llmRef.current.value;

      if (embedding !== state.embeddingProvider || llm !== state.LLM) {
        setState(prev => ({ ...prev, embeddingProvider: embedding, LLM: llm }));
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
    <K extends keyof SettingsState>(k: K) =>
    (v: SettingsState[K]) =>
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
        {/* ---- Embedding Model ---- */}
        <div className={styles.row}>
          <label className={styles.label} htmlFor="embeddingProvider">
            {LABELS.EMBEDDING}
            
          <InfoTooltip
                text={UI?.HELP?.EMBEDDING_MODEL || 'Info about EmbeddingModels'}
              />

          </label>

          <select
            id="embeddingProvider"
            className={styles.select}
            ref={embedRef}
            value={state.embeddingProvider}
            onChange={e => setField('embeddingProvider')(e.target.value)}
          >
            {OPTIONS.EMBEDDINGS.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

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
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        {/* ---- Top-K Slider ---- */}
        <div className={styles.row}>
          <div className={styles.sliderHeader}>
            <label className={styles.label} htmlFor="topK">
              {LABELS.TOPK}
              <InfoTooltip
                text={UI?.HELP?.NUM_CHUNKS || 'Info about Top‑K chunks'}
              />
            </label>

            <output className={styles.value} htmlFor="topK">
              {state.topK}
            </output>
          </div>

          <input
            id="topK"
            type="range"
            min={TOPK_RANGE.min}
            max={TOPK_RANGE.max}
            step={TOPK_RANGE.step}
            value={state.topK}
            onChange={e => setField('topK')(parseInt(e.target.value, 10))}
            className={styles.slider}
          />

          <div className={styles.sliderTicks}>
            <span>{TOPK_RANGE.min}</span>
            <span>{Math.round((TOPK_RANGE.min + TOPK_RANGE.max) / 2)}</span>
            <span>{TOPK_RANGE.max}</span>
          </div>
        </div>
      </div>
    </div>
  );
}