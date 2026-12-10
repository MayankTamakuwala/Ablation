import { useId, useState } from "react";
import PropTypes from "prop-types";
import { request } from "../lib/api.js";
import styles from "./SignInForm.module.css";

// The demo account is shared, seeded and public: these are published in the
// README and on this screen on purpose, and they guard nothing.
const DEMO = { username: "demo", password: "ablation2026" };

export default function SignInForm({ onSignedIn }) {
  const [mode, setMode] = useState("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // useId keeps label/input pairs unique without hand written ids, which
  // matters because this form renders twice in StrictMode.
  const fieldId = useId();
  const registering = mode === "register";

  async function signIn(path, payload) {
    setError("");
    setSubmitting(true);

    try {
      const result = await request(path, { method: "POST", body: payload });
      onSignedIn(result.user);
    } catch (problem) {
      setError(problem.message);
      setSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    await signIn(
      registering ? "/api/auth/register" : "/api/auth/login",
      registering ? { username, password, displayName } : { username, password }
    );
  }

  // Posted straight through rather than typed into the fields first. Filling
  // the inputs and then submitting them would be a longer way round to the
  // same request, and it would leave a password sitting in component state.
  async function signInAsDemo() {
    await signIn("/api/auth/login", {
      username: DEMO.username,
      password: DEMO.password,
    });
  }

  function switchMode() {
    setMode(registering ? "signin" : "register");
    setError("");
  }

  return (
    // The sign in screen is the whole page when signed out, so it carries the
    // main landmark. Without it axe reports landmark-one-main, and every
    // element on the screen sits outside any landmark.
    <main className={styles.screen}>
      <div className={styles.masthead}>
        <h1 className={styles.wordmark}>Ablation</h1>
        <p className={styles.tagline}>a log for machine learning experiments</p>
      </div>

      <section className={styles.card}>
        <h2 className={styles.heading}>{registering ? "Create account" : "Sign in"}</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label className={styles.label} htmlFor={fieldId + "-username"}>
              Username
            </label>
            <input
              className={styles.input}
              id={fieldId + "-username"}
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>

          {registering && (
            <div className={styles.field}>
              <label className={styles.label} htmlFor={fieldId + "-display"}>
                Display name
              </label>
              <input
                className={styles.input}
                id={fieldId + "-display"}
                name="displayName"
                autoComplete="nickname"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor={fieldId + "-password"}>
              Password
            </label>
            <input
              className={styles.input}
              id={fieldId + "-password"}
              name="password"
              type="password"
              autoComplete={registering ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button className={styles.submit} type="submit" disabled={submitting}>
            {submitting ? "Working..." : registering ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className={styles.switch}>
          {registering ? "Already have an account? " : "No account yet? "}
          <button className={styles.switchButton} type="button" onClick={switchMode}>
            {registering ? "Sign in" : "Create one"}
          </button>
        </p>
      </section>

      {/* Both participants who reached this screen asked for a way in that
          did not involve copying a username and a password by hand. The
          credentials stay visible, because they are also how you sign in on
          a second device, but the common path is now one button. */}
      <div className={styles.demo}>
        <p className={styles.demoLabel}>Just looking?</p>
        <button
          className={styles.demoButton}
          type="button"
          disabled={submitting}
          onClick={signInAsDemo}
        >
          {submitting ? "Working..." : "Open the demo account"}
        </button>
        <p className={styles.demoValue}>
          or sign in above with {DEMO.username} / {DEMO.password}
        </p>
      </div>
    </main>
  );
}

SignInForm.propTypes = {
  onSignedIn: PropTypes.func.isRequired,
};
