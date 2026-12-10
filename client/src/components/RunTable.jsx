import PropTypes from "prop-types";
import RunRow from "./RunRow.jsx";
import SortIndicator from "./SortIndicator.jsx";
import runShape from "../lib/runShape.js";
import styles from "./RunTable.module.css";

// Every column here is on the server's sort allowlist.
const COLUMNS = [
  { key: "createdAt", label: "Logged" },
  { key: "learningRate", label: "Learning rate", numeric: true },
  { key: "batchSize", label: "Batch size", numeric: true },
  { key: "epochs", label: "Epochs", numeric: true },
  { key: "seed", label: "Seed", numeric: true },
  { key: "accuracy", label: "Accuracy", numeric: true },
  { key: "loss", label: "Loss", numeric: true },
  { key: "durationMinutes", label: "Minutes", numeric: true },
];

function ariaSort(active, order) {
  if (!active) {
    return "none";
  }
  return order === "asc" ? "ascending" : "descending";
}

// "none" marks a column that can be sorted but currently is not.
function sortDirection(active, order) {
  if (!active) {
    return "none";
  }
  return order === "asc" ? "asc" : "desc";
}

export default function RunTable({
  runs,
  sort,
  order,
  onSort,
  onEdit,
  onDelete,
  busy = false,
}) {
  return (
    // A table can be wider than a phone. It scrolls inside its own region, so
    // the page never scrolls sideways, and the region is focusable so a
    // keyboard user can scroll it too.
    <div className={styles.scroll} role="region" aria-label="Logged runs" tabIndex={0}>
      {/* The rows stay put while the next page loads, so the table keeps its
          height and only its contents change. aria-busy says so out loud. */}
      <table className={styles.table} aria-busy={busy}>
        <caption className="visuallyHidden">Logged training runs</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.head}>
              Run
            </th>
            {/* Second, not last. The table is wider than the region it scrolls
                in at every viewport width, so at the far right this column was
                clipped by 171px and never visible without scrolling sideways.
                The study's complaint was being unable to tell reproduced from
                not reproduced while scanning, which a column nobody scrolls to
                cannot answer however it is styled. */}
            <th scope="col" className={styles.head}>
              Reproduced
            </th>
            {COLUMNS.map((column) => {
              const active = column.key === sort;

              return (
                <th
                  key={column.key}
                  scope="col"
                  className={column.numeric ? styles.headNumeric : styles.head}
                  aria-sort={ariaSort(active, order)}
                >
                  <button
                    type="button"
                    className={
                      active
                        ? `${styles.sortButton} ${styles.sortButtonActive}`
                        : styles.sortButton
                    }
                    onClick={() => onSort(column.key)}
                  >
                    {column.label}
                    <SortIndicator direction={sortDirection(active, order)} />
                  </button>
                </th>
              );
            })}
            <th scope="col" className={styles.head}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <RunRow key={run._id} run={run} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

RunTable.propTypes = {
  busy: PropTypes.bool,
  runs: PropTypes.arrayOf(runShape).isRequired,
  sort: PropTypes.string.isRequired,
  order: PropTypes.oneOf(["asc", "desc"]).isRequired,
  onSort: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};
