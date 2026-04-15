// src/assets/components/sidebar/ExcelUploadDropdown.tsx
import { useState } from 'react';
import styles from './SidePanel.module.css';

export default function ExcelUploadDropdown({
  excelReady,
  isBatchProcessing,
  onExcelUpload,
}: {
  excelReady: boolean;
  isBatchProcessing: boolean;
  onExcelUpload?: (file: File) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.settings}>
      {/* Dropdown toggle */}
      <button
        className={styles.trigger}
        type="button"
        onClick={() => setOpen(prev => !prev)}
      >
        <span className={styles.triggerLabel}>Upload ⌄</span>
        <svg
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
          viewBox="0 0 24 24"
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Dropdown panel */}
      <div className={styles.panel} data-open={open ? 'true' : 'false'}>
       
        <div className={styles.excelUploadGroup}>
      <div className={styles.groupLabel}>Upload Questions (Excel)</div>

      <label className={styles.excelButton}>
        {isBatchProcessing ? 'Processing...' : 'Choose File'}
        <input
          type="file"
          accept=".xlsx,.xls"
          disabled={!excelReady || isBatchProcessing}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && onExcelUpload) {
              onExcelUpload(file);
            }
          }}
        />
      </label>

      {!excelReady && (
        <div className={styles.excelStatus}>
          Upload documents first to enable this
        </div>
      )}

      {isBatchProcessing && (
        <div className={styles.excelStatus}>
          Processing Excel...
        </div>
      )}
    </div>
      </div>
    </div>
  );
}