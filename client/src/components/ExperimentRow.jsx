import PropTypes from "prop-types";
import styles from "./ExperimentRow.module.css";

const STATUSES = ["planned", "running", "concluded", "abandoned"];

export default function ExperimentRow({ experiment, onEdit, onDelete, onStatusChange }) {
  const { title, question, dataset, baseModel, status } = experiment;

  return (
    <article className={styles.row}>
      {/* Title and question are one block on purpose. They are the two things
          worth scanning down a column of 1,040 records, so they take the only
          flexible track and everything else is sized to its content. */}
      <div className={styles.identity}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.question}>{question}</p>
      </div>

      <p className={styles.meta}>
        <span className={styles.model}>{baseModel}</span>
        <span className={styles.dataset}>{dataset}</span>
      </p>

      {/* Status was the field participants changed most and the most expensive
          one to reach: it meant opening the whole edit form to touch a single
          value. A native select is the control that already works from the
          keyboard and already announces itself, so nothing is rebuilt here. */}

      {/* Code Review (Ken): 
          Nothing wrong here, just thought that we can provide clear feedback when an experiment's status is being saved, 
          especially if the API request takes time or fails. */}
          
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
