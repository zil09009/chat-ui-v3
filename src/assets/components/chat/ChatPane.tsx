// src/assets/components/chat/ChatPane.tsx

/**
 * ChatPane Component
 *
 * Orchestrates the chat UI:
 * - Manages transcript (user + assistant).
 * - Handles chat → POST to backend /api/chat.
 * - Passes state into Messages and Composer components.
 *
 * State ownership:
 * - mode, readyForChat, isUploading → owned by AppShell, received as props
 * - messages, isSending → local to ChatPane
 * - Upload logic → moved to ModeSelector (in SidePanel)
 *
 * Responsive note:
 * - Accepts an optional `onMenuClick` prop that, when present, renders a mobile
 *   menu button in the header. The parent (AppShell) controls the sidebar state.
 */

import { useEffect, useRef, useState } from 'react';
import styles from './ChatPane.module.css';
import Messages from './Messages';
import Composer from './Composer';
import type { Message } from '../../types/chat';
import { API, UI, SETTINGS_STORAGE_KEY, DEBUG } from '../config';

type Mode = 'company' | 'personal';

type ChatPaneProps = {
  /** Optional callback to open the sidebar (used on mobile). */
  onMenuClick?: () => void;
  /** Current mode — owned by AppShell */
  mode: Mode;
  /** Whether chat is ready (upload done in personal, always true in company) */
  readyForChat: boolean;
  /** Whether upload is in progress */
  isUploading: boolean;
  hasUploadedOnce: boolean; 
};

/**
 * Initial assistant message shown on first load.
 */
const seed: Message[] = [
  {
    id: 'm1',
    role: 'assistant',
    content:
      UI.MESSAGES?.INITIAL_ASSISTANT_MESSAGE || 'Hi! Upload a folder to begin.',
  },
];

type TemplatePreviewData = {
  title: string;
  description?: string;
  content: string;
};

/**
 * Shape of validated settings stored in localStorage.
 */
type SettingsSnapshot = {
  embeddingProvider?: string;
  LLM?: string;
  topK?: number;
  maxTokens?: number;
  temperature?: number;
  embedding_model?: string;
};

/**
 * Ensures only final valid setting keys are extracted
 * while ignoring any unexpected or malformed fields.
 */
function pickFinalSettings(obj: any): SettingsSnapshot {
  return {
    embeddingProvider:
      typeof obj?.embeddingProvider === 'string'
        ? obj.embeddingProvider
        : undefined,
    LLM: typeof obj?.LLM === 'string' ? obj.LLM : undefined,
    topK: typeof obj?.topK === 'number' ? obj.topK : undefined,
    maxTokens:
      typeof obj?.maxTokens === 'number' ? obj.maxTokens : undefined,
    temperature:
      typeof obj?.temperature === 'number' ? obj.temperature : undefined,
     embedding_model:
      typeof obj?.embedding_model === 'string' ? obj.embedding_model : undefined,
  };
}

/**
 * Safely retrieves persisted settings from localStorage.
 * Returns an empty snapshot on parse errors or invalid data.
 */
export function getSettings(): SettingsSnapshot {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}';
    const parsed = JSON.parse(raw);
    return pickFinalSettings(parsed);
  } catch {
    return {};
  }
}

export default function ChatPane({ onMenuClick, mode, readyForChat, isUploading ,hasUploadedOnce }: ChatPaneProps) {
  // Transcript state — local to ChatPane
  const [messages, setMessages] = useState<Message[]>(seed);

  // Tracks if a chat request is in progress
  const [isSending, setIsSending] = useState(false);

  // Template preview state (unused currently — Preview Updates)
  const [templatePreview, setTemplatePreview] = useState<TemplatePreviewData | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const [isMuted, setIsMuted] = useState(false);

  // Scroll container ref
  const scrollRef = useRef<HTMLDivElement | null>(null);

  /** Appends an assistant/system message to the transcript. */
  function appendAssistant(content: string) {
    setMessages(prev => [
      ...prev,
      { id: crypto.randomUUID(), role: 'assistant', content },
    ]);
  }

  // ============================================================
  // AUDIO HELPERS
  // ============================================================

  function getAudioEl(): HTMLAudioElement | null {
    return document.getElementById('assistant-audio') as HTMLAudioElement | null;
  }

  function stopAudio() {
    const audioEl = getAudioEl();
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
  }

  function playAudio(base64Audio: string) {
    const audioEl = getAudioEl();
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
      audioEl.src = `data:audio/mp3;base64,${base64Audio}`;
      audioEl.play().catch(err => console.error('Audio play failed:', err));
    }
  }

  // ============================================================
  // CHAT SEND HANDLER → POST to API.CHAT_URL
  // ============================================================

  const handleSend = async (text: string) => {
    // Stop any currently playing audio
    stopAudio();

    // Guard: don't send while uploading
    if (isUploading) {
      appendAssistant(
        UI.MESSAGES?.UPLOAD_IN_PROGRESS || 'Upload in progress. Processing files.'
      );
      return;
    }

    // Guard: personal mode requires upload first
    // if (!readyForChat) {
    //   appendAssistant(
    //     UI.MESSAGES?.UPLOAD_REQUIRED || 'Please upload a folder to begin.'
    //   );
    //   return;
    // }
    if (!readyForChat) {
    appendAssistant(
      mode === 'personal' && hasUploadedOnce
        ? UI.MESSAGES?.MODEL_CHANGED_REUPLOAD || 'Embedding model changed. Please re-upload your documents to continue chatting.'
        : UI.MESSAGES?.UPLOAD_REQUIRED || 'Please upload your documents to begin.'
    );
    return;
  }

    // Guard: don't send while already sending
    if (isSending) {
      appendAssistant('Please wait for the current response to complete.');
      return;
    }

    // Append user message
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
    };
    setMessages(prev => [...prev, userMsg]);

    // Build payload — include mode so backend routes to correct namespace
    const payload: Record<string, any> = {
      message: text,
      mode: mode,         // "company" → company namespace, "personal" → user namespace
      settings: getSettings(),
    };

    if (DEBUG) {
      console.group('[CHAT REQUEST]');
      console.log('Message:', text);
      console.log('Mode:', mode);
      console.log('Settings:', payload.settings);
      console.groupEnd();
    }

    setIsSending(true);
    console.log('Raw localStorage:', localStorage.getItem(SETTINGS_STORAGE_KEY));
    console.log('Settings being sent:', JSON.stringify(payload.settings));
    try {
      const res = await fetch(API.CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',  // required for session cookie
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(
          `HTTP ${res.status} ${res.statusText}${txt ? ` - ${txt}` : ''}`
        );
      }

      const data = await res.json();

      let reply = '';
      try {
        const parsedAnswer = JSON.parse(data.Answer);
        reply = parsedAnswer?.choices?.[0]?.message?.content || parsedAnswer;
      } catch (e) {
        console.error('Failed to parse Answer:', e);
        reply = data.Answer;
      }

      // Format reply
      let formattedText = reply
        .replace(/\*\*/g, '')
        .replace(/\.\.+/g, '')
        .replace(/^\.\s*/gm, '')
        .replace(/\s*\n\s*/g, '\n')
        .replace(/(^|\n)(\d{1,3}\.\s+)/g, '\n$2')
        .replace(/^-\. /gm, '• ')
        .trim();

      setMessages(prev => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', content: formattedText },
      ]);

      // Play audio if available and not muted
      if (data.audio && !isMuted) {
        playAudio(data.audio);
      }

    } catch (err: any) {
      console.error('sendToBackend error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `${
            UI.MESSAGES?.CHAT_FAILED || "Sorry, I couldn't reach the server."
          }\n\nDetails: ${err?.message ?? err}`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  // ============================================================
  // AUTO-SCROLL — scrolls to bottom when messages update
  // ============================================================
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <section className={styles.pane}>
      <header className={styles.header}>
        {/* Mobile-only menu button (CSS hides on desktop) */}
        {onMenuClick && (
          <button
            type="button"
            className={styles.menuBtn}
            onClick={onMenuClick}
            aria-label={UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Open menu'}
            title={UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Open menu'}
          >
            {UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Menu'}
          </button>
        )}

        <div className={styles.title}>{UI.APP_TITLE}</div>

        <button
          type="button"
          className={styles.speakerBtn}
          onClick={() => {
            setIsMuted(prev => {
              const next = !prev;
              if (next) stopAudio();
              return next;
            });
          }}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>
      </header>

      {/* Scroll container */}
      <div className={styles.scroll} ref={scrollRef}>
        <div className={styles.inner}>
          <Messages messages={messages} />

          {/* Status indicators */}
          {isUploading && (
            <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
              {UI.STATUS.UPLOAD_IN_PROGRESS}
            </div>
          )}

          {!isUploading && !readyForChat && mode === 'personal' && (
            <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
              {UI.STATUS.NEED_UPLOAD}
            </div>
          )}

          {/* Sending indicator */}
          {isSending && (
            <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
              Generating response...
            </div>
          )}
        </div>
      </div>

      {/* Composer — upload removed, text/mic/send only */}
      <Composer
        onSend={handleSend}
        disabled={isUploading || !readyForChat || isSending}
      />

      {/* Template preview popup (Preview Updates) */}
      {showPreview && templatePreview && (
        <div
          className={styles.popupOverlay}
          onClick={() => setShowPreview(false)}
        >
          <div
            className={styles.popupContent}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{templatePreview.title}</h2>
            {templatePreview.description && <p>{templatePreview.description}</p>}
            <div
              dangerouslySetInnerHTML={{ __html: templatePreview.content }}
              style={{ marginTop: '10px' }}
            />
            <button
              onClick={() => setShowPreview(false)}
              style={{ marginTop: '10px' }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
