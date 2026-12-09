import PropTypes from "prop-types";
import styles from "./CharacterCount.module.css";

/**
 * A character count that only appears as the limit comes into reach.
 *
 * A counter that is on screen from the first keystroke reads as a target to
 * fill rather than a ceiling to stay under. The study found the opposite
 * problem: a participant pasted an entire task prompt into the research
 * question, so the count is worth showing, but only once it is relevant.
 *
 * The element is always rendered and only its text changes. A live region
 * that is mounted at the same moment as its content is not reliably
 * announced, so mounting it empty up front is what makes the announcement
 * work at all.
 */
export default function CharacterCount({ value, limit, showWithin = 40 }) {
  const left = limit - value.length;
  const near = left <= showWithin;

  return (
    <p className={left === 0 ? styles.full : styles.count} aria-live="polite">
      {!near
        ? ""
        : left === 0
          ? "Limit reached, " + limit + " characters"
          : left + " characters left"}
    </p>
  );
}

CharacterCount.propTypes = {
  value: PropTypes.string.isRequired,
  limit: PropTypes.number.isRequired,
  showWithin: PropTypes.number,
};
