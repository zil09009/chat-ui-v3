// src/assets/components/chat/Messages.tsx

/**
 * Messages
 *
 * Renders the full chat transcript supplied by the parent component.
 * Each message is styled according to its role ("assistant" or "user").
 *
 * Developer Notes:
 * - This component is intentionally stateless and pure.
 * - Rendering relies solely on the `messages` array passed from ChatPane.
 * - Keys use message IDs to ensure stable reconciliation.
 * - No business logic or formatting transformation occurs here; the parent
 *   provides finalized message content.
 */

import styles from './Messages.module.css';
import type { Message } from '../../types/chat';

export default function Messages({ messages }: { messages: Message[] }) {
  return (
    <div className={styles.list}>
      {messages.map((m) => (
        <div
          key={m.id}
          className={`${styles.msg} ${
            m.role === 'assistant' ? styles.assistant : styles.user
          }`}
          style={{ whiteSpace: 'pre-wrap' }}
        >
          {m.content}
        </div>
      ))}
    </div>
  );
}