// src/assets/components/api/templateApi.ts

import { API } from "../config";
import { getSettings } from "../chat/ChatPane";

export type TemplatePreviewData =
  | { type: "table"; columns: string[]; rows: any[] }
  | { type: "text"; content: string };

// ============================================================
// fetchTemplatePreview
// Fetches preview data for a predefined template from blob.
// Returns table or text preview for display in modal.
// No mode needed — preview is read-only, not namespace-dependent.
// ============================================================
export const fetchTemplatePreview = async (
  template: string
): Promise<TemplatePreviewData> => {
  const url = `${API.TEMPLATE_PREVIEW_URL}/${encodeURIComponent(template)}`;

  const res = await fetch(url, {
    credentials: "include", // required for session cookie
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  return data.preview as TemplatePreviewData;
};

// ============================================================
// processTemplate
// Processes a predefined template from Azure Blob Storage.
// Sends mode so backend searches correct Pinecone namespace:
//   company  → shared company knowledge base
//   personal → user's own uploaded documents (sessionId cookie)
// Backend returns StreamingResponse → read as blob for download.
// ============================================================
export const processTemplate = async (
  template: string,
  mode: "company" | "personal"
): Promise<{ blob: Blob; filename: string }> => {
  const settings = getSettings();

  const res = await fetch(
    `${API.TEMPLATE_UPLOAD_URL}/${encodeURIComponent(template)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template,
        settings,
        mode, // ← tells backend which namespace to search
      }),
      credentials: "include", // required for session cookie
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Server returned ${res.status}${text ? ` - ${text}` : ""}`);
  }

  // Backend returns StreamingResponse → read as blob directly
  const blob = await res.blob();
  return { blob, filename: template };
};

// ============================================================
// processBatchFile
// Processes a user-uploaded custom Excel file.
// Sends mode inside settings form field so backend searches
// correct Pinecone namespace:
//   company  → shared company knowledge base
//   personal → user's own uploaded documents (sessionId cookie)
// Backend returns StreamingResponse → read as blob for download.
//
// Excel only — matches /api/batch_file backend scope.
// Concurrent safe:
//   - Each call creates its own FormData instance
//   - Session cookie identifies user's namespace on backend
//   - No shared state between concurrent users
// ============================================================
export const processBatchFile = async (
  file: File,
  mode: "company" | "personal"
): Promise<{ blob: Blob; filename: string }> => {
  const settings = getSettings();

  const formData = new FormData();
  formData.append("file", file, file.name);

  // mode sent inside settings JSON so backend can read it
  // alongside LLM + temperature from the same settings object
  formData.append(
    "settings",
    JSON.stringify({ ...settings, mode })
  );

  const res = await fetch(API.BATCH_FILE_URL, {
    method: "POST",
    body: formData,
    credentials: "include", // required for session cookie
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Server returned ${res.status}${text ? ` - ${text}` : ""}`);
  }

  // Backend returns StreamingResponse → read as blob directly
  const blob = await res.blob();
  return { blob, filename: file.name };
};