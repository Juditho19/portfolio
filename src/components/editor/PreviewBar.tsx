import styles from "./show.module.css";

interface PreviewBarProps {
  onEdit: () => void;
  onPublish: () => void;
}

/** The saved draft as visitors would see it, with the last choice at the bottom. */
export function PreviewBar({ onEdit, onPublish }: PreviewBarProps) {
  return (
    <div role="region" aria-label="Preview" className={styles.bar}>
      <p role="status">
        <strong>Saved. This is your preview.</strong> Only you can see it, in this browser.
      </p>
      <div>
        <button type="button" onClick={onEdit}>Keep editing</button>
        <button type="button" className={styles.go} onClick={onPublish}>Publish</button>
      </div>
    </div>
  );
}
