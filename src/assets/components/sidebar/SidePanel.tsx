// src/assets/components/sidebar/SidePanel.tsx

/**
 * SidePanel
 *
 * Purpose:
 * - Hosts model and retrieval settings controls.
 * - Persists settings to localStorage using a merged schema.
 * - Hosts ModeSelector (Company/Personal toggle + upload + embedding model).
 * - Passes mode to TemplateSelector so it searches correct namespace.
 *
 * Responsive behavior:
 * - Desktop (>= 900px): Renders inline on the left when `isOpen` is true.
 * - Mobile  (< 900px): Acts as a slide-in drawer.
 */

import styles from './SidePanel.module.css';
import SimpleLLMSettings from './SimpleLLMSettings';
import { UI, SETTINGS_STORAGE_KEY } from '../config';
import TemplateSelector from './TemplateSelector';
import ModeSelector from './ModeSelector';
import type { EmbeddingModel } from './ModeSelector';

const STORAGE_KEY = SETTINGS_STORAGE_KEY;

type Mode = 'company' | 'personal';

type Props = {
  isOpen?: boolean;
  onClose?: () => void;
  templatesConfig?: Record<string, string[]>;
  onFetchTemplatePreview?: (template: string) => Promise<
    | { type: 'table'; columns: string[]; rows: any[] }
    | { type: 'text'; content: string }
  >;
  onUploadTemplate?: (template: string) => void;
  // Mode selector props — owned by AppShell, passed down
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onUpload: (files: File[]) => void;
  isUploading: boolean;
  readyForChat: boolean;
  // Embedding model props — owned by AppShell, passed down
  // '' = placeholder / nothing selected yet
  embeddingModel: EmbeddingModel | '';
  onEmbeddingModelChange: (model: EmbeddingModel) => void;
};

/**
 * Merge and persist settings to localStorage.
 */
function saveSettings(partial: Record<string, any>) {
  try {
    const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const next = { ...prev, ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(partial || {}));
  }
}

export default function SidePanel({
  isOpen = true,
  onClose,
  templatesConfig,
  onFetchTemplatePreview,
  onUploadTemplate,
  mode,
  onModeChange,
  onUpload,
  isUploading,
  readyForChat,
  embeddingModel,
  onEmbeddingModelChange,
}: Props) {
  const LABELS = {
    TITLE: UI?.SIDEPANEL?.TITLE || 'Models',
    FOOTER: UI?.SIDEPANEL?.FOOTER_NOTE || 'Powered by Bandhan Technologies',
    CLOSE: UI?.SIDEPANEL?.CLOSE_LABEL || 'Close',
  };

  let initial: Record<string, any> = {};
  try {
    initial = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    initial = {};
  }

  return (
    <aside
      className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}
      aria-hidden={!isOpen}
    >
      {/* Header */}
      <div className={styles.headerRow}>
        <div className={styles.title}>{LABELS.TITLE}</div>
        <button
          type="button"
          className={`${styles.closeBtn} ${styles.mobileOnly}`}
          onClick={onClose}
          aria-label={LABELS.CLOSE}
          title={LABELS.CLOSE}
        >
          {LABELS.CLOSE}
        </button>
      </div>

      <div className={styles.group}>
        {/* Company / Personal mode toggle + embedding model + upload */}
        <ModeSelector
          mode={mode}
          onModeChange={onModeChange}
          onUpload={onUpload}
          isUploading={isUploading}
          readyForChat={readyForChat}
          embeddingModel={embeddingModel}
          onEmbeddingModelChange={onEmbeddingModelChange}
        />

        {/* LLM + Temperature settings */}
        <SimpleLLMSettings value={initial} onChange={saveSettings} />

        {/* Template selector */}
        {templatesConfig && Object.keys(templatesConfig).length > 0 && (
          <TemplateSelector
            templatesConfig={templatesConfig}
            onFetchPreview={onFetchTemplatePreview!}
            onUploadTemplate={onUploadTemplate!}
            mode={mode}
          />
        )}
      </div>

      <div className={styles.note}>{LABELS.FOOTER}</div>
    </aside>
  );
}