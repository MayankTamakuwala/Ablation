import PropTypes from "prop-types";
import { NavLink } from "react-router-dom";
import styles from "./AppHeader.module.css";

const SECTIONS = [
  { to: "/experiments", label: "Experiments" },
  { to: "/runs", label: "Runs" },
];

export default function AppHeader({ user, onSignOut }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <span className={styles.brand}>Ablation</span>

        {/* Real links, so the section can be opened in a new tab, copied, or
            reached with the browser's own back and forward. NavLink supplies
            the active state that the view prop used to carry. */}
        <nav className={styles.nav} aria-label="Sections">
          {SECTIONS.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              className={({ isActive }) =>
                styles.navButton + " " + (isActive ? styles.navItem : styles.navItemMuted)
              }
            >
              {section.label}
            </NavLink>
          ))}
        </nav>

        <span className={styles.spacer} />

        <span className={styles.user}>{user.displayName || user.username}</span>
        <button className={styles.signOut} type="button" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}

AppHeader.propTypes = {
  user: PropTypes.shape({
    username: PropTypes.string.isRequired,
    displayName: PropTypes.string,
  }).isRequired,
  onSignOut: PropTypes.func.isRequired,
};
