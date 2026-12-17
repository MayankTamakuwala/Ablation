import PropTypes from "prop-types";
import styles from "./Pagination.module.css";

/**
 * `position` is not decoration. The bar is rendered twice on every list, once
 * above and once below, because the study found people scrolling to the
 * bottom to page and back to the top to read, on every page change. Two
 * navigation landmarks with the same name is itself an accessibility fault,
 * so each one says which it is.
 */
export default function Pagination({
  skip,
  limit,
  total,
  onChange,
  position = "bottom",
}) {
  const first = total === 0 ? 0 : skip + 1;
  const last = Math.min(skip + limit, total);

  return (
    <nav
      className={position === "top" ? styles.barTop : styles.bar}
      aria-label={"Pagination, " + position + " of list"}
    >
      <p className={styles.range}>
        Showing {first} to {last} of {total}
      </p>

      {/* Code Review (Ken): 
      I saw you have a good handling pagination boundaries by disabling Previous on the first page and Next on the last page. 
      I also like the use of Math.max() to prevent negative skip values!
      */}
      <button
        type="button"
        className={styles.button}
        onClick={() => onChange(Math.max(0, skip - limit))}
        disabled={skip === 0}
      >
        Previous
      </button>

      <button
        type="button"
        className={styles.button}
        onClick={() => onChange(skip + limit)}
        disabled={last >= total}
      >
        Next
      </button>
    </nav>
  );
}

Pagination.propTypes = {
  skip: PropTypes.number.isRequired,
  limit: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  position: PropTypes.oneOf(["top", "bottom"]),
};
