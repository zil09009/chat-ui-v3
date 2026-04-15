// src/assets/components/sidebar/SidePanel.tsx

/**
 * SidePanel
 *
 * Purpose:
 * - Hosts model and retrieval settings controls.
 * - Persists settings to localStorage using a merged schema.
 *
 * Responsive behavior:
 * - Desktop (>= 900px): Renders inline on the left when `isOpen` is true.
 * - Mobile  (< 900px): Acts as a slide-in drawer; closed by tapping the overlay
 *   or using the close button.
 */

import styles from './SidePanel.module.css';
import SimpleLLMSettings from './SimpleLLMSettings'
import { UI, SETTINGS_STORAGE_KEY } from '../config';

const STORAGE_KEY = SETTINGS_STORAGE_KEY;

type Props = {
  isOpen?: boolean;
  onClose?: () => void;

  // Excel upload control
  excelReady?: boolean;
  isBatchProcessing?: boolean;
  onExcelUpload?: (file: File) => void;
};

/**
 * Merge and persist settings to localStorage.
 * Accepts partial updates and merges them into the existing snapshot.
 *
 * Supported final keys:
 *  - embeddingProvider (string)
 *  - LLM (string)
 *  - topK (number)
 *  - maxTokens (number)
 *  - temperature (number)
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

export default function SidePanel({ isOpen = true, onClose,excelReady = false,
  isBatchProcessing = false,
  onExcelUpload, }: Props) {
  // Resolve labels from config with safe fallbacks.
  const LABELS = {
    TITLE: UI?.SIDEPANEL?.TITLE || 'Models',
    FOOTER: UI?.SIDEPANEL?.FOOTER_NOTE || 'Powered by Bandhan Technologies',
    CLOSE: UI?.SIDEPANEL?.CLOSE_LABEL || 'Close',
  };

  // Read the most recent settings snapshot once.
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
      {/* Header: Title + Close (Close is hidden on desktop via .mobileOnly) */}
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
        <SimpleLLMSettings value={initial} onChange={saveSettings} />
        {/* ---------------- Excel Upload Section ---------------- */}
        
    <div className={styles.excelUploadGroup}>
      <div className={styles.groupLabel}>Upload Questions (Excel)</div>

      <label className={styles.excelButton}>
        {isBatchProcessing ? 'Processing...' : 'Choose File'}
        <input
          type="file"
          accept=".xlsx,.xls"
          disabled={!excelReady || isBatchProcessing}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && onExcelUpload) {
              onExcelUpload(file);
            }
          }}
        />
      </label>

      {!excelReady && (
        <div className={styles.excelStatus}>
          Upload documents first to enable this
        </div>
      )}

      {isBatchProcessing && (
        <div className={styles.excelStatus}>
          Processing Excel...
        </div>
      )}
    </div>
          </div>
      
      <div className={styles.note}>{LABELS.FOOTER}</div>
    </aside>
  );
}
