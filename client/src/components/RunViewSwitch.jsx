import { NavLink } from "react-router-dom";
import styles from "./RunViewSwitch.module.css";

const VIEWS = [
  { to: "/runs", end: true, label: "Table" },
  { to: "/runs/chart", end: false, label: "Chart" },
];

/**
 * Table or chart, as two links rather than a button and a piece of state.
 *
 * Each view gets its own URL, so a chart of the runs can be bookmarked, sent
 * to somebody, and reached with the browser's back button. NavLink marks the
 * current one with aria-current="page" on its own, which is why the filled
 * pill is never the only thing saying which view you are in.
 */
// No propTypes: the switch takes no props. Which link is current comes from
// the URL, not from a parent.
export default function RunViewSwitch() {
  return (
    <nav className={styles.group} aria-label="Runs view">
      {VIEWS.map((view) => (
        <NavLink
          key={view.to}
          to={view.to}
          end={view.end}
          className={({ isActive }) => (isActive ? styles.on : styles.off)}
        >
          {view.label}
        </NavLink>
      ))}
    </nav>
  );
}
