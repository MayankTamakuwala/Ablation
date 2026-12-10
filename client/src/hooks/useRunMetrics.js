import { useEffect, useState } from "react";
import { buildQuery, request } from "../lib/api.js";

const EMPTY = { points: [], rates: 0, total: 0 };

/**
 * The per learning rate summary behind the chart view.
 *
 * Separate from useRuns on purpose. The table holds one page of rows and the
 * chart summarises every run that matches, so they are two different reads of
 * the same filter rather than two views of one response. The filter values are
 * passed in rather than owned here, which is what keeps the two views showing
 * the same slice when the viewer switches between them.
 */
export default function useRunMetrics({ reproduced, search }) {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const result = await request(
          "/api/runs/metrics" + buildQuery({ reproduced, search })
        );

        if (!cancelled) {
          setData(result);
        }
      } catch (problem) {
        if (!cancelled) {
          setError(problem.message);
          setData(EMPTY);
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
  }, [reproduced, search]);

  return { data, loading, error };
}
