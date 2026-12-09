import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import styles from "./ConfirmDialog.module.css";

export default function ConfirmDialog({
  heading,
  subject,
  confirmLabel,
  detail,
  // Default parameters, not defaultProps: React 19 dropped defaultProps on
  // function components, so setting them there would silently do nothing.
  confirmBusyLabel = "Working...",
  alternativeLabel,
  alternativeBusyLabel = "Working...",
  alternativeHint,
  onAlternative,
  error,
  pending = "",
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const busy = pending !== "";

  // showModal is what gives the focus trap, the inert background and Escape
  // to close. Rendering <dialog open> instead would provide none of them.
  useEffect(() => {
    const node = dialogRef.current;

    if (node && !node.open) {
      node.showModal();
      // Start on the safe choice. Without this the browser focuses the first
      // button in the dialog, which is the destructive one, so Enter straight
      // after opening would delete the record.
      cancelRef.current?.focus();
    }
  }, []);

  function handleCancelEvent(event) {
    // Escape would close the element directly, leaving React still rendering
    // it. Closing is driven by the parent's state instead.
    event.preventDefault();

    if (!busy) {
      onCancel();
    }
  }

  return (
    <dialog className={styles.dialog} ref={dialogRef} onCancel={handleCancelEvent}>
      <h2 className={styles.heading}>{heading}</h2>

      <p className={styles.message}>
        <span className={styles.subject}>{subject}</span> will be removed. This cannot be
        undone.
      </p>

      {/* What else goes with it. A cascade the person only finds out about
          afterwards is not a confirmed decision. */}
      {detail && <p className={styles.detail}>{detail}</p>}

      {/* The study found people reaching for delete when they meant to stop
          working on something. The non-destructive option is offered at the
          moment of the decision rather than left to be remembered. */}
      {onAlternative && alternativeHint && (
        <p className={styles.hint}>{alternativeHint}</p>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.confirm}
          onClick={onConfirm}
          disabled={busy}
        >
          {pending === "confirm" ? confirmBusyLabel : confirmLabel}
        </button>

        {onAlternative && (
          <button
            type="button"
            className={styles.alternative}
            onClick={onAlternative}
            disabled={busy}
          >
            {pending === "alternative" ? alternativeBusyLabel : alternativeLabel}
          </button>
        )}

        <button
          ref={cancelRef}
          type="button"
          className={styles.cancel}
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
      </div>
    </dialog>
  );
}

ConfirmDialog.propTypes = {
  heading: PropTypes.string.isRequired,
  subject: PropTypes.string.isRequired,
  confirmLabel: PropTypes.string.isRequired,
  detail: PropTypes.string,
  confirmBusyLabel: PropTypes.string,
  alternativeLabel: PropTypes.string,
  alternativeBusyLabel: PropTypes.string,
  alternativeHint: PropTypes.string,
  onAlternative: PropTypes.func,
  error: PropTypes.string,
  // "" when idle, otherwise which button is waiting on the server, so only
  // that button changes its label while every button is disabled.
  pending: PropTypes.oneOf(["", "confirm", "alternative"]),
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
