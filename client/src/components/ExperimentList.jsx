import { useEffect, useId, useState } from "react";
import ConfirmDialog from "./ConfirmDialog.jsx";
import ExperimentForm from "./ExperimentForm.jsx";
import StatusFilter from "./StatusFilter.jsx";
import ExperimentRow from "./ExperimentRow.jsx";
import Pagination from "./Pagination.jsx";
import Skeleton from "./Skeleton.jsx";
import { buildQuery, request } from "../lib/api.js";
import styles from "./ExperimentList.module.css";

const EMPTY_COUNTS = { all: 0, planned: 0, running: 0, concluded: 0, abandoned: 0 };

/**
 * Move one experiment between statuses in an already loaded page.
 *
 * The filter chips carry counts, so changing a row's status without moving the
 * counts with it would leave the chips disagreeing with the list in front of
 * them. `all` is deliberately untouched: the row moved, it did not leave.
 */
function applyStatus(page, id, from, to) {
  return {
    ...page,
    items: page.items.map((item) => (item._id === id ? { ...item, status: to } : item)),
    counts: {
      ...page.counts,
      [from]: Math.max(0, (page.counts[from] || 0) - 1),
      [to]: (page.counts[to] || 0) + 1,
    },
  };
}

// No propTypes: ExperimentList takes no props. It is a route element, so its
// inputs are the session cookie and its own state, not anything a parent passes.
export default function ExperimentList() {
  const [status, setStatus] = useState("");
  const [dataset, setDataset] = useState("");
  const [datasets, setDatasets] = useState([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [skip, setSkip] = useState(0);

  const [page, setPage] = useState({
    items: [],
    total: 0,
    counts: EMPTY_COUNTS,
    limit: 20,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // null is closed, "new" is the create form, an object is an edit.
  const [editing, setEditing] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  // "" when idle, otherwise which dialog button is waiting on the server.
  const [pending, setPending] = useState("");

  const [statusError, setStatusError] = useState("");
  // How many runs the pending delete would take with it. null until counted.
  const [deletingRuns, setDeletingRuns] = useState(null);

  const searchId = useId();
  const datasetId = useId();

  // The dataset vocabulary belongs to the account, so it is fetched once
  // rather than hardcoded. A failure here costs the filter and nothing else,
  // so it does not raise the page level error.
  useEffect(() => {
    let cancelled = false;

    request("/api/experiments/datasets")
      .then((result) => {
        if (!cancelled) setDatasets(result.items);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  // Typing fires one request per keystroke without this. The applied value is
  // what the query actually uses, so the input stays responsive either way.
  useEffect(() => {
    const timer = setTimeout(() => setAppliedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Narrowing the result set while on page 3 would otherwise leave the viewer
  // past the end of a shorter list, looking at nothing.
  useEffect(() => {
    setSkip(0);
  }, [status, dataset, appliedSearch]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const query = buildQuery({ status, dataset, search: appliedSearch, skip });
        const result = await request("/api/experiments" + query);

        if (!cancelled) {
          setPage(result);
        }
      } catch (problem) {
        if (!cancelled) {
          setError(problem.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [status, dataset, appliedSearch, skip, reloadToken]);

  // Deleting an experiment now takes its runs with it, so the dialog has to be
  // able to say how many before the decision is made, not after.
  useEffect(() => {
    if (!deleting) {
      setDeletingRuns(null);
      return undefined;
    }

    let cancelled = false;

    request("/api/runs" + buildQuery({ experimentId: deleting._id, limit: 1 }))
      .then((payload) => {
        if (!cancelled) {
          setDeletingRuns(payload.total);
        }
      })
      .catch(() => {
        // The count is extra context, not a precondition. Failing to get it
        // leaves the dialog saying less rather than blocking the delete.
        if (!cancelled) {
          setDeletingRuns(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [deleting]);

  const filtering = status !== "" || dataset !== "" || appliedSearch !== "";

  async function handleStatusChange(experiment, next) {
    const previous = experiment.status;

    if (next === previous) {
      return;
    }

    // Shown first, reconciled after. A status change is a single field on a
    // record already on screen, so waiting on the round trip would be the
    // slowest part of an interaction the study found people repeat often.
    setPage((current) => applyStatus(current, experiment._id, previous, next));
    setStatusError("");

    try {
      await request("/api/experiments/" + experiment._id, {
        method: "PUT",
        body: { status: next },
      });

      // A row that no longer matches the active filter has to leave the list,
      // and the totals move with it. That is the one case worth a refetch.
      if (status !== "" && next !== status) {
        setReloadToken((token) => token + 1);
      }
    } catch (problem) {
      setPage((current) => applyStatus(current, experiment._id, next, previous));
      setStatusError(problem.message);
    }
  }

  async function handleAbandon() {
    const experiment = deleting;

    setPending("alternative");
    setDeleteError("");

    try {
      await request("/api/experiments/" + experiment._id, {
        method: "PUT",
        body: { status: "abandoned" },
      });

      setDeleting(null);
      setReloadToken((token) => token + 1);
    } catch (problem) {
      setDeleteError(problem.message);
    } finally {
      setPending("");
    }
  }

  async function handleDelete() {
    setPending("confirm");
    setDeleteError("");

    try {
      await request("/api/experiments/" + deleting._id, { method: "DELETE" });

      // Removing the only row on a later page would otherwise leave the
      // viewer looking at an empty page that still has results before it.
      const lastOnPage = page.items.length === 1 && skip > 0;

      setDeleting(null);

      if (lastOnPage) {
        setSkip(Math.max(0, skip - page.limit));
      } else {
        setReloadToken((token) => token + 1);
      }
    } catch (problem) {
      setDeleteError(problem.message);
    } finally {
      setPending("");
    }
  }

  function cancelDelete() {
    setDeleting(null);
    setDeleteError("");
  }

  function handleSaved() {
    setEditing(null);
    // A new experiment sorts to the top, so the first page is what to show.
    setSkip(0);
    setReloadToken((token) => token + 1);
  }

  if (editing) {
    return (
      <ExperimentForm
        experiment={editing === "new" ? null : editing}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <>
      <div className={styles.controls}>
        {/* Reading order is the hierarchy: the one thing you came here to do,
            then the way to find something that already exists, then the way to
            narrow it, then the records. Create used to sit last on this row,
            which put the primary action at the far right of the screen behind
            every filter chip.

            Search and create stay side by side. In the usability study all
            three participants reached for the search box when they meant to
            create a record, so separating them would reintroduce the problem
            that pairing them solved. */}
        <div className={styles.actionRow}>
          <button
            type="button"
            className={styles.newButton}
            onClick={() => setEditing("new")}
          >
            + New experiment
          </button>

          <label className="visuallyHidden" htmlFor={searchId}>
            Search experiments
          </label>
          <input
            className={styles.search}
            id={searchId}
            type="search"
            placeholder="Search title, question, dataset"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className={styles.filterRow}>
          <StatusFilter value={status} counts={page.counts} onChange={setStatus} />

          {/* Status was the only axis an experiment could be grouped on, which
              the study found too coarse: the question people asked was what
              kind of thing an experiment was, not what state it was in. The
              dataset is the axis the records already carry. */}
          <div className={styles.datasetFilter}>
            <label className={styles.datasetLabel} htmlFor={datasetId}>
              Dataset
            </label>
            <select
              className={styles.dataset}
              id={datasetId}
              value={dataset}
              onChange={(event) => setDataset(event.target.value)}
            >
              <option value="">All datasets</option>
              {datasets.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {statusError && (
        <p className={styles.error} role="alert">
          {statusError}
        </p>
      )}

      {loading && page.items.length === 0 && (
        <Skeleton rows={5} height={132} label="Loading experiments" />
      )}

      {!loading && !error && page.items.length === 0 && (
        <div className={styles.empty}>
          <h2 className={styles.emptyHeading}>
            {filtering ? "No experiments match this view" : "No experiments yet"}
          </h2>
          <p className={styles.emptyBody}>
            {filtering
              ? "If you came here to record something new, start it below."
              : "An experiment is a question you are trying to answer, plus the dataset and base model you are answering it with. Runs get logged against it once it exists."}
          </p>

          {/* A study participant pointed out that you do not always remember
              what you are looking for. Matching is plain substring, so a
              misspelling returns nothing with no explanation. Naming the
              fields and the rule is what makes an empty result readable. */}
          {filtering && (
            <p className={styles.emptyWhy}>
              {appliedSearch
                ? '"' +
                  appliedSearch +
                  '" was matched against the title, the research question and the dataset, as a plain substring. Part of a word works, a misspelling does not.'
                : "Nothing in this account matches the filters above."}
              {status ? " Status is narrowed to " + status + "." : ""}
              {dataset ? " Dataset is narrowed to " + dataset + "." : ""}
            </p>
          )}

          {/* A search that returns nothing is the exact moment the usability
              study caught: every participant typed into search when they meant
              to create a record. Offering creation here turns a dead end into
              the action they were already looking for. */}
          <button
            type="button"
            className={styles.emptyAction}
            onClick={() => setEditing("new")}
          >
            + New experiment
          </button>
        </div>
      )}

      {page.items.length > 0 && (
        <>
          <Pagination
            skip={skip}
            limit={page.limit}
            total={page.total}
            onChange={setSkip}
            position="top"
          />

          {/* The list stays on screen while the next page loads, so the only
              thing that changes is its contents. aria-busy is what tells a
              screen reader the rows under it are about to be replaced. */}
          <ul className={styles.list} aria-busy={loading}>
            {page.items.map((experiment) => (
              <li key={experiment._id}>
                <ExperimentRow
                  experiment={experiment}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                  onStatusChange={handleStatusChange}
                />
              </li>
            ))}
          </ul>

          <Pagination
            skip={skip}
            limit={page.limit}
            total={page.total}
            onChange={setSkip}
          />
        </>
      )}

      {deleting && (
        <ConfirmDialog
          heading="Delete experiment"
          subject={deleting.title}
          confirmLabel="Delete"
          confirmBusyLabel="Deleting..."
          detail={
            deletingRuns
              ? deletingRuns === 1
                ? "Its 1 logged run will be deleted too."
                : "Its " + deletingRuns + " logged runs will be deleted too."
              : undefined
          }
          alternativeLabel="Abandon instead"
          alternativeBusyLabel="Abandoning..."
          alternativeHint="Abandoning keeps the experiment and its runs, and marks it as no longer being pursued."
          onAlternative={handleAbandon}
          error={deleteError}
          pending={pending}
          onConfirm={handleDelete}
          onCancel={cancelDelete}
        />
      )}
    </>
  );
}
