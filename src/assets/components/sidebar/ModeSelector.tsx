// src/assets/components/sidebar/ModeSelector.tsx

/**
 * ModeSelector
 *
 * Purpose:
 * - Renders a Company / Personal toggle.
 * - In Personal mode: shows an upload panel containing:
 *     • File and Folder upload buttons (with header)
 *     • Embedding model dropdown (below buttons)
 *   All grouped under a single upload panel element.
 * - File/Folder dialog logic lives here.
 * - Emits mode changes, selected files, and embedding model selection upward.
 *
 * Props:
 * - mode: current mode ("company" | "personal")
 * - onModeChange: called when toggle switches
 * - onUpload: called with selected files (raw or zipped)
 * - isUploading: disables upload buttons while upload is in progress
 * - readyForChat: used to show upload success indicator + lock dropdown/buttons after upload
 * - embeddingModel: currently selected embedding model ('' = none selected yet)
 * - onEmbeddingModelChange: called when user changes the embedding model
 *
 * Upload flow:
 * - Dropdown starts with placeholder ("Select embedding model...")
 * - Upload buttons are disabled until a model is selected
 * - After upload succeeds (readyForChat=true), dropdown + buttons are locked
 * - User changes dropdown → AppShell resets readyForChat=false → buttons re-enable
 *   This is the re-upload trigger — no extra button needed
 */

import { useEffect } from 'react';
import styles from './ModeSelector.module.css';
import { UI, SETTINGS_STORAGE_KEY } from '../config';

type Mode = 'company' | 'personal';

export type EmbeddingModel = 'local' | 'openai';

type ModeSelectorProps = {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onUpload: (files: File[]) => void;
  isUploading: boolean;
  readyForChat: boolean;
  embeddingModel: EmbeddingModel | '';   // '' = placeholder / nothing selected yet
  onEmbeddingModelChange: (model: EmbeddingModel) => void;
};

// Placeholder + real options
// Placeholder has value '' — upload buttons stay disabled until a real model is picked
const EMBEDDING_MODEL_OPTIONS: { value: EmbeddingModel | ''; label: string; disabled?: boolean }[] = [
  { value: '', label: 'Select embedding model...', disabled: true },
  { value: 'openai', label: 'OpenAI text-embedding-3-small' },
  { value: 'local', label: 'All-MiniLM-L6-v2 (In-memory)' },
];

export default function ModeSelector({
  mode,
  onModeChange,
  onUpload,
  isUploading,
  readyForChat,
  embeddingModel,
  onEmbeddingModelChange,
}: ModeSelectorProps) {

  // ── Sync embeddingModel to localStorage on mount and on change ──
  // This ensures chat payload always picks up the correct model
  // even after config.ts clears localStorage on load (SimpleLLMSettings
  // does the same pattern for LLM + temperature).
  useEffect(() => {
    if (!embeddingModel) return; // don't save placeholder value
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}';
      const settings = JSON.parse(raw);
      settings.embedding_model = embeddingModel;
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ embedding_model: embeddingModel }));
    }
  }, [embeddingModel]);

  const MAX_SIZE_BYTES = UI.COMPOSER.FILE_LIMIT * 1024 * 1024;

  // ---------------- Size Validation ----------------

  function validateSize(files: File[]): { valid: boolean; sizeMB: string } {
    let total = 0;
    for (const f of files) total += f.size;
    return {
      valid: total <= MAX_SIZE_BYTES,
      sizeMB: (total / (1024 * 1024)).toFixed(2),
    };
  }

  // ---------------- Zip + Upload ----------------

  async function zipAndUpload(files: File[]) {
    const JSZip: any = (await import('jszip')).default;
    const zip = new JSZip();
    const root = zip.folder('uploaded')!;

    for (const file of files) {
      const relPath =
        (file as any).webkitRelativePath && (file as any).webkitRelativePath !== ''
          ? (file as any).webkitRelativePath
          : file.name;
      root.file(relPath, file);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const zipFile = new File([zipBlob], 'uploaded_folder.zip', {
      type: 'application/zip',
    });
    onUpload([zipFile]);
  }

  // ---------------- File Dialog ----------------

  function openFileDialog() {
    if (isUploading) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;

    input.onchange = async (e: any) => {
      const rawFiles: File[] = Array.from(e.target?.files || []);
      if (!rawFiles.length) return;

      // ---- FILE TYPE VALIDATION ----
      // ZIP not accepted from user — only created internally
      const ALLOWED = ['.pdf', '.docx', '.xlsx', '.xls', '.xlsm', '.txt'];
      const invalid = rawFiles.filter(f => {
        const ext = '.' + f.name.split('.').pop()?.toLowerCase();
        return !ALLOWED.includes(ext);
      });

      if (invalid.length > 0) {
        alert(
          `Unsupported file type(s):\n${invalid.map(f => f.name).join('\n')}\n\n` +
          `Allowed formats: PDF, DOCX, XLSX, XLS, XLSM, TXT\n\n` +
          `ZIP files are not accepted. Please upload files directly.`
        );
        return;
      }

      // ---- SIZE VALIDATION ----
      const result = validateSize(rawFiles);
      if (!result.valid) {
        alert(`Files too large: ${result.sizeMB} MB (max ${UI.COMPOSER.FILE_LIMIT} MB)`);
        return;
      }

      if (rawFiles.length === 1) {
        onUpload(rawFiles);
      } else {
        await zipAndUpload(rawFiles);
      }
    };

    input.click();
  }

  // ---------------- Folder Dialog ----------------

  function openFolderDialog() {
    if (isUploading) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    // @ts-ignore: Chromium-specific folder selection
    input.webkitdirectory = true;
    // @ts-ignore: fallback
    input.directory = true;

    input.onchange = async (e: any) => {
      const rawFiles: File[] = Array.from(e.target?.files || []);
      if (!rawFiles.length) return;

      // ---- FILE TYPE VALIDATION ----
      // Reject entire folder if any unsupported file found
      const ALLOWED = ['.pdf', '.docx', '.xlsx', '.xls', '.xlsm', '.txt'];
      const invalid = rawFiles.filter(f => {
        const ext = '.' + f.name.split('.').pop()?.toLowerCase();
        return !ALLOWED.includes(ext);
      });

      if (invalid.length > 0) {
        alert(
          `Your folder contains unsupported file type(s):\n${invalid.map(f => f.name).join('\n')}\n\n` +
          `Allowed formats: PDF, DOCX, XLSX, XLS, XLSM, TXT\n\n` +
          `Please remove unsupported files from the folder and try again.`
        );
        return;
      }

      // ---- SIZE VALIDATION ----
      const result = validateSize(rawFiles);
      if (!result.valid) {
        alert(`Folder too large: ${result.sizeMB} MB (max ${UI.COMPOSER.FILE_LIMIT} MB)`);
        return;
      }

      await zipAndUpload(rawFiles);
    };

    input.click();
  }

  // ---------------- Derived state ----------------

  // Upload buttons are enabled only when:
  // - A real model is selected (not placeholder)
  // - Not currently uploading
  // - Upload hasn't succeeded yet (readyForChat=false)
  //   → Once upload succeeds, buttons lock until user changes model
  const uploadButtonsDisabled = isUploading || !embeddingModel || readyForChat;

  // Dropdown is locked during upload and after successful upload
  // User must change dropdown to re-enable upload (signals re-upload intent)
  // AppShell handles the readyForChat reset in onEmbeddingModelChange
  const dropdownDisabled = isUploading;

  // ---------------- Render ----------------

  return (
    <div className={styles.container}>

      {/* Toggle */}
      <div className={styles.toggle}>
        <button
          type="button"
          className={`${styles.toggleBtn} ${mode === 'company' ? styles.active : ''}`}
          onClick={() => onModeChange('company')}
        >
          Company
        </button>
        <button
          type="button"
          className={`${styles.toggleBtn} ${mode === 'personal' ? styles.active : ''}`}
          onClick={() => onModeChange('personal')}
        >
          Personal
        </button>
      </div>

      {/* Mode description */}
      <div className={styles.modeHint}>
        {mode === 'company'
          ? 'Searching company knowledge base.'
          : 'Upload your documents to chat with them.'}
      </div>

      {/* Upload panel — only in personal mode */}
      {mode === 'personal' && (
        <div className={styles.uploadPanel}>

          {/* Embedding model label + dropdown — FIRST */}
          <div className={styles.dropdownGroup}>
            <label htmlFor="embedding-model-select" className={styles.dropdownLabel}>
              Embedding Model
            </label>
            <div className={styles.selectWrapper}>
              <select
                id="embedding-model-select"
                className={styles.modelSelect}
                value={embeddingModel}
                disabled={dropdownDisabled}
                onChange={(e) => {
                  const model = e.target.value as EmbeddingModel;
                  if (!model) return; // ignore placeholder selection
                  onEmbeddingModelChange(model);
                  // Save to localStorage so chat payload picks it up
                  try {
                    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}';
                    const settings = JSON.parse(raw);
                    settings.embedding_model = model;
                    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
                  } catch {
                    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ embedding_model: model }));
                  }
                }}
              >
                {EMBEDDING_MODEL_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
              {/* Custom chevron */}
              <span className={styles.selectChevron} aria-hidden>▾</span>
            </div>
          </div>

          {/* Divider */}
          <div className={styles.panelDivider} />

          {/* Upload buttons — SECOND */}
          <div className={styles.dropdownLabel}>Upload Documents</div>
          <div className={styles.uploadButtons}>
            <button
              type="button"
              className={styles.uploadBtn}
              onClick={openFileDialog}
              disabled={uploadButtonsDisabled}
              title={
                !embeddingModel
                  ? 'Select an embedding model first'
                  : readyForChat
                  ? 'Change embedding model to re-upload'
                  : 'Upload one or more files'
              }
            >
              {isUploading ? (
                'Uploading...'
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                    <polyline points="13 2 13 9 20 9" />
                  </svg>
                  <span>File</span>
                </>
              )}
            </button>
            <button
              type="button"
              className={styles.uploadBtn}
              onClick={openFolderDialog}
              disabled={uploadButtonsDisabled}
              title={
                !embeddingModel
                  ? 'Select an embedding model first'
                  : readyForChat
                  ? 'Change embedding model to re-upload'
                  : 'Upload a folder'
              }
            >
              {isUploading ? (
                'Uploading...'
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>Folder</span>
                </>
              )}
            </button>
          </div>

          {/* Upload status */}
          {readyForChat && !isUploading && (
            <div className={styles.uploadSuccess}>
              ✓ Documents ready — change model to re-upload
            </div>
          )}
          {isUploading && (
            <div className={styles.uploadProgress}>
              Processing upload...
            </div>
          )}

          {/* Hint when no model selected yet */}
          {!embeddingModel && !isUploading && !readyForChat && (
            <div className={styles.uploadProgress}>
              Select an embedding model above to enable upload.
            </div>
          )}

        </div>
      )}
    </div>
  );
}
