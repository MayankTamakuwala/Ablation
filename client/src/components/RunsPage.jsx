import { useId, useState } from "react";
import { useLocation } from "react-router-dom";
import ConfirmDeleteDialog from "./ConfirmDeleteDialog.jsx";
import Pagination from "./Pagination.jsx";
import Skeleton from "./Skeleton.jsx";
import ReproducedFilter from "./ReproducedFilter.jsx";
import RunChart from "./RunChart.jsx";
import RunForm from "./RunForm.jsx";
import RunTable from "./RunTable.jsx";
import RunViewSwitch from "./RunViewSwitch.jsx";
import useRuns from "../hooks/useRuns.js";
import { request } from "../lib/api.js";
import styles from "./RunsPage.module.css";

// No propTypes: RunsPage takes no props. It is a route element, so its inputs
// are the session cookie and the useRuns hook, not anything a parent passes.
export default function RunsPage() {
  const runs = useRuns();
  const { page } = runs;
  const searchId = useId();
  // The view is a URL, not a piece of state, so a chart of the runs can be
  // bookmarked and shared. The filters live here either way, which is what
  // keeps the two views showing the same slice when you switch between them.
  const chartView = useLocation().pathname.startsWith("/runs/chart");

  // null when the form is closed, { run: null } to log a new run, and
  // { run } to edit one. The form can only be open for one of them at a time.
  const [editor, setEditor] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function handleSave(fields) {
    if (editor.run) {
      await request("/api/runs/" + editor.run._id, { method: "PUT", body: fields });
      runs.reload();
    } else {
      await request("/api/runs", { method: "POST", body: fields });
      runs.showNewest();
    }

    setEditor(null);
  }

  function closeDeleteDialog() {
    setPendingDelete(null);
    setDeleteError("");
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");

    try {
      await request("/api/runs/" + pendingDelete._id, { method: "DELETE" });

      if (editor && editor.run && editor.run._id === pendingDelete._id) {
        setEditor(null);
      }

      closeDeleteDialog();
      runs.reload();
    } catch (problem) {
      setDeleteError(problem.message);
    } finally {
      setDeleting(false);
    }
  }

  const formOpen = editor !== null;
  const empty = !runs.loading && !runs.error && page.items.length === 0;

  return (
    <>
      <div className={styles.controls}>
        {/* Same order as the experiments page: the primary action first and at
            the left, then search, then the filter, then the table. The two
            screens had the opposite order from each other on this row, which
            meant the button you were looking for moved when you switched
            sections. */}
        <div className={styles.actionRow}>
          {!formOpen && (
            <button
              type="button"
              className={styles.primary}
              onClick={() => setEditor({ run: null })}
            >
              + Log run
            </button>
          )}

          <label className="visuallyHidden" htmlFor={searchId}>
            Search runs by experiment or base model
          </label>
          <input
            className={styles.search}
            id={searchId}
            type="search"
            placeholder="Search experiment or base model"
            value={runs.search}
            onChange={(event) => runs.setSearch(event.target.value)}
          />
        </div>

        <div className={styles.filterRow}>
          <ReproducedFilter
            value={runs.reproduced}
            counts={page.counts}
            onChange={runs.setReproduced}
          />
          <RunViewSwitch />
        </div>
      </div>

      {formOpen && (
        <RunForm
          key={editor.run ? editor.run._id : "new"}
          run={editor.run}
          onSubmit={handleSave}
          onCancel={() => setEditor(null)}
        />
      )}

      {runs.error && (
        <p className={styles.error} role="alert">
          {runs.error}
        </p>
      )}

      {chartView ? (
        <RunChart reproduced={runs.reproduced} search={runs.appliedSearch} />
      ) : (
        <>
          {runs.loading && page.items.length === 0 && (
            <Skeleton rows={8} height={62} label="Loading runs" />
          )}

          {empty && (
            <div className={styles.empty}>
              <h2 className={styles.emptyHeading}>
                {runs.filtering ? "No runs match this view" : "No runs logged yet"}
              </h2>
              <p className={styles.emptyBody}>
                {runs.filtering
                  ? "Try a different filter, or clear the search box."
                  : "A run is one training job: its hyperparameters, its results and whether you could reproduce it. Log one right after it finishes, while the terminal is still open."}
              </p>

              {/* Same reasoning as the experiments list: an empty result should
                say what was searched and how, rather than leaving the viewer to
                guess whether they misspelled something or have no such run. */}
              {runs.filtering && runs.search.trim() !== "" && (
                <p className={styles.emptyWhy}>
                  &quot;{runs.search.trim()}&quot; was matched against the experiment
                  title and the base model, as a plain substring. Part of a word works, a
                  misspelling does not.
                </p>
              )}
              {runs.filtering ? (
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={runs.clearFilters}
                >
                  Clear filters
                </button>
              ) : (
                !formOpen && (
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={() => setEditor({ run: null })}
                  >
                    + Log run
                  </button>
                )
              )}
            </div>
          )}

          {page.items.length > 0 && (
            <>
              <Pagination
                skip={runs.skip}
                limit={page.limit}
                total={page.total}
                onChange={runs.setSkip}
                position="top"
              />

              <RunTable
                busy={runs.loading}
                runs={page.items}
                sort={runs.sort}
                order={runs.order}
                onSort={runs.toggleSort}
                onEdit={(run) => setEditor({ run })}
                onDelete={setPendingDelete}
              />

              <Pagination
                skip={runs.skip}
                limit={page.limit}
                total={page.total}
                onChange={runs.setSkip}
              />
            </>
          )}
        </>
      )}

      <ConfirmDeleteDialog
        run={pendingDelete}
        busy={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDeleteDialog}
      />
    </>
  );
}
