import PropTypes from "prop-types";
import styles from "./Skeleton.module.css";

/**
 * Placeholder blocks that stand in for rows while a request is in flight.
 *
 * The point is the height, not the shimmer. A one line "Loading..." message
 * collapses the page to nothing and then pushes it back open when the results
 * land, which is the shrink and re-expand a study participant objected to.
 * Blocks the size of the rows they replace keep the page the shape it is
 * about to be.
 *
 * The blocks are `aria-hidden`: they carry no information, and announcing
 * eight empty boxes would be worse than silence. The single `role="status"`
 * on the wrapper is what a screen reader hears.
 */
export default function Skeleton({ rows = 5, height = 120, label = "Loading" }) {
  return (
    <div className={styles.wrap} role="status" aria-label={label}>
      {Array.from({ length: rows }, (unused, index) => (
        <div
          key={index}
          className={styles.block}
          style={{ height: height + "px" }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

Skeleton.propTypes = {
  rows: PropTypes.number,
  height: PropTypes.number,
  label: PropTypes.string,
};
