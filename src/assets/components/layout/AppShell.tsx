// src/assets/components/layout/AppShell.tsx

/**
 * AppShell
 *
 * Purpose:
 * - Defines the core layout: persistent sidebar area + main chat workspace.
 * - Controls responsive sidebar behavior:
 *   - Desktop (>= 900px): sidebar is open by default and can be closed manually.
 *   - Mobile  (< 900px): sidebar is hidden by default; can be opened from ChatPane.
 * - Owns mode, readyForChat, isUploading, embeddingModel state — shared between SidePanel and ChatPane.
 * - Initializes backend session on mount via GET /api/session.
 *
 * State lifted here because:
 * - ModeSelector (in SidePanel) triggers uploads, mode changes, and embedding model selection
 * - ChatPane needs mode + readyForChat to control chat behaviour
 * - AppShell is the common ancestor of both
 *
 * Embedding model flow:
 * - Starts as '' (no selection) — upload buttons disabled until user picks a model
 * - After upload succeeds (readyForChat=true), dropdown + buttons lock
 * - User changes model → onEmbeddingModelChange resets readyForChat=false
 *   → upload buttons re-enable, chat blocks until re-upload completes
 *   → this is the re-upload trigger, no extra button needed
 */

import { useEffect, useState, useRef } from 'react';
import styles from './AppShell.module.css';
import SidePanel from '../sidebar/SidePanel';
import ChatPane from '../chat/ChatPane';
import { fetchTemplatePreview, processTemplate } from '../sidebar/templateApi';
import { API, UI, SETTINGS_STORAGE_KEY } from '../config';
import type { EmbeddingModel } from '../sidebar/ModeSelector';

const DESKTOP_BREAKPOINT = 900;

type Mode = 'company' | 'personal';

export default function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // ── Mode & upload state (shared between SidePanel + ChatPane) ──
  const [mode, setMode] = useState<Mode>('company');
  const [readyForChat, setReadyForChat] = useState(true); // company mode = always ready
  const [isUploading, setIsUploading] = useState(false);

  // ── Embedding model selection (personal mode only) ──
  // Starts as '' (placeholder) — upload buttons disabled until user picks a model.
  // After upload succeeds, dropdown locks. User must change model to re-upload,
  // which resets readyForChat=false and blocks chat until re-upload completes.
  const [embeddingModel, setEmbeddingModel] = useState<EmbeddingModel | ''>('');
 
  const [hasUploadedOnce, setHasUploadedOnce] = useState(false);
  // ── Embedding model change handler ──
  // Changing the model after a successful upload signals re-upload intent:
  // - Resets readyForChat=false → chat is blocked
  // - Unlocks dropdown + upload buttons (via ModeSelector derived state)
  // - User must upload again with the new model before chatting
  const handleEmbeddingModelChange = (model: EmbeddingModel) => {
    setEmbeddingModel(model);
    // If upload had already succeeded, changing the model invalidates it —
    // vectors in Pinecone were indexed with the old model, must re-upload
    if (readyForChat) {
      setReadyForChat(false);
    }
  };

  // ══════════════════════════════════════════════════════════════
  // SESSION INIT - FIXED FOR REACT STRICTMODE
  // ══════════════════════════════════════════════════════════════
  // useRef persists across React remounts (StrictMode unmount/remount)
  // Ensures session initialization happens EXACTLY ONCE per page load
  const sessionInitialized = useRef(false);

  useEffect(() => {
    if (sessionInitialized.current) return;
    sessionInitialized.current = true;

    fetch(API.SESSION_URL, {
      method: 'GET',
      credentials: 'include',
    })
      .then(res => {
        if (res.ok) console.log('[Session] Initialized successfully');
      })
      .catch(err => {
        console.error('[Session] Failed to initialize session:', err);
      });
  }, []);

  // ── Responsive sidebar sync ──
  useEffect(() => {
    const sync = () => {
      const mobile = window.innerWidth < DESKTOP_BREAKPOINT;
      setIsMobile(mobile);
      setSidebarOpen(!mobile);
    };

    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  // ── Mode change handler ──
  // Company → chat immediately ready, no upload needed
  // Personal → chat blocked until user selects model + uploads
  const handleModeChange = (newMode: Mode) => {
    setMode(newMode);
    if (newMode === 'company') {
      setReadyForChat(true);
    } else {
      // Personal mode — require upload before chatting
      setReadyForChat(false);
    }
  };

  // ── Upload handler ──
  // Called by ModeSelector with selected files.
  // Appends embeddingModel to formData so backend selects the correct pipeline.
  // embeddingModel is guaranteed to be a real value here ('' is blocked by
  // upload button disabled state in ModeSelector).
  const handleUpload = async (files: File[]) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setReadyForChat(false);

    const formData = new FormData();
    files.forEach((file, idx) => {
      const relPath = (file as any).webkitRelativePath || file.name;
      formData.append(`file${idx + 1}`, file, relPath);
    });

    // Append settings snapshot + embedding model selection
    // Use 'openai' as fallback if somehow '' slips through (defensive)
    const effectiveModel = embeddingModel || 'openai';
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}';
      const settings = JSON.parse(raw);
      settings.embedding_model = effectiveModel;
      formData.append('settings', JSON.stringify(settings));
    } catch {
      formData.append(
        'settings',
        JSON.stringify({ embedding_model: effectiveModel })
      );
    }

    try {
      const res = await fetch(API.UPLOAD_URL, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${res.statusText}${text ? ` - ${text}` : ''}`);
      }

      await res.json();
      // Upload succeeded — lock dropdown + buttons, enable chat
      setReadyForChat(true);
      setHasUploadedOnce(true); 

    } catch (err: any) {
      console.error('Upload failed:', err);
      setReadyForChat(false);
    } finally {
      setIsUploading(false);
    }
  };

  const openSidebar = () => setSidebarOpen(true);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className={styles.shell}>
      {/* Overlay for mobile drawer; click to close */}
      {isMobile && sidebarOpen && (
        <div className={styles.overlay} onClick={closeSidebar} aria-hidden />
      )}

      {/* Sidebar */}
      {sidebarOpen && (
        <SidePanel
          isOpen={sidebarOpen}
          onClose={closeSidebar}
          templatesConfig={UI.TEMPLATES}
          onFetchTemplatePreview={fetchTemplatePreview}
          onUploadTemplate={(template) => processTemplate(template, mode)}
          // Mode selector props
          mode={mode}
          onModeChange={handleModeChange}
          onUpload={handleUpload}
          isUploading={isUploading}
          readyForChat={readyForChat}
          // Embedding model props
          // handleEmbeddingModelChange resets readyForChat if changing after upload
          embeddingModel={embeddingModel}
          onEmbeddingModelChange={handleEmbeddingModelChange}
        />
      )}

      {/* Main content column hosting the chat interface */}
      <div className={styles.main}>
        <ChatPane
          onMenuClick={openSidebar}
          mode={mode}
          readyForChat={readyForChat}
          isUploading={isUploading}
          hasUploadedOnce={hasUploadedOnce}
        />
      </div>
    </div>
  );
}