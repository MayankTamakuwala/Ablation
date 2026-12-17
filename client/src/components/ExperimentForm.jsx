import { useId, useState } from "react";
import PropTypes from "prop-types";
import CharacterCount from "./CharacterCount.jsx";
import ModelPicker from "./ModelPicker.jsx";
import { request } from "../lib/api.js";
import styles from "./ExperimentForm.module.css";

const STATUSES = ["planned", "running", "concluded", "abandoned"];

const BLANK = {
  title: "",
  question: "",
  dataset: "",
  baseModel: "",
  status: "planned",
  notes: "",
};

export default function ExperimentForm({ experiment = null, onSaved, onCancel }) {
  const editing = Boolean(experiment);

  const [fields, setFields] = useState(() =>
    editing
      ? {
          title: experiment.title,
          question: experiment.question,
          dataset: experiment.dataset,
          baseModel: experiment.baseModel,
          status: experiment.status,
          notes: experiment.notes || "",
        }
      : BLANK
  );

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Warn rather than lock. A participant asked how an experiment that had
  // already run could still have its model changed, which is a fair question
  // about meaning, not about permission: a concluded record can still have
  // the wrong model typed into it, and disabling the field would leave no way
  // to correct that. So the form says what the edit means and lets it happen.
  const concluded = editing && fields.status === "concluded";

  const id = useId();

  function set(name, nextValue) {
    setFields((current) => ({ ...current, [name]: nextValue }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!fields.baseModel) {
      setError("Base model is required. Search the catalog and pick one.");
      return;
    }

    setSaving(true);

    try {
      const saved = await request(
        editing ? "/api/experiments/" + experiment._id : "/api/experiments",
        { method: editing ? "PUT" : "POST", body: fields }
      );

      onSaved(saved);
    } catch (problem) {
      // The server names the offending field, and the typed values stay put
      // so nothing has to be retyped.
      setError(problem.message);
      setSaving(false);
    }
  }

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h2 className={styles.heading}>
          {editing ? "Edit experiment" : "New experiment"}
        </h2>
        {editing && (
          <p className={styles.created}>
            created {new Date(experiment.createdAt).toLocaleDateString()}
          </p>
        )}
      </div>

      {/* Code Review (Ken): 
      We can provide field specific validation feedback for required inputs. 
      Since noValidate disables the browser's built-in form validation, users may submit incomplete fields 
      and receive only a general error message.
      */}
      <form onSubmit={handleSubmit} noValidate>
        {/* The hints are described by, not placeholder, text. Placeholder text
            disappears the moment typing starts, which is exactly when the
            guidance is wanted, and it is not reliably announced. The example
            in the placeholder is a sample answer; the rule is in the hint. */}
        <div className={styles.field}>
          <label className={styles.label} htmlFor={id + "-title"}>
            Title *
          </label>
          <p className={styles.hint} id={id + "-title-hint"}>
            A short name you will pick out of a list. The model and the dataset have their
            own fields, so they do not need repeating here.
          </p>
          <input
            className={styles.input}
            id={id + "-title"}
            aria-describedby={id + "-title-hint"}
            placeholder="Lower learning rate at batch size 64"
            value={fields.title}
            onChange={(event) => set("title", event.target.value)}
            maxLength={120}
            required
          />
          <CharacterCount value={fields.title} limit={120} />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={id + "-question"}>
            Research question *
          </label>
          <p className={styles.hint} id={id + "-question-hint"}>
            One sentence, phrased as something a number could answer. This is the field
            the whole record hangs off.
          </p>
          <textarea
            className={styles.textarea}
            id={id + "-question"}
            aria-describedby={id + "-question-hint"}
            placeholder="Does a lower learning rate recover the accuracy we lose at batch size 64?"
            value={fields.question}
            onChange={(event) => set("question", event.target.value)}
            maxLength={500}
            required
          />
          <CharacterCount value={fields.question} limit={500} showWithin={80} />
        </div>

        <div className={styles.pair}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={id + "-dataset"}>
              Dataset *
            </label>
            <input
              className={styles.input}
              id={id + "-dataset"}
              placeholder="cifar100"
              value={fields.dataset}
              onChange={(event) => set("dataset", event.target.value)}
              maxLength={120}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor={id + "-status"}>
              Status
            </label>
            <select
              className={styles.input}
              id={id + "-status"}
              value={fields.status}
              onChange={(event) => set("status", event.target.value)}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {concluded && (
          <p className={styles.notice} role="note">
            This experiment is concluded. Changing the dataset or the base model edits the
            record of what already ran, rather than planning something new. If the run
            used a different model, log it as its own experiment.
          </p>
        )}

        <div className={styles.field}>
          <ModelPicker
            value={fields.baseModel}
            onChange={(next) => set("baseModel", next)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={id + "-notes"}>
            Notes (optional)
          </label>
          <textarea
            className={styles.textarea}
            id={id + "-notes"}
            value={fields.notes}
            onChange={(event) => set("notes", event.target.value)}
            maxLength={2000}
          />
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button className={styles.submit} type="submit" disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Create experiment"}
          </button>
          <button className={styles.cancel} type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

ExperimentForm.propTypes = {
  experiment: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    question: PropTypes.string.isRequired,
    dataset: PropTypes.string.isRequired,
    baseModel: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
    notes: PropTypes.string,
    createdAt: PropTypes.string,
  }),
  onSaved: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};
