import PropTypes from "prop-types";
import styles from "./SortIndicator.module.css";

/*
 * The affordance that marks a column header as sortable.
 *
 * Both triangles are drawn at rest, so a sortable column is identifiable
 * without hovering it. Once a sort is applied the triangle for the current
 * direction is emphasised and the other recedes. Nothing here depends on
 * hover or pointer, which is what makes it work on touch and for keyboard
 * users. The table header carries aria-sort, so this is decorative.
 */
export default function SortIndicator({ direction }) {
  const className = [
    styles.indicator,
    direction === "asc" ? styles.asc : "",
    direction === "desc" ? styles.desc : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={className}
      viewBox="0 0 8 12"
      width="8"
      height="12"
      aria-hidden="true"
      focusable="false"
    >
      <polygon className={styles.up} points="4,0.5 7.5,5 0.5,5" />
      <polygon className={styles.down} points="4,11.5 7.5,7 0.5,7" />
    </svg>
  );
}

SortIndicator.propTypes = {
  // "none" means the column is sortable but is not the current sort.
  direction: PropTypes.oneOf(["none", "asc", "desc"]).isRequired,
};
