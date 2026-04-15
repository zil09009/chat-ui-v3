// src/assets/components/common/InfoTooltip.tsx
import styles from './InfoTooltip.module.css';

export default function InfoTooltip({
  text,
  ariaLabel = 'More information',
  placement = 'left',
  /** New: control the circular icon size (in px). Default 20. */
  size = 12,
  /** New: render like a superscript badge (raised above the baseline). */
  superscript = false,
  className = '',
}: {
  text: React.ReactNode;
  ariaLabel?: string;
  placement?: 'left' | 'right' | 'center';
  size?: number;
  superscript?: boolean;
  className?: string;
}) {
  // Hover/focus behavior is handled purely in CSS.
  return (
    <span
      className={`${styles.wrapper} ${superscript ? styles.sup : ''} ${className}`}
      // expose CSS var so you can change size per-instance
      style={{ ['--info-size' as any]: `${size}px` }}
    >
      <button
        type="button"
        className={styles.icon}
        aria-label={ariaLabel}
      >
        i
      </button>

      <div
        className={`${styles.tooltip} ${
          placement === 'right'
            ? styles.alignRight
            : placement === 'center'
            ? styles.alignCenter
            : ''
        }`}
        role="note"
      >
        {text}
      </div>
    </span>
  );
}