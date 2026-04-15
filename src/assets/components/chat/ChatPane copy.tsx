// // src/assets/components/chat/ChatPane.tsx

// /**
//  * ChatPane Component
//  *
//  * Orchestrates the chat UI:
//  * - Manages uploaded file state and gating chat readiness.
//  * - Manages transcript (user + assistant).
//  * - Handles upload → POST to backend upload API.
//  * - Handles chat → POST to backend chat API.
//  * - Passes state into Messages and Composer components.
//  *
//  * Responsive note:
//  * - Accepts an optional `onMenuClick` prop that, when present, renders a mobile
//  *   menu button in the header. The parent (AppShell) controls the sidebar state.
//  */

// import { useEffect, useRef, useState } from 'react'; // [SCROLL] added useRef, useEffect
// import styles from './ChatPane.module.css';
// import Messages from './Messages';
// import Composer from './Composer';
// import type { Message } from '../../types/chat';
// import { API, UI, SETTINGS_STORAGE_KEY, DEBUG } from '../config';

// // import ExcelUploadDropdown from '../sidebar/ExcelUploadDropdown';
// type ChatPaneProps = {
//   /** Optional callback to open the sidebar (used on mobile). */
//   onMenuClick?: () => void;
// };

// /**
//  * Initial assistant message shown on first load.
//  * Uses config value if provided, otherwise keeps a safe fallback.
//  */
// const seed: Message[] = [
//   {
//     id: 'm1',
//     role: 'assistant',
//     content:
//       UI.MESSAGES?.INITIAL_ASSISTANT_MESSAGE || 'Hi! Upload a folder to begin.',
//   },
// ];
// // Add near the top, after imports
// type TemplatePreviewData = {
//   title: string;          // template title
//   description?: string;   // optional description
//   content: string;        // HTML or text content for preview
// };
// /**
//  * Shape of validated settings stored in localStorage.
//  */
// type SettingsSnapshot = {
//   embeddingProvider?: string;
//   LLM?: string;
//   topK?: number;
//   maxTokens?: number;
//   temperature?: number;
// };

// /**
//  * Ensures only final valid setting keys are extracted
//  * while ignoring any unexpected or malformed fields.
//  */
// function pickFinalSettings(obj: any): SettingsSnapshot {
//   return {
//     embeddingProvider:
//       typeof obj?.embeddingProvider === 'string'
//         ? obj.embeddingProvider
//         : undefined,
//     LLM: typeof obj?.LLM === 'string' ? obj.LLM : undefined,
//     topK: typeof obj?.topK === 'number' ? obj.topK : undefined,
//     maxTokens:
//       typeof obj?.maxTokens === 'number' ? obj.maxTokens : undefined,
//     temperature:
//       typeof obj?.temperature === 'number' ? obj.temperature : undefined,
//   };
// }

// /**
//  * Safely retrieves persisted settings from localStorage.
//  * Returns an empty snapshot on parse errors or invalid data.
//  */
// export function getSettings(): SettingsSnapshot {
//   try {
//     const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) || '{}';
//     const parsed = JSON.parse(raw);
//     return pickFinalSettings(parsed);
//   } catch {
//     return {};
//   }
// }

// export default function ChatPane({ onMenuClick ,}: ChatPaneProps) {
//   // Transcript state container.
//   const [messages, setMessages] = useState<Message[]>(seed);

//   // Upload gating and progress flags.
//   const [readyForChat, setReadyForChat] = useState(false);
//   const [isUploading, setIsUploading] = useState(false);
//   // ---------------- Template Preview ----------------
//   const [templatePreview, setTemplatePreview] = useState<TemplatePreviewData | null>(null);
//   const [showPreview, setShowPreview] = useState(false);
//   // ---------------- Batch / Excel Processing ----------------

//   // Controls Excel uploader visibility
//   // const [excelReady, setExcelReady] = useState(false);

//   // Tracks if Excel batch processing is running
//   // const [isBatchProcessing, setIsBatchProcessing] = useState(false);
//   // Upload metadata used for grouping and backend references.
//   // const [uploadedCount, setUploadedCount] = useState(0);
//   const [uploadId, setUploadId] = useState<string | null>(null);
//   const [isMuted, setIsMuted] = useState(false);
//   // [SCROLL] ref to the scroll container
//   const scrollRef = useRef<HTMLDivElement | null>(null);

//   /** Appends an assistant/system message to the transcript. */
//   function appendAssistant(content: string) {
//     setMessages(prev => [
//       ...prev,
//       { id: crypto.randomUUID(), role: 'assistant', content },
//     ]);
//   }

//   // ============================================================
//   // 1) FILE UPLOAD HANDLER → POST to API.UPLOAD_URL
//   // ============================================================

//   /**
//    * Handles folder upload, posts selected files plus user settings to backend.
//    * UI is blocked until backend acknowledges upload (expected behavior).
//    */
//   const handleUpload = async (files: File[]) => {
//     if (!files || files.length === 0) {
//       appendAssistant(
//         UI.MESSAGES?.NO_FILES_DETECTED ||
//           'No files detected. Please choose a folder with documents.',
//       );
//       return;
//     }

//     setIsUploading(true);
//     setReadyForChat(false);
//     // setUploadedCount(0);
//     setUploadId(null);

//     const formData = new FormData();
//     files.forEach((file, idx) => {
//       const relPath = (file as any).webkitRelativePath || file.name;
//       formData.append(`file${idx + 1}`, file, relPath);
//     });

//     // Append validated settings snapshot.
//     const settings = getSettings();
//     formData.append('settings', JSON.stringify(settings));

//     if (DEBUG) {
//       console.groupCollapsed('[UPLOAD REQUEST]');
//       console.log('files:', files);
//       console.log('settings snapshot:', settings);
//       formData.forEach((v, k) => console.log('→', k, v));
//       console.groupEnd();
//     }

//     try {
//       const res = await fetch(API.UPLOAD_URL, {
//         method: 'POST',
//         body: formData,
//         credentials: "include",
//       });

//       if (!res.ok) {
//         const text = await res.text().catch(() => '');
//         throw new Error(
//           `HTTP ${res.status} ${res.statusText}${
//             text ? ` - ${text}` : ''
//           }`,
//         );
//       }

//       const data = await res.json();
//       // const count =
//       //   typeof data?.count === 'number' ? data.count : files.length;

//       // setUploadedCount(count);
//       setReadyForChat(true);
 
//       if (data?.uploadId) setUploadId(String(data.uploadId));

//       appendAssistant(
//         `${UI.MESSAGES?.UPLOAD_SUCCESS_PREFIX || 'Folder uploaded.'}  ${
//           UI.MESSAGES?.READY_TO_CHAT_SUFFIX || 'You can ask questions now.'
//         }`,
//       );
     
//     } catch (err: any) {
//       console.error('Upload failed:', err);

//       setReadyForChat(false);
//       // setUploadedCount(0);
//       setUploadId(null);

//       appendAssistant(
//         `${
//           UI.MESSAGES?.UPLOAD_FAILED || 'Upload failed.'
//         } Details: ${err?.message ?? err}`,
//       );
//     } finally {
//       setIsUploading(false);
//     }
//   };
  


//   // ============================================================
//   // 2) CHAT SEND HANDLER → POST to API.CHAT_URL
//   // ============================================================

// let audioEl = document.getElementById('assistant-audio') as HTMLAudioElement;

// const playAudio = (base64Audio: string) => {
//   if (audioEl) {
//     // Stop current audio if playing
//     audioEl.pause();
//     audioEl.currentTime = 0;

//     // Set new audio source
//     audioEl.src = `data:audio/mp3;base64,${base64Audio}`;

//     // Play
//     audioEl.play().catch(err => console.error('Audio play failed:', err));
//   }
// };

// const handleSend = async (text: string) => {
//   // 🔹 Stop currently playing audio immediately
//   if (audioEl) {
//     audioEl.pause();
//     audioEl.currentTime = 0;

//   }

//   // Uploading checks
//   if (isUploading) {
//     appendAssistant(
//       UI.MESSAGES?.UPLOAD_IN_PROGRESS || 'Upload in progress. Processing files.'
//     );
//     return;
//   }

//   if (!readyForChat) {
//     appendAssistant(
//       UI.MESSAGES?.UPLOAD_REQUIRED || 'Please upload a folder to begin.'
//     );
//     return;
//   }

//   // Append user message
//   const userMsg: Message = {
//     id: crypto.randomUUID(),
//     role: 'user',
//     content: text,
//   };
//   setMessages(prev => [...prev, userMsg]);

//   const payload: Record<string, any> = {
//     message: text,
//     settings: getSettings(),
//   };
//   if (uploadId) payload.uploadId = uploadId;

//   if (DEBUG) {
//     console.group('[CHAT REQUEST]');
//     console.log('Message:', text);
//     console.log('Settings:', payload.settings);
//     console.log('Upload ID:', uploadId);
//     console.groupEnd();
//   }

//   try {
//     const res = await fetch(API.CHAT_URL, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(payload),
//       credentials: 'include',  
//     });

//     if (!res.ok) {
//       const txt = await res.text().catch(() => '');
//       throw new Error(
//         `HTTP ${res.status} ${res.statusText}${txt ? ` - ${txt}` : ''}`
//       );
//     }

//     const data = await res.json();
  

//     let reply = '';
//     try {
//       const parsedAnswer = JSON.parse(data.Answer);
//       reply = parsedAnswer?.choices?.[0]?.message?.content || parsedAnswer;
//     } catch (e) {
//       console.error('Failed to parse Answer:', e);
//       reply = data.Answer;
//     }

//        // Format paragraphs
//   let formattedText = reply
//   .replace(/\*\*/g, '')
//   .replace(/\.\.+/g, '')              // remove repeated dots
//   .replace(/^\.\s*/gm, '')            // remove lines starting with dot
//   .replace(/\s*\n\s*/g, '\n')         // normalize line breaks
//   .replace(/(^|\n)(\d{1,3}\.\s+)/g, '\n$2') // only add newline if missing
//   .replace(/^-\. /gm, '• ')           // bullets
//   .trim();

//     // Set formatted text in messages
//     setMessages(prev => [
//       ...prev,
//       { id: crypto.randomUUID(), role: 'assistant', content: formattedText },
//     ]);

//     // 🔊 Play audio for this response
//     if (data.audio && !isMuted) {
//     playAudio(data.audio);
//     }

//   } catch (err: any) {
//     console.error('sendToBackend error:', err);
//     setMessages(prev => [
//       ...prev,
//       {
//         id: crypto.randomUUID(),
//         role: 'assistant',
//         content: `${  
//           UI.MESSAGES?.CHAT_FAILED ||
//           "Sorry, I couldn't reach the server."
//         }\n\nDetails: ${err?.message ?? err}`,
//       },
//     ]);
//   }
// };

// // const fetchTemplatePreview = async ( template: string) => {
// //   try {
// //     const res = await fetch(`${API.TEMPLATE_PREVIEW_URL}/${template}`);
// //     if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
// //     const data = await res.json();
// //     return data.preview as TemplatePreviewData;
// //   } catch (err) {
// //     console.error("Template preview fetch failed:", err);
// //     throw err;
// //   }
// // };
// // const handleShowTemplate = async ( template: string) => {
// //   try {
// //     const preview = await fetchTemplatePreview( template);
// //     setTemplatePreview(preview);
// //     setShowPreview(true);
// //   } catch (err) {
// //     appendAssistant(`Failed to load template preview: ${err}`);
// //   }
// // };

//   // ============================================================
//   // [SCROLL] — Auto-scroll to bottom when messages update
//   // ============================================================
//   useEffect(() => {
//     const el = scrollRef.current;
//     if (!el) return;
//     el.scrollTop = el.scrollHeight;
//   }, [messages]);

//   // ============================================================
//   // RENDER
//   // ============================================================

//   return (
//     <section className={styles.pane}>
//       <header className={styles.header}>
//         {/* Mobile-only menu button (CSS hides on desktop) */}
//         {onMenuClick && (
//           <button
//             type="button"
//             className={styles.menuBtn}
//             onClick={onMenuClick}
//             aria-label={UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Open menu'}
//             title={UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Open menu'}
//           >
//             {UI?.SIDEPANEL?.OPEN_MENU_LABEL || 'Menu'}
//           </button>
//         )}

//         <div className={styles.title}>{UI.APP_TITLE}</div>
//             {/* <div className={styles.tag}>{UI.APP_VERSION}</div> */}
//             <button
//   type="button"
//   className={styles.speakerBtn}
//   onClick={() => {
//     setIsMuted(prev => {
//       const next = !prev;

//       if (next && audioEl) {
//         audioEl.pause();
//         audioEl.currentTime = 0;
//       }

//       return next;
//     });
//   }}
// >
//   {isMuted ? '🔇' : '🔊'}
// </button>
//       </header>

//       {/* [SCROLL] attach ref here so only this area scrolls */}
//       <div className={styles.scroll} ref={scrollRef}>
//         <div className={styles.inner}>
//           <Messages messages={messages} />

//           {/* Status line - unified messaging based on gating flags */}
//           {isUploading && (
//             <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
//               {UI.STATUS.UPLOAD_IN_PROGRESS}
//             </div>
//           )}

//           {!isUploading && !readyForChat && (
//             <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 8 }}>
//               {UI.STATUS.NEED_UPLOAD}
//             </div>
//           )}

//         </div>
//       </div>

//       {/* Composer disabled while uploading or before upload completes */}
//       <Composer
//         onSend={handleSend}
//         onUpload={handleUpload}
//         disabled={isUploading || !readyForChat}
//       />
//        {/* <ExcelUploadDropdown
//         excelReady={readyForChat}
//         isBatchProcessing={isBatchProcessing}
//         onExcelUpload={handleExcelUpload}
//       /> */}
//       {showPreview && templatePreview && (
//   <div
//     className={styles.popupOverlay}
//     onClick={() => setShowPreview(false)}
//   >
//     <div
//       className={styles.popupContent}
//       onClick={(e) => e.stopPropagation()}
//     >
//       <h2>{templatePreview.title}</h2>
//       {templatePreview.description && <p>{templatePreview.description}</p>}
//       <div
//         dangerouslySetInnerHTML={{ __html: templatePreview.content }}
//         style={{ marginTop: '10px' }}
//       />
//       <button
//         onClick={() => setShowPreview(false)}
//         style={{ marginTop: '10px' }}
//       >
//         Close
//       </button>
//     </div>
//   </div>
// )}
//     </section>
//   );
// }