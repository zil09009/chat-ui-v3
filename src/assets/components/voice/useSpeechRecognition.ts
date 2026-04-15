/**
 * useSpeechRecognition
 * --------------------
 * A lightweight React hook around the Web Speech API (SpeechRecognition).
 *
 * Features:
 *  - start(): begin a listening session (single utterance by default).
 *  - stop(): user-initiated stop (also clears interim immediately).            [A]
 *  - Auto-stop after a silence timeout (silenceMs).                            [Built-in]
 *  - Guard double starts to avoid DOMException on rapid clicks.                [B]
 *  - Friendly error messages for 'no-speech' / 'audio-capture' / 'not-allowed' [C]
 *  - Stop recognition if the tab loses visibility (optional hardening).        [D]
 *
 * Support:
 *  - Best on Chrome/Edge + Android WebView. Safari partial, Firefox limited.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    webkitSpeechRecognition?: any;
    SpeechRecognition?: any;
  }
}

/** Hook options */
export type SpeechRecognitionOptions = {
  lang?: string;            // e.g., "en-IN", "en-US", "hi-IN"
  interimResults?: boolean; // show partial live text while speaking
  continuous?: boolean;     // keep listening after first result (usually false for chat)
  silenceMs?: number;       // auto-stop after this many ms of silence (0 to disable)
};

/** Hook state */
export type SpeechState = {
  supported: boolean;
  listening: boolean;
  transcript: string;       // final transcript for this session (accumulated)
  interim: string;          // most recent interim (partial) transcript
  error?: string | null;
};

/** Hook API */
export type SpeechAPI = SpeechState & {
  start: () => Promise<void>;
  stop: () => void;
  reset: () => void;
};

export function useSpeechRecognition(
  {
    lang = 'en-IN',
    interimResults = true,
    continuous = false,
    silenceMs = 4000,
  }: SpeechRecognitionOptions = {}
): SpeechAPI {
  const recognitionRef = useRef<any | null>(null);
  const silenceTimerRef = useRef<number | null>(null);

  // Prevent rapid double-starts throwing "recognition has already started" errors. [B]
  const startingRef = useRef<boolean>(false);

  const [state, setState] = useState<SpeechState>({
    supported: false,
    listening: false,
    transcript: '',
    interim: '',
    error: null,
  });

  // --- Initialize the native SpeechRecognition instance and wire events ---
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const Native = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Native) {
      setState(prev => ({ ...prev, supported: false }));
      return;
    }

    setState(prev => ({ ...prev, supported: true }));

    const rec = new Native();
    rec.lang = lang;
    rec.interimResults = interimResults;
    rec.continuous = continuous;

    rec.onstart = () => {
      startingRef.current = false; // start resolved
      setState(prev => ({ ...prev, listening: true, error: null }));

      // Begin (or reset) the silence timer as soon as we start listening.
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      if (silenceMs > 0) {
        silenceTimerRef.current = window.setTimeout(() => {
          try { rec.stop(); } catch {}
        }, silenceMs);
      }
    };

    rec.onend = () => {
      setState(prev => ({ ...prev, listening: false }));
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };

    rec.onerror = (e: any) => {
      // [C] Friendly error messages for common cases.
      const code = e?.error;
      let message = 'Speech recognition error';
      if (code === 'no-speech') message = 'No speech detected. Try again.';
      else if (code === 'audio-capture') message = 'No microphone found or permission denied.';
      else if (code === 'not-allowed') message = 'Microphone permission was blocked.';
      else if (typeof code === 'string') message = `Speech error: ${code}`;

      setState(prev => ({ ...prev, error: message, listening: false }));

      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      startingRef.current = false;
    };

    rec.onresult = (event: any) => {
      // Reset silence timer on any result → only fires when user truly stops speaking.
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      if (silenceMs > 0) {
        silenceTimerRef.current = window.setTimeout(() => {
          try { rec.stop(); } catch {}
        }, silenceMs);
      }

      let finalChunk = '';
      let interimChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) finalChunk += text + ' ';
        else if (interimResults) interimChunk += text;
      }

      setState(prev => ({
        ...prev,
        transcript: (prev.transcript + finalChunk).trim(),
        interim: interimChunk,
      }));
    };

    recognitionRef.current = rec;

    // [D] Stop recognition if the tab goes hidden to avoid weird background capture.
    const handleVisibility = () => {
      if (document.hidden) {
        try { recognitionRef.current?.stop(); } catch {}
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      try { rec.abort(); } catch {}
      recognitionRef.current = null;

      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      startingRef.current = false;
    };
  }, [lang, interimResults, continuous, silenceMs]);

  // --- Controls ---

  /** Begin a listening session (guard double starts). [B] */
  const start = useCallback(async () => {
    if (!state.supported || !recognitionRef.current) {
      setState(prev => ({ ...prev, error: 'SpeechRecognition not supported in this browser.' }));
      return;
    }
    if (state.listening || startingRef.current) return; // already starting/started

    // Fresh session state
    setState(prev => ({ ...prev, transcript: '', interim: '', error: null }));

    try {
      startingRef.current = true;
      recognitionRef.current.start();
    } catch (err: any) {
      startingRef.current = false;
      setState(prev => ({ ...prev, error: err?.message || 'Failed to start recognition' }));
    }
  }, [state.supported, state.listening]);

  /** User-initiated stop (also clears interim immediately for crisp UX). [A] */
  const stop = useCallback(() => {
    try { recognitionRef.current?.stop(); } catch {}
    setState(prev => ({ ...prev, interim: '' })); // [A] clear interim right away
    startingRef.current = false;
  }, []);

  /** Reset transcript & interim buffers without touching the mic. */
  const reset = useCallback(() => {
    setState(prev => ({ ...prev, transcript: '', interim: '', error: null }));
  }, []);

  return {
    ...state,
    start,
    stop,
    reset,
  };
}