// src/assets/components/chat/TemplateSelector.tsx

import { useRef, useState, useEffect } from "react";
import dropdownStyles from "./TemplateSelector.module.css";
import modalStyles from "./TemplateSelector.module.css";
import { processTemplate, processBatchFile } from "./templateApi";

/**
 * Preview data type: can be table or text
 */
type PreviewData =
  | { type: "table"; columns: string[]; rows: any[] }
  | { type: "text"; content: string };

type TemplateSelectorProps = {
  templatesConfig: Record<string, string[]>;
  onFetchPreview: (template: string) => Promise<PreviewData>;
  onUploadTemplate: (template: string) => void;
  /** Current mode from AppShell — determines which namespace to search */
  mode: "company" | "personal";
};

/**
 * TemplateSelector Component
 *
 * Responsibilities:
 * - Display template categories and templates in dropdown.
 * - Fetch & show template preview in modal.
 * - Process predefined template → StreamingResponse download.
 * - Custom Excel upload → batch process → StreamingResponse download.
 *
 * Mode awareness:
 * - Receives mode prop from SidePanel (owned by AppShell)
 * - Passes mode to both processTemplate and processBatchFile
 * - Backend routes to correct Pinecone namespace based on mode
 */

function useOutsideClose<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) onClose();
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, [onClose]);

  return ref;
}

export default function TemplateSelector({
  templatesConfig,
  onFetchPreview,
  mode,
}: TemplateSelectorProps) {
  // ---------------- State ----------------
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [message, setMessage] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState("");

  const rootRef = useOutsideClose<HTMLDivElement>(() => setDropdownOpen(false));

  // ---------------- Shared download helper ----------------
  // Receives a Blob + filename → triggers browser download dialog.
  // Used by both predefined template and custom upload flows.
  const triggerDownload = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // ---------------- Predefined template handlers ----------------

  /**
   * When a predefined template is clicked:
   * - Set selected template
   * - Fetch preview from API
   * - Open preview modal
   */
  const handleTemplateClick = async (template: string) => {
    setSelectedTemplate(template);
    setLoading(true);
    try {
      const data = await onFetchPreview(template);
      setPreview(data);
      setPreviewOpen(true);
    } catch (err) {
      console.error("Failed to fetch preview:", err);
      setMessage("Failed to load preview");
    } finally {
      setLoading(false);
    }
  };

  /**
   * When Process button is clicked in modal:
   * - Passes current mode so backend searches correct namespace
   * - Calls /api/process_template/{template_name}
   * - Backend returns StreamingResponse
   * - Triggers browser download
   */
  const handleProcess = async () => {
    if (!selectedTemplate) {
      setMessage("No template selected");
      return;
    }

    try {
      setPreviewOpen(false);
      setProcessing(true);
      setMessage("Processing...");

      // Pass mode → backend routes to company or personal namespace
      const { blob, filename } = await processTemplate(selectedTemplate, mode);

      triggerDownload(blob, filename);
      setMessage(`Downloaded (${selectedTemplate})`);

    } catch (err) {
      console.error(err);
      setMessage("Processing failed");
    } finally {
      setProcessing(false);
    }
  };

  // ---------------- Custom file upload handler ----------------

  /**
   * Opens Excel file picker for custom upload.
   * Passes current mode so backend searches correct namespace.
   * Sends file to /api/batch_file.
   * Backend processes questions and returns StreamingResponse.
   * Triggers browser download of processed file.
   */
  const handleCustomUpload = () => {
    if (processing) return;

    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".xlsx"; // Excel only — validated on backend too

    input.onchange = async (e: any) => {
    const file: File | undefined = e.target?.files?.[0];
    if (!file) return;

    // Frontend validation — don't rely on accept alone
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'xlsx') {
        alert('Only Excel (.xlsx) files are supported for custom uploads.');
        return;
      }

      setDropdownOpen(false);
      setProcessing(true);
      setMessage(`Processing ${file.name}...`);

      try {
        // Pass mode → backend routes to company or personal namespace
        const { blob, filename } = await processBatchFile(file, mode);

        triggerDownload(blob, filename);
        setMessage(`Downloaded (${filename})`);

      } catch (err: any) {
        console.error("Batch file processing failed:", err);
        setMessage(`Processing failed: ${err?.message ?? err}`);
      } finally {
        setProcessing(false);
      }
    };

    input.click();
  };

  // ---------------- Render ----------------
  return (
    <div className={dropdownStyles.settings} ref={rootRef}>

      {/* ---------------- Dropdown Trigger ---------------- */}
      <button
        className={dropdownStyles.trigger}
        onClick={() => setDropdownOpen((s) => !s)}
        disabled={processing}
      >
        <span className={dropdownStyles.triggerLabel}>
          {processing ? "Processing..." : "Templates"}
        </span>
        <svg className={dropdownStyles.chevron} viewBox="0 0 24 24">
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
        </svg>
      </button>

      {/* Status message */}
      {message && (
        <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
          {message}
        </div>
      )}

      {/* ---------------- Dropdown Panel ---------------- */}
      <div
        className={dropdownStyles.panel}
        data-open={dropdownOpen ? "true" : "false"}
      >
        {/* Predefined template categories */}
        {Object.keys(templatesConfig).map((category) => (
          <div key={category} className={dropdownStyles.row}>
            <div className={dropdownStyles.label}>{category}</div>
            {templatesConfig[category].map((template) => (
              <button
                key={template}
                className={dropdownStyles.select}
                onClick={() => handleTemplateClick(template)}
              >
                {template}
              </button>
            ))}
          </div>
        ))}

        {/* Custom Excel upload — always at bottom of dropdown */}
        <div className={dropdownStyles.row}>
          <div className={dropdownStyles.label}>Custom Upload</div>
          <button
            className={dropdownStyles.select}
            onClick={handleCustomUpload}
            disabled={processing}
            title="Upload your own Excel file with questions"
          >
            {processing ? "Processing..." : "📄 Upload Excel File"}
          </button>
        </div>
      </div>

      {/* ---------------- Preview Modal ---------------- */}
      {previewOpen && (
        <div className={modalStyles.overlay}>
          <div className={modalStyles.modal}>

            {/* Header */}
            <div className={modalStyles.header}>
              <div className={modalStyles.title}>{selectedTemplate}</div>
              <button
                className={modalStyles.closeBtn}
                onClick={() => setPreviewOpen(false)}
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className={modalStyles.body}>
              {loading && (
                <div className={modalStyles.loading}>Loading preview...</div>
              )}

              {!loading && preview?.type === "table" && (
                <table className={modalStyles.table}>
                  <thead>
                    <tr className={modalStyles.tr}>
                      {preview.columns.map((col) => (
                        <th key={col} className={modalStyles.th}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row, i) => (
                      <tr key={i} className={modalStyles.tr}>
                        {preview.columns.map((col) => (
                          <td key={col} className={modalStyles.td}>
                            {row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {!loading && preview?.type === "text" && (
                <pre className={modalStyles.textPreview}>{preview.content}</pre>
              )}
            </div>

            {/* Footer */}
            <div className={modalStyles.footer}>
              <button
                className={`${modalStyles.button} ${modalStyles.primary}`}
                onClick={handleProcess}
                disabled={processing}
              >
                {processing ? "Processing..." : "Process"}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}