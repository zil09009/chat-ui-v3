// src/assets/components/chat/Composer.tsx

/**
 * Composer
 *
 * Responsibilities:
 * - Free text input.
 * - Voice input via speech recognition.
 * - Send button.
 *
 * Note:
 * - Upload (File/Folder) has been moved to ModeSelector in SidePanel.
 * - onUpload prop removed — Composer no longer handles file selection.
 * - All other functionality preserved exactly as before.
 */

import { useEffect, useState } from 'react';
import styles from './Composer.module.css';
import { UI } from '../config';
import { useSpeechRecognition } from '../voice/useSpeechRecognition';

type ComposerProps = {
  onSend: (text: string) => void;
  disabled?: boolean;
};

export default function Composer({
  onSend,
  disabled = false,
}: ComposerProps) {
  const [text, setText] = useState('');

  // --- Speech Recognition ---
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
    continuous: false,
    silenceMs: 5000,
  });

  // Auto-send transcript when voice stops
  useEffect(() => {
    if (!listening && transcript) {
      const finalText = transcript.trim();
      if (finalText.length > 0) {
        onSend(finalText);
      }
      resetSpeech();
    }
  }, [listening, transcript, resetSpeech, onSend]);

  // --- Text Input ---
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
      {/* Text input */}
      <input
        className={styles.input}
        placeholder={UI.COMPOSER.PLACEHOLDER}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        aria-label={UI.COMPOSER.PLACEHOLDER}
      />

      {/* Mic button */}
      <button
        className={styles.iconBtn}
        type="button"
        aria-label={UI.COMPOSER.A11Y_MIC}
        onClick={() => (listening ? stopListening() : startListening())}
        aria-pressed={listening}
        title={
          speechSupported
            ? listening
              ? 'Stop listening'
              : 'Start voice input'
            : 'Speech not supported in this browser'
        }
        disabled={!speechSupported}
      >
        {listening ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="5" height="16" fill="currentColor" />
            <rect x="15" y="4" width="5" height="16" fill="currentColor" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        )}
      </button>

      {/* Send button */}
      <button
        className={styles.enterLabel}
        disabled={disabled || !text.trim()}
        onClick={handleSend}
        type="button"
        aria-label={UI.COMPOSER.A11Y_SEND}
        title="Send message"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M16.6915026,12.4744748 L3.50612381,13.2599618 C3.19218622,13.2599618 3.03521743,13.4170592 3.03521743,13.5741566 L1.15159189,20.0151496 C0.8376543,20.8006365 0.99,21.89 1.77946707,22.52 C2.41,22.99 3.50612381,23.1 4.13399899,22.8429026 L21.714504,14.0454487 C22.6563168,13.5741566 23.1272231,12.6315722 22.9702544,11.6889879 L4.13399899,1.16589076 C3.34915502,0.9 2.40734225,0.9 1.77946707,1.4429026 C0.994623095,2.0151496 0.837654326,3.10604706 1.15159189,3.89154390 L3.03521743,10.3325369 C3.03521743,10.4896343 3.34915502,10.6467317 3.50612381,10.6467317 L16.6915026,11.4322186 C16.6915026,11.4322186 17.1624089,11.4322186 17.1624089,12.0044656 C17.1624089,12.5767127 16.6915026,12.4744748 16.6915026,12.4744748 Z" />
        </svg>
      </button>
    </div>
  );
}
