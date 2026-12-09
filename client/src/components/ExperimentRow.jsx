import PropTypes from "prop-types";
import styles from "./ExperimentRow.module.css";

const STATUSES = ["planned", "running", "concluded", "abandoned"];

export default function ExperimentRow({ experiment, onEdit, onDelete, onStatusChange }) {
  const { title, question, dataset, baseModel, status } = experiment;

  return (
    <article className={styles.row}>
      <h2 className={styles.title}>{title}</h2>

      {/* Status was the field participants changed most and the most expensive
          one to reach: it meant opening the whole edit form to touch a single
          value. A native select is the control that already works from the
          keyboard and already announces itself, so nothing is rebuilt here. */}
      <select
        className={styles.status + " " + styles[status]}
        value={status}
        aria-label={"Status for " + title}
        onChange={(event) => onStatusChange(experiment, event.target.value)}
      >
        {STATUSES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <p className={styles.question}>{question}</p>
      <p className={styles.meta}>
        <span>{baseModel}</span>
        <span>{dataset}</span>
      </p>

      <div className={styles.actions}>
        <button type="button" className={styles.edit} onClick={() => onEdit(experiment)}>
          Edit
        </button>
        <button
          type="button"
          className={styles.delete}
          onClick={() => onDelete(experiment)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

ExperimentRow.propTypes = {
  experiment: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    question: PropTypes.string.isRequired,
    dataset: PropTypes.string.isRequired,
    baseModel: PropTypes.string.isRequired,
    status: PropTypes.oneOf(STATUSES).isRequired,
    notes: PropTypes.string,
    createdAt: PropTypes.string,
  }).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onStatusChange: PropTypes.func.isRequired,
};
