import { useEffect, useId, useRef, useState } from "react";
import PropTypes from "prop-types";
import { buildQuery, request } from "../lib/api.js";
import styles from "./ExperimentPicker.module.css";

/**
 * Autocomplete over the signed in user's own experiments.
 *
 * A run belongs to an experiment by id, so this control's job is to make an id
 * the only thing that can come out of it. Typing never produces a value: a
 * value appears when an option is chosen and disappears the moment the text is
 * edited again, so "looks close enough" is not a state the form can be in.
 *
 * Built to the combobox pattern rather than as a text box with a list of
 * buttons underneath, because the list has to be reachable with the arrow keys
 * from the input to be an autocomplete at all.
 */
export default function ExperimentPicker({ value, label, onChange, inputRef }) {
  const [query, setQuery] = useState(label);
  const [applied, setApplied] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const inputId = useId();
  const listId = useId();
  const wrapperRef = useRef(null);

  // Code Review (Ken): 
  // Good job on implementation of debouncing with useEffect and setTimeout(). 
  // Waiting 250 milliseconds before searching helps reduce unnecessary API requests while the user types!

  // Typing fires one request per keystroke without this.
  useEffect(() => {
    const timer = setTimeout(() => setApplied(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open || applied.length === 0) {
      setResults([]);
      return undefined;
    }

    let cancelled = false;
    setSearching(true);

    async function search() {
      try {
        const payload = await request(
          "/api/experiments" + buildQuery({ search: applied, limit: 8 })
        );

        if (!cancelled) {
          setResults(payload.items);
          setActive(payload.items.length > 0 ? 0 : -1);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }

    search();

    return () => {
      cancelled = true;
    };
  }, [applied, open]);

  // Clicking away commits nothing: the list closes and whatever was already
  // chosen stays chosen.
  useEffect(() => {
    function onPointerDown(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function choose(experiment) {
    onChange(experiment._id, experiment.title);
    setQuery(experiment.title);
    setOpen(false);
    setActive(-1);
  }

  function handleInput(event) {
    setQuery(event.target.value);
    setOpen(true);

    // Editing the text invalidates the chosen experiment. Keeping the id while
    // the text drifts is how a run ends up labelled one thing and attached to
    // another.
    if (value) {
      onChange("", "");
    }
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();

      if (!open) {
        setOpen(true);
        return;
      }

      if (results.length === 0) {
        return;
      }

      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + results.length) % results.length);
      return;
    }

    if (event.key === "Enter" && open && active >= 0 && results[active]) {
      // Only swallowed when it is choosing something, so Enter still submits
      // the form the rest of the time.
      event.preventDefault();
      choose(results[active]);
      return;
    }

    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  const listVisible = open && applied.length > 0;

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={inputId}>
          Experiment <span aria-hidden="true">*</span>
        </label>
        <input
          ref={inputRef}
          className={styles.input}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={listVisible}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            listVisible && active >= 0 ? listId + "-option-" + active : undefined
          }
          placeholder="Type to search your experiments"
          value={query}
          onChange={handleInput}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
        />
      </div>

      {/* Always in the DOM so it is a live region before the value changes,
          which is what makes the change get announced rather than silently
          replaced. Covers clearing as well as choosing. */}
      <p className="visuallyHidden" aria-live="polite">
        {value ? "Experiment selected: " + label : "No experiment selected"}
      </p>

      {value ? (
        <p className={styles.chosen}>
          <span className={styles.chosenLabel}>Logging against</span>
          <span className={styles.chosenValue}>{label}</span>
        </p>
      ) : (
        <p className={styles.pending}>
          Pick one of your experiments. A run has to belong to one.
        </p>
      )}

      <ul
        className={listVisible ? styles.results : "visuallyHidden"}
        id={listId}
        role="listbox"
        aria-label="Matching experiments"
      >
        {listVisible && searching && results.length === 0 && (
          <li className={styles.hint}>Searching...</li>
        )}

        {listVisible && !searching && results.length === 0 && (
          <li className={styles.hint}>
            No experiment matches that. Create it on the Experiments page first.
          </li>
        )}

        {listVisible &&
          results.map((experiment, index) => (
            <li
              key={experiment._id}
              id={listId + "-option-" + index}
              role="option"
              aria-selected={index === active}
              className={index === active ? styles.optionActive : styles.option}
              // Chosen on pointerdown so the input does not blur first.
              onPointerDown={(event) => {
                event.preventDefault();
                choose(experiment);
              }}
              onMouseMove={() => setActive(index)}
            >
              <span className={styles.optionTitle}>{experiment.title}</span>
              <span className={styles.optionMeta}>{experiment.baseModel}</span>
              <span className={styles.optionMeta}>{experiment.dataset}</span>
              <span className={styles.optionStatus}>{experiment.status}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}

ExperimentPicker.propTypes = {
  value: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  inputRef: PropTypes.shape({ current: PropTypes.any }),
};
