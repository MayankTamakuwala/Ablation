import { useId, useMemo, useState } from "react";
import PropTypes from "prop-types";
import Skeleton from "./Skeleton.jsx";
import useElementWidth from "../hooks/useElementWidth.js";
import useRunMetrics from "../hooks/useRunMetrics.js";
import {
  formatCount,
  formatMetric,
  formatRate,
  formatRuns,
  nearestIndex,
  niceDomain,
} from "../lib/chart.js";
import styles from "./RunChart.module.css";

const PAD = { left: 58, right: 20, top: 22, bottom: 38 };
const PANEL_HEIGHT = 136;
const PANEL_GAP = 38;
// An edge point drawn exactly on the plot boundary loses half its marker and
// all of its label, so the data is inset from the axis by a marker's width.
const EDGE_INSET = 14;
const HEIGHT = PAD.top + PANEL_HEIGHT * 2 + PANEL_GAP + PAD.bottom;
// Widest rendered tick label, "2.5e-5" in the mono face, plus breathing room.
const LABEL_GAP = 48;

/**
 * Two panels, one measure each.
 *
 * Accuracy runs 0 to 1 and loss does not, so they cannot share a y axis. The
 * alternative, a second y axis on one plot, aligns two unrelated scales at an
 * arbitrary point and invents a relationship between them, so they are drawn
 * as two panels over one shared x axis instead.
 */
const PANELS = [
  {
    key: "accuracy",
    title: "Mean accuracy",
    mean: "accuracyMean",
    sd: "accuracySd",
    floor: 0,
    ceiling: 1,
    best: "max",
    bestLabel: "highest",
  },
  {
    key: "loss",
    title: "Mean loss",
    mean: "lossMean",
    sd: "lossSd",
    floor: 0,
    ceiling: null,
    best: "min",
    bestLabel: "lowest",
  },
];

function round(value) {
  return Math.round(value * 100) / 100;
}

function clamp(value, floor, ceiling) {
  let result = value;

  if (floor !== null && result < floor) {
    result = floor;
  }

  if (ceiling !== null && result > ceiling) {
    result = ceiling;
  }

  return result;
}

/**
 * Everything the SVG needs, worked out once per width and data change.
 *
 * Pulled out of the render because the geometry is the part worth reading on
 * its own: positions first, then two dozen elements that only place marks at
 * coordinates already decided here.
 */
function buildGeometry(points, width) {
  const inner = Math.max(width - PAD.left - PAD.right - EDGE_INSET * 2, 10);
  const logs = points.map((point) => Math.log10(point.learningRate));
  const low = Math.min(...logs);
  const span = Math.max(...logs) - low;

  // A single learning rate, or several that happen to be equal, has no span
  // to spread across, so it sits in the middle rather than dividing by zero.
  const xs = logs.map((value) =>
    span === 0
      ? round(PAD.left + EDGE_INSET + inner / 2)
      : round(PAD.left + EDGE_INSET + ((value - low) / span) * inner)
  );

  // Place a tick label only where there is room since the last one, rather
  // than labelling every point and letting them overlap at narrow widths.
  const labelled = [];
  let lastLabelX = -Infinity;

  xs.forEach((x, index) => {
    if (x - lastLabelX >= LABEL_GAP) {
      labelled.push(index);
      lastLabelX = x;
    }
  });

  const panels = PANELS.map((panel, order) => {
    const top = PAD.top + order * (PANEL_HEIGHT + PANEL_GAP);
    const bottom = top + PANEL_HEIGHT;
    const means = points.map((point) => point[panel.mean]);
    const spreads = points.map((point) => point[panel.sd] || 0);
    const highs = means.map((mean, i) =>
      clamp(mean + spreads[i], panel.floor, panel.ceiling)
    );
    const lows = means.map((mean, i) =>
      clamp(mean - spreads[i], panel.floor, panel.ceiling)
    );

    const domain = niceDomain(Math.min(...lows), Math.max(...highs), 4);
    const scale = (value) =>
      round(bottom - ((value - domain.min) / (domain.max - domain.min)) * PANEL_HEIGHT);

    const upper = xs.map((x, i) => x + " " + scale(highs[i]));
    const lower = xs.map((x, i) => x + " " + scale(lows[i])).reverse();

    const bestIndex = means.reduce(
      (best, value, i) =>
        (panel.best === "max" ? value > means[best] : value < means[best]) ? i : best,
      0
    );

    return {
      ...panel,
      top,
      bottom,
      means,
      spreads,
      bestIndex,
      ticks: domain.ticks,
      tickDecimals: domain.decimals,
      scale,
      band:
        points.length < 2
          ? ""
          : "M " + upper.join(" L ") + " L " + lower.join(" L ") + " Z",
      line: "M " + xs.map((x, i) => x + " " + scale(means[i])).join(" L "),
    };
  });

  return { xs, labelled, panels, plotRight: round(width - PAD.right) };
}

export default function RunChart({ reproduced, search }) {
  const { data, loading, error } = useRunMetrics({ reproduced, search });
  const [container, width] = useElementWidth();
  const [selected, setSelected] = useState(0);
  const scrubId = useId();

  const { points, rates, total } = data;
  // Clamped on read rather than reset in an effect: a narrower filter can cut
  // the list down between renders, and an effect would paint the stale index
  // once before correcting it.
  const index = points.length === 0 ? 0 : Math.min(selected, points.length - 1);

  const geometry = useMemo(
    () => (points.length > 0 && width > 0 ? buildGeometry(points, width) : null),
    [points, width]
  );

  function handlePointer(event) {
    if (!geometry) {
      return;
    }

    const svg = event.currentTarget.ownerSVGElement;
    const box = svg.getBoundingClientRect();
    setSelected(nearestIndex(geometry.xs, event.clientX - box.left));
  }

  if (error) {
    return (
      <p className={styles.error} role="alert">
        {error}
      </p>
    );
  }

  if (loading && points.length === 0) {
    return <Skeleton rows={1} height={320} label="Loading the chart" />;
  }

  if (points.length === 0) {
    return (
      <div className={styles.empty}>
        <h2 className={styles.emptyHeading}>Nothing to plot</h2>
        <p className={styles.emptyBody}>
          The chart summarises the runs that match the current view. Clear the search box
          or the filter, or log a run, and it will have something to draw.
        </p>
      </div>
    );
  }

  const point = points[index];
  const accuracyBest = points[geometry ? geometry.panels[0].bestIndex : 0];
  const lossBest = points[geometry ? geometry.panels[1].bestIndex : 0];

  // What the slider says when it moves. The readout below repeats it on
  // screen, and deliberately is not a live region as well: a slider already
  // announces its own value, and announcing both reads every step twice.
  const valueText =
    "Learning rate " +
    formatRate(point.learningRate) +
    ", " +
    formatRuns(point.runs) +
    ", mean accuracy " +
    formatMetric(point.accuracyMean) +
    ", mean loss " +
    formatMetric(point.lossMean);

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.caption}>
        <h2 className={styles.heading}>Accuracy and loss by learning rate</h2>
        <p className={styles.summary}>
          {formatRuns(total)} across {formatCount(rates)} learning{" "}
          {rates === 1 ? "rate" : "rates"}. Mean accuracy is highest at{" "}
          <strong>{formatRate(accuracyBest.learningRate)}</strong> (
          {formatMetric(accuracyBest.accuracyMean)}) and mean loss is lowest at{" "}
          <strong>{formatRate(lossBest.learningRate)}</strong> (
          {formatMetric(lossBest.lossMean)}). The band around each line is one standard
          deviation either side of the mean, so a wide band is a learning rate whose runs
          disagreed with each other.
        </p>
        {rates > points.length && (
          <p className={styles.summary}>
            Showing the {points.length} most used learning rates of {formatCount(rates)}.
            The rest are in the table view.
          </p>
        )}
      </figcaption>

      {/* The previous render is held at reduced opacity while a new filter
          loads, rather than being replaced by a skeleton. A chart that blanks
          out on every keystroke is harder to read than one that dims. */}
      <div
        className={loading ? styles.plot + " " + styles.plotBusy : styles.plot}
        ref={container}
        aria-busy={loading}
      >
        {geometry && (
          /* Hidden from assistive technology on purpose. Everything it draws
             is also in the caption above, the readout below and the table at
             the end, so exposing the drawing as well would only repeat them
             in a form nobody can read. The slider is the keyboard equivalent
             of dragging across it. */
          <svg
            className={styles.svg}
            width={width}
            height={HEIGHT}
            viewBox={"0 0 " + width + " " + HEIGHT}
            aria-hidden="true"
            focusable="false"
          >
            {geometry.panels.map((panel) => (
              <g key={panel.key}>
                <text className={styles.panelTitle} x={PAD.left} y={panel.top - 9}>
                  {panel.title}
                </text>

                {panel.ticks.map((tick) => (
                  <g key={tick}>
                    <line
                      className={styles.grid}
                      x1={PAD.left}
                      x2={geometry.plotRight}
                      y1={panel.scale(tick)}
                      y2={panel.scale(tick)}
                    />
                    <text
                      className={styles.axisText}
                      x={PAD.left - 10}
                      y={panel.scale(tick)}
                      textAnchor="end"
                      dominantBaseline="middle"
                    >
                      {tick.toFixed(panel.tickDecimals)}
                    </text>
                  </g>
                ))}

                {panel.band && <path className={styles.band} d={panel.band} />}
                <path className={styles.line} d={panel.line} />

                <line
                  className={styles.crosshair}
                  x1={geometry.xs[index]}
                  x2={geometry.xs[index]}
                  y1={panel.top - 2}
                  y2={panel.bottom + 2}
                />

                {geometry.xs.map((x, i) => (
                  <circle
                    key={points[i].learningRate}
                    className={i === index ? styles.dotSelected : styles.dot}
                    cx={x}
                    cy={panel.scale(panel.means[i])}
                    r={i === index ? 6 : 4}
                  />
                ))}

                {/* One label per panel, on the point the panel is about.
                    A number beside every dot would be seven numbers nobody
                    reads; the rest are in the readout and the table. */}
                <text
                  className={styles.valueLabel}
                  x={geometry.xs[panel.bestIndex]}
                  y={panel.scale(panel.means[panel.bestIndex]) - 14}
                  textAnchor={
                    geometry.xs[panel.bestIndex] > geometry.plotRight - 46
                      ? "end"
                      : geometry.xs[panel.bestIndex] < PAD.left + 46
                        ? "start"
                        : "middle"
                  }
                >
                  {formatMetric(panel.means[panel.bestIndex])}
                </text>
              </g>
            ))}

            <line
              className={styles.axisLine}
              x1={PAD.left}
              x2={geometry.plotRight}
              y1={geometry.panels[1].bottom}
              y2={geometry.panels[1].bottom}
            />

            {geometry.labelled.map((i) => (
              <text
                key={points[i].learningRate}
                className={i === index ? styles.axisTextOn : styles.axisText}
                x={geometry.xs[i]}
                y={geometry.panels[1].bottom + 18}
                textAnchor="middle"
              >
                {formatRate(points[i].learningRate)}
              </text>
            ))}

            <text
              className={styles.axisTitle}
              x={PAD.left + (geometry.plotRight - PAD.left) / 2}
              y={HEIGHT - 4}
              textAnchor="middle"
            >
              Learning rate
            </text>

            {/* The reader aims at a region, not at a 2px line: this covers
                both panels and selects whichever point is nearest. */}
            <rect
              className={styles.hitArea}
              x={PAD.left}
              y={PAD.top}
              width={Math.max(geometry.plotRight - PAD.left, 0)}
              height={HEIGHT - PAD.top - PAD.bottom}
              onPointerMove={handlePointer}
              onPointerDown={handlePointer}
            />
          </svg>
        )}
      </div>

      <div className={styles.scrubber}>
        <label className={styles.scrubLabel} htmlFor={scrubId}>
          Scrub learning rates
        </label>
        <input
          className={styles.scrub}
          id={scrubId}
          type="range"
          min="0"
          max={points.length - 1}
          step="1"
          value={index}
          aria-valuetext={valueText}
          onChange={(event) => setSelected(Number(event.target.value))}
        />
      </div>

      <p className={styles.readout}>
        <span className={styles.readoutRate}>{formatRate(point.learningRate)}</span>
        <span className={styles.readoutItem}>
          {formatRuns(point.runs)}, {formatCount(point.reproducedRuns)} reproduced
        </span>
        <span className={styles.readoutItem}>
          accuracy {formatMetric(point.accuracyMean)} ± {formatMetric(point.accuracySd)}
        </span>
        <span className={styles.readoutItem}>
          loss {formatMetric(point.lossMean)} ± {formatMetric(point.lossSd)}
        </span>
      </p>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption className={styles.tableCaption}>
            Every point the chart plots, as numbers
          </caption>
          <thead>
            <tr>
              <th scope="col">Learning rate</th>
              <th scope="col">Runs</th>
              <th scope="col">Reproduced</th>
              <th scope="col">Mean accuracy</th>
              <th scope="col">Accuracy SD</th>
              <th scope="col">Mean loss</th>
              <th scope="col">Loss SD</th>
            </tr>
          </thead>
          <tbody>
            {points.map((row, i) => (
              <tr
                key={row.learningRate}
                className={i === index ? styles.rowOn : undefined}
              >
                <th scope="row" aria-current={i === index ? "true" : undefined}>
                  {formatRate(row.learningRate)}
                </th>
                <td>{formatCount(row.runs)}</td>
                <td>{formatCount(row.reproducedRuns)}</td>
                <td>{formatMetric(row.accuracyMean)}</td>
                <td>{formatMetric(row.accuracySd)}</td>
                <td>{formatMetric(row.lossMean)}</td>
                <td>{formatMetric(row.lossSd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

RunChart.propTypes = {
  reproduced: PropTypes.oneOf(["", true, false]).isRequired,
  search: PropTypes.string.isRequired,
};
