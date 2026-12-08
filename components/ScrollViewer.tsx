"use client";
/* eslint-disable @next/next/no-img-element */

import "@nulib/clover/styles.css";
import type { CanvasHandle, Rect } from "@nulib/clover";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./ScrollViewer.module.css";

// Clover's canvas draws with WebGL/Canvas2D, so load it only in the browser.
const Canvas = dynamic(() => import("@nulib/clover").then((m) => m.Canvas), {
  ssr: false,
  loading: () => <div className={styles.loading}>Loading viewer…</div>,
});

/** Seconds to pan one viewport width while autoscrolling. */
const SECONDS_PER_SCREEN = 28;

/**
 * The view a handscroll is read from: the painting filling the viewer's height, at its
 * right-hand end. Null for paintings that already fit (Clover's home view is right).
 */
function scrollStartBounds(canvas: CanvasHandle): Rect | null {
  const home = canvas.getHomeBounds();
  const view = canvas.getBounds();
  if (!home || !view.height) return null;
  const width = home.height * (view.width / view.height);
  if (width >= home.width) return null;
  return { x: home.x + home.width - width, y: home.y, width, height: home.height };
}

export default function ScrollViewer({ manifest, label }: { manifest: object; label: string }) {
  const [canvas, setCanvas] = useState<CanvasHandle | null>(null);
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const frame = useRef<number | null>(null);

  const onReady = useCallback((handle: CanvasHandle) => {
    setCanvas(handle);
    const start = scrollStartBounds(handle);
    if (start) handle.fitBounds(start, true);
  }, []);

  // Autoscroll: slide the current view sideways a little each frame (world units).
  useEffect(() => {
    if (!canvas || direction === 0) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const view = canvas.getBounds();
      const home = canvas.getHomeBounds();
      if (!home) return;
      const minX = home.x;
      const maxX = home.x + home.width - view.width;
      const x = Math.min(Math.max(view.x + (direction * view.width * dt) / SECONDS_PER_SCREEN, minX), maxX);
      canvas.fitBounds({ ...view, x }, true);
      // Stop only at the end we're travelling towards. (The view opens flush with the
      // right-hand end, so checking both ends stopped a leftward scroll on its first frame.)
      if ((direction < 0 && x <= minX) || (direction > 0 && x >= maxX)) {
        setDirection(0);
        return;
      }
      frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [canvas, direction]);

  const toggle = (d: -1 | 1) => setDirection((cur) => (cur === d ? 0 : d));

  // Any manual interaction with the image hands control back to the reader.
  const stopOnInteract = (e: React.SyntheticEvent) => {
    if (direction !== 0 && !(e.target as HTMLElement).closest(`.${styles.autoscroll}`)) setDirection(0);
  };

  return (
    <div className={styles.viewer} onPointerDownCapture={stopOnInteract} onWheelCapture={stopOnInteract}>
      <div className={styles.frame}>
        <Canvas
          iiifContent={manifest as Record<string, unknown>}
          label={label}
          onReady={onReady}
          // A shorter glide after a fast drag than Clover's default (0.25s).
          options={{ constrainDuringPan: true, maxZoomPixelRatio: 2, gestures: { flickMomentum: 0.1 } }}
        >
          <div className={styles.autoscroll}>
            <button
              type="button"
              className={styles.autoscrollButton}
              aria-pressed={direction === 1}
              aria-label={direction === 1 ? "Stop autoscroll" : "Autoscroll right"}
              title={direction === 1 ? "Stop" : "Autoscroll right"}
              onClick={() => toggle(1)}
            >
              <img src="/figma/autoscroll-right.svg" alt="" width={36} height={36} />
            </button>
            <button
              type="button"
              className={styles.autoscrollButton}
              aria-pressed={direction === -1}
              aria-label={direction === -1 ? "Stop autoscroll" : "Autoscroll left"}
              title={direction === -1 ? "Stop" : "Autoscroll left"}
              onClick={() => toggle(-1)}
            >
              <img src="/figma/autoscroll-left.svg" alt="" width={36} height={36} />
            </button>
          </div>
        </Canvas>
      </div>
    </div>
  );
}
