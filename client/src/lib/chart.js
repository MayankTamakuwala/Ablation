/**
 * Scale and formatting helpers for the run chart.
 *
 * Kept out of the component because they are arithmetic with no React in
 * them, and because an axis that picks ugly tick values is the kind of defect
 * that is much easier to see in one small function than inside a render.
 */

/**
 * Learning rates span several orders of magnitude, so they are written the way
 * they are written in a training script rather than as 0.00003.
 */
export function formatRate(value) {
  if (!Number.isFinite(value)) {
    return "";
  }

  // toExponential gives "3e-5" for 0.00003 and "2.5e-5" for 0.000025, which is
  // already the notation used in the run form and the table.
  // The trailing replace covers a rate of exactly 1, which would otherwise
  // print as "1e+0". Negative exponents are never zero padded in JavaScript,
  // so "3e-5" needs no cleaning up.
  return Number(value.toExponential(4)).toExponential().replace("e+0", "");
}

export function formatMetric(value, digits = 3) {
  return Number.isFinite(value) ? value.toFixed(digits) : "";
}

export function formatCount(value) {
  return Number.isFinite(value) ? value.toLocaleString() : "0";
}

/**
 * "1 run", "94 runs". Written out rather than left as "1 runs", which is what
 * a filter narrow enough to leave one record produced.
 */
export function formatRuns(count) {
  return formatCount(count) + (count === 1 ? " run" : " runs");
}

/**
 * Round a tick to the precision its own step implies.
 *
 * Without this, adding a step of 0.05 repeatedly produces 0.15000000000000002
 * and prints it on the axis.
 */
function roundToStep(value, step) {
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)) + 1);
  return Number(value.toFixed(decimals));
}

/**
 * A domain that starts and ends on round numbers, with ticks in between.
 *
 * The usual 1 / 2 / 5 progression: whichever of those multiples of a power of
 * ten first gives roughly the requested number of ticks wins, so the axis
 * reads 0.2, 0.4, 0.6 rather than 0.17, 0.34, 0.51.
 */
export function niceDomain(lo, hi, count = 4) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    return { min: 0, max: 1, ticks: [0, 1] };
  }

  let low = Math.min(lo, hi);
  let high = Math.max(lo, hi);

  // A flat series has no range to divide, so give it one rather than dividing
  // by zero and placing every tick in the same spot.
  if (high - low < 1e-12) {
    const pad = Math.abs(high) > 1e-12 ? Math.abs(high) * 0.1 : 1;
    low -= pad;
    high += pad;
  }

  const rough = (high - low) / count;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalised = rough / magnitude;
  const step =
    (normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10) * magnitude;

  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  // Every tick on one axis is printed to the same precision, or the axis
  // reads 0.2, 0.4, 0.6, 0.8, 1 and the last one looks like a different kind
  // of number from the rest.
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  const ticks = [];

  for (let value = min; value <= max + step / 2; value += step) {
    ticks.push(roundToStep(value, step));
  }

  return { min: roundToStep(min, step), max: roundToStep(max, step), ticks, decimals };
}

/**
 * Index of the point whose x position is nearest a pointer, used so the
 * reader aims at a region of the chart rather than at a 2px line.
 */
export function nearestIndex(positions, x) {
  let best = 0;
  let distance = Infinity;

  positions.forEach((position, index) => {
    const gap = Math.abs(position - x);

    if (gap < distance) {
      distance = gap;
      best = index;
    }
  });

  return best;
}
