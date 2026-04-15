// src/config.ts
// Centralized configuration for API endpoints, UI labels, defaults, and toggles.

export const API = {
  UPLOAD_URL: 'http://localhost:8000/api/upload',
  CHAT_URL: 'http://localhost:8000/api/chat',
  CHAT_STREAM_URL: 'http://localhost:8000/api/chat/stream',
  BATCH_EXCEL_URL:"http://localhost:8000/api/batch_excel",  
  TEMPLATE_PREVIEW_URL:"http://localhost:8000/api/preview",
  TEMPLATE_UPLOAD_URL:"http://localhost:8000/api/process_template",
  SESSION_URL: 'http://localhost:8000/api/session',
  BATCH_FILE_URL: 'http://localhost:8000/api/batch_file',
};

export const UI = {
  APP_TITLE: 'Bandhan Knowledge Management',
  APP_VERSION: 'v0.1',
  STATUS: {
    NEED_UPLOAD: '',
    UPLOAD_IN_PROGRESS: '⏳ Upload in progress… processing files…',
    READY_PREFIX: '',
    GATE_MESSAGE: '⏳ Please wait — files are being processed. You can chat once ready.',
  },
  TEMPLATES:{
  Excel: ["test_questions.xlsx", "template2.xlsx", "template3.xlsx"],
  Documents: ["pdf_questions.pdf", "word_questions.docx"]
  },
  HELP: {
    EMBEDDING_MODEL:
      'The model used to convert text into dense vectors for retrieval and semantic search.',
    LLM_FOR_ANSWERING:
      'The LLM used to generate final answers from the retrieved chunks.',
    NUM_CHUNKS:
      'How many top chunks to retrieve before passing them to the LLM. Higher = more context, more cost.',
    MAX_TOKENS:
      'Upper bound on tokens the LLM may generate in its response. Lower values can reduce cost.',
    TEMPERATURE:
      'Controls randomness. 0 = deterministic (factual), 1 = creative. Typical range: 0.2–0.8.',
  },

MESSAGES: {
    INITIAL_ASSISTANT_MESSAGE: "Hello! Upload a file or folder to begin.",
    NO_FILES_DETECTED: "No files detected. Please select to proceed.",
    UPLOAD_SUCCESS_PREFIX: "Upload Succesful.",
    READY_TO_CHAT_SUFFIX: "You can ask questions now.",
    UPLOAD_FAILED: "Upload failed.",
    UPLOAD_IN_PROGRESS: "Upload in progress. Processing files.",
    UPLOAD_REQUIRED: "Please upload files to begin.",
    NO_REPLY_FROM_SERVER: "(No reply received from server)",
    CHAT_FAILED: "Sorry, I couldn't reach the server.",
    MODEL_CHANGED_REUPLOAD: "Embedding model changed. Please re-upload your documents to continue chatting.",
  },
  
  COMPOSER: {
    PLACEHOLDER: 'Send a message…',
    SEND_LABEL: 'Enter',
    UPLOAD_LABEL: '+',
    MIC_LABEL: 'Mic',
    // Accessibility labels
    A11Y_UPLOAD: 'Upload a folder',
    A11Y_MIC: 'Toggle microphone',
    A11Y_SEND: 'Send message',
    FILE_LIMIT:10,
  },
  
  ADVANCED: {
    LABEL: 'Advanced (LLM)',

    MAX_TOKENS: {
      LABEL: 'Max tokens',
      RANGE: { min: 64, max: 8192, step: 64 },
    },

    TEMPERATURE: {
      LABEL: 'Temperature',
      RANGE: { min: 0.0, max: 1.0, step: 0.1 },
    },

    DEFAULTS: {
      maxTokens: 2048,
      temperature: 0.7,
    },
  },
  
SETTINGS: {
    TRIGGER_LABEL: 'Settings',
    PANEL_ARIA_LABEL: 'Settings',

    EMBEDDING_LABEL: 'Embedding Model',
    LLM_LABEL: 'LLM for Answering',
    TOPK_LABEL: 'No of Chunks',

    // Lists drive the <option> renders. First item will be the default if none is provided.
    EMBEDDING_PROVIDERS: [
      'amazon.titan-embed-text-v2:0',
      'cohere.embed-english-v3',
      'cohere.embed-multilingual-v3',
    ],
    LLM_MODELS: [
      'Gemma 3 4B IT',
      'Claude 3 Haiku',
      'GPT-4.1',
      'Gemini 2.5 Flash'
    ],
    // Updated list
    // Slider configuration and default value for TopK.
    TOPK_RANGE: { min: 1, max: 50, step: 1 },
    TOPK_DEFAULT: 10,
  },
  
 SIDEPANEL: {
    TITLE: 'Models',
    PRIMARY_LABEL: 'Primary model',
    FOOTER_NOTE: 'Powered by Bandhan Technologies',
    OPEN_MENU_LABEL: 'Menu',
    CLOSE_LABEL: 'Close',

  },

};

export const SETTINGS_STORAGE_KEY = 'app_settings';
export const DEBUG = true;
// Clear old settings once
if (localStorage.getItem(SETTINGS_STORAGE_KEY)) {
  localStorage.removeItem(SETTINGS_STORAGE_KEY);
}