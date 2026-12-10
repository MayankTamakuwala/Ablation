import { useCallback, useRef, useState } from "react";

/**
 * The rendered width of an element, tracked as it changes.
 *
 * The chart draws at real pixel sizes rather than scaling one fixed viewBox,
 * because a scaled viewBox scales its text too: an axis label set at 13px
 * would be rendered at 6px on a phone and 18px on a wide monitor.
 *
 * A callback ref rather than useEffect, because the element this measures is
 * mounted after its first render, once the data it draws has arrived. An
 * effect with an empty dependency list would run against a ref that was still
 * null and never look again.
 */
export default function useElementWidth() {
  const [width, setWidth] = useState(0);
  const observer = useRef(null);

  const ref = useCallback((element) => {
    if (observer.current) {
      observer.current.disconnect();
      observer.current = null;
    }

    // React calls a callback ref with null on unmount, which is what makes
    // the disconnect above the whole cleanup this needs.
    if (!element) {
      return;
    }

    const next = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });

    next.observe(element);
    observer.current = next;
    setWidth(element.getBoundingClientRect().width);
  }, []);

  return [ref, width];
}
