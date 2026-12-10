import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import AppHeader from "./components/AppHeader.jsx";
import ExperimentList from "./components/ExperimentList.jsx";
import RunsPage from "./components/RunsPage.jsx";
import SignInForm from "./components/SignInForm.jsx";
import PropTypes from "prop-types";
import { request } from "./lib/api.js";
import styles from "./App.module.css";

const TITLES = {
  "/experiments": "Experiments",
  "/runs": "Runs",
  "/runs/chart": "Runs chart",
};

// One heading per route, so the h1 still names the section the way it did when
// the view was state rather than a URL.
function Section({ title, children }) {
  return (
    <>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </>
  );
}

Section.propTypes = {
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
};

// No propTypes: App takes no props. It is mounted by main.jsx as the root of
// the tree and reads everything it needs from the session and the router.
export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // The tab title follows the route, so a bookmark or a restored tab is
  // identifiable before it has loaded.
  useEffect(() => {
    const name = TITLES[location.pathname];
    document.title = name ? name + " | Ablation" : "Ablation";
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      try {
        const result = await request("/api/auth/me");

        if (!cancelled) {
          setUser(result.user);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    loadSession();

    // StrictMode double mounts effects in development, so a response from the
    // discarded first mount must not write state after the second took over.
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await request("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      navigate("/experiments", { replace: true });
    }
  }, [navigate]);

  // The session check runs before anything renders, otherwise a signed in
  // visitor sees the sign in screen flash before being replaced.
  // The landmark matters even for a message that is on screen for a moment.
  // A bare <p> here would put the only content on the page outside any
  // landmark, which is the same defect the sign in screen had before #9.
  if (checkingSession) {
    return (
      <main className={styles.loading}>
        <p role="status">Loading...</p>
      </main>
    );
  }

  // Signed out, every path shows the sign in screen and the URL is left alone.
  // Signing in therefore drops the visitor on the page they originally asked
  // for, with no redirect bookkeeping to get wrong.
  if (!user) {
    return <SignInForm onSignedIn={setUser} />;
  }

  return (
    <div
      className={
        styles.page + (location.pathname.startsWith("/runs") ? " " + styles.pageWide : "")
      }
    >
      <AppHeader user={user} onSignOut={handleSignOut} />

      <main className={styles.main}>
        <Routes>
          <Route
            path="/experiments"
            element={
              <Section title="Experiments">
                <ExperimentList />
              </Section>
            }
          />
          {/* The trailing wildcard is what lets the runs section own more than
              one URL: /runs is the table and /runs/chart is the chart, and
              RunsPage stays mounted across the two so the filters survive the
              switch. */}
          <Route
            path="/runs/*"
            element={
              <Section title="Runs">
                <RunsPage />
              </Section>
            }
          />
          {/* Anything else, including "/", lands on the experiments list. */}
          <Route path="*" element={<Navigate to="/experiments" replace />} />
        </Routes>
      </main>
    </div>
  );
}
