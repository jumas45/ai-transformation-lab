import { useEffect } from "react";

interface StatusNoticeProps {
  message: string;
  onDismiss: () => void;
}

export default function StatusNotice({
  message,
  onDismiss,
}: StatusNoticeProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 4_500);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss]);

  return (
    <section
      aria-atomic="true"
      className="transient-status"
      role="status"
    >
      <span>{message}</span>
      <button
        aria-label="Dismiss notification"
        onClick={onDismiss}
        type="button"
      >
        Dismiss
      </button>
    </section>
  );
}
