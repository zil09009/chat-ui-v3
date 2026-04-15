// src/assets/components/chat/Composer.tsx

/**
 * Composer
 *
 * Responsibilities:
 * - Allows free text input at all times (original behavior preserved).
 * - Opens a folder picker (Chromium-based) and zips selected files.
 * - Sends text via onSend and uploads zipped files via onUpload.
 *
 * Notes:
 * - The upload (“+”) button must never be disabled; Chromium will block folder selection.
 * - The parent `disabled` prop only controls the SEND button (not the input field).
 * - All UI text and ARIA labels come from config.
 */

import { useEffect, useState } from 'react';
import styles from './Composer.module.css';
import { UI } from '../config';

// [VOICE] Import the Web Speech hook (ensure the path matches your repo)
import { useSpeechRecognition } from '../voice/useSpeechRecognition';

type ComposerProps = {
  onSend: (text: string) => void;
  onUpload: (files: File[]) => void;
  disabled?: boolean; // Only affects SEND button, not typing
  isBatchProcessing?: boolean;
};

export default function Composer({ onSend, onUpload, disabled = false ,  isBatchProcessing = false}: ComposerProps) {
  const [text, setText] = useState('');

  // [VOICE] Initialize STT.
  const {
    supported: speechSupported,
    listening,
    transcript,
    start: startListening,
    stop: stopListening,
    reset: resetSpeech,
  } = useSpeechRecognition({
    lang: 'en-IN',
    interimResults: true,
    continuous: false,   // one utterance per click
    silenceMs: 5000,     // auto-stop after ~3.5s silence
  });

  // [VOICE] When mic stops and we have a final transcript → auto-send to ChatPane.
  useEffect(() => {
    if (!listening && transcript) {
      const finalText = transcript.trim();
      if (finalText.length > 0) {
        onSend(finalText);     // ← This triggers ChatPane.handleSend → POST to API.CHAT_URL
      }
      resetSpeech();           // clear buffers for next session
      
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening, transcript, resetSpeech]);

  /**
   * Opens a folder picker dialog using Chromium-specific flags.
   * These attributes are ignored in other browsers.
   */

  const openFolderDialog = () => {
     if (isBatchProcessing) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;

    // Chromium folder-selection flags
    // @ts-ignore
    input.webkitdirectory = true;
    // @ts-ignore
    input.directory = true;

    input.onchange = async (e: any) => {
      const rawFiles: File[] = Array.from(e.target?.files || []);
      if (rawFiles.length === 0) return;
      const result = validateFolderSize(rawFiles);

      if (!result.valid) {
        alert(`Folder too large: ${result.sizeMB} MB (max allowed is 10 MB)`);
        return;
      }
      console.log(`Folder size OK: ${result.sizeMB} MB`);
      await zipAndUpload(rawFiles);
    };

    input.click();
  };
const MAX_SIZE_BYTES = UI.COMPOSER.FILE_LIMIT* 1024 * 1024; 

function validateFolderSize(rawFiles:File[]) {
  let totalSize = 0;

  for (const file of rawFiles) {
    totalSize += file.size;
  }

  if (totalSize > MAX_SIZE_BYTES) {
    return {
      valid: false,
      sizeMB: (totalSize / (1024 * 1024)).toFixed(2)
    };
  }

  return {
    valid: true,
    sizeMB: (totalSize / (1024 * 1024)).toFixed(2)
    };
  }
  /**
   * Zips all selected files, preserving relative paths, and
   * forwards a single ZIP file upstream.
   */
  const zipAndUpload = async (files: File[]) => {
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
  };

  /**
   * 
   * Typing is always allowed; Enter sends; then text resets.
   */
  const handleSend = () => {
    const msg = text.trim();
    if (!msg) return;
    onSend(msg);
    setText('');
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.composer}>
      {/* Upload button: ALWAYS enabled */}
      <button
        className={styles.iconBtn}
        onClick={() => {
    if (isBatchProcessing) return;   
    openFolderDialog();
  }}
        type="button"
        aria-label={UI.COMPOSER.A11Y_UPLOAD}
      >
        {UI.COMPOSER.UPLOAD_LABEL}
      </button>

      {/* Text input: ALWAYS enabled (original behavior) */}
      <input
        className={styles.input}
        placeholder={UI.COMPOSER.PLACEHOLDER}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label={UI.COMPOSER.PLACEHOLDER}
      />

      {/* Mic button: toggle start/stop listening */}
      <button
        className={styles.iconBtn}
        type="button"
        aria-label={UI.COMPOSER.A11Y_MIC}
        onClick={() => (listening ? stopListening() : startListening())}
        aria-pressed={listening}
        title={
          speechSupported
            ? (listening ? 'Stop listening' : 'Start voice input')
            : 'Speech not supported in this browser'
        }
        disabled={!speechSupported}
      >
        {listening ? '■' : UI.COMPOSER.MIC_LABEL}
      </button>

      {/* Send button: only part that respects disabled state */}
      <button
        className={styles.enterLabel}
        disabled={disabled || !text.trim()}
        onClick={handleSend}
        type="button"
        aria-label={UI.COMPOSER.A11Y_SEND}
      >
        {UI.COMPOSER.SEND_LABEL}
      </button>
    </div>
  );
}