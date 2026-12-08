"use client";
/* eslint-disable @next/next/no-img-element */

import "@nulib/clover/styles.css";
import type { CanvasHandle, ControlButtonProps, Rect } from "@nulib/clover";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import styles from "./ScrollViewer.module.css";

// Clover's canvas draws with WebGL/Canvas2D, so load it only in the browser.
const Canvas = dynamic(() => import("@nulib/clover").then((m) => m.Canvas), {
  ssr: false,
  loading: () => <div className={styles.loading}>Loading viewer…</div>,
});

/** Seconds to pan one viewport width while autoscrolling, at 1×. */
const SECONDS_PER_SCREEN = 36;
/** Autoscroll speeds the speed button steps through. */
const SPEEDS = [0.5, 1, 2] as const;
/** Where the reader's chosen speed is kept, so it carries across records and visits. */
const SPEED_KEY = "easpa:autoscroll-speed";

function savedSpeedIndex(): number {
  try {
    const i = SPEEDS.indexOf(Number(localStorage.getItem(SPEED_KEY)) as (typeof SPEEDS)[number]);
    return i >= 0 ? i : 1;
  } catch {
    return 1; // no storage (the server, or blocked): 1×
  }
}
/**
 * Zoom per click of our zoom buttons: √2, half of Clover's fixed 2× step (two clicks now
 * do what one did). Clover has no option for its step, so the two zoom buttons are
 * replaced (`controlButtons`) with copies of its own that zoom by this instead. The + and
 * − keys still zoom by 2×.
 */
const ZOOM_PER_CLICK = Math.SQRT2;

/** The mounted Canvas, for the replacement zoom buttons. */
const CanvasContext = createContext<CanvasHandle | null>(null);

function zoomButton(factor: number, kind: "zoom-in" | "zoom-out") {
  function ZoomButton({ buttonProps, icon, tip }: ControlButtonProps) {
    const canvas = useContext(CanvasContext);
    const available = Boolean(buttonProps.onClick); // Clover leaves it out at the limit
    return (
      <button
        {...buttonProps}
        className="clover-canvas-button"
        data-button={kind}
        onClick={() => {
          if (available) canvas?.zoomBy(factor, undefined, true);
        }}
      >
        {icon}
        {tip}
      </button>
    );
  }
  return ZoomButton;
}
const CONTROL_BUTTONS = {
  zoomIn: zoomButton(ZOOM_PER_CLICK, "zoom-in"),
  zoomOut: zoomButton(1 / ZOOM_PER_CLICK, "zoom-out"),
};

/** Milliseconds without pointer movement before the controls fade out. */
const HIDE_DELAY = 2500;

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
  // The reader's last speed. Read once on the client: on the server there is no storage,
  // and the speed button only renders in the browser (inside the Canvas), so the
  // server's default never shows.
  const [speedIndex, setSpeedIndex] = useState(savedSpeedIndex);
  const speed = SPEEDS[speedIndex];

  const nextSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    try {
      localStorage.setItem(SPEED_KEY, String(SPEEDS[next]));
    } catch {
      // Storage blocked: the choice lasts for this page only.
    }
  };
  const frame = useRef<number | null>(null);

  // Clover 4 fades its controls only over video and sound, so for a painting we do it:
  // shown while the pointer moves over the viewer, hidden a moment after it stops or
  // leaves. Hovering or keyboard focus on a control keeps them (see the CSS).
  const [idle, setIdle] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setIdle(true), HIDE_DELAY);
  }, []);
  const sleepSoon = () => {
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setIdle(true), 600);
  };
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const onReady = useCallback((handle: CanvasHandle) => {
    setCanvas(handle);
    const start = scrollStartBounds(handle);
    if (start) handle.fitBounds(start, true);
    wake(); // show the controls on arrival, then let them fade
  }, [wake]);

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
      const x = Math.min(Math.max(view.x + (direction * view.width * dt * speed) / SECONDS_PER_SCREEN, minX), maxX);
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
  }, [canvas, direction, speed]);

  const toggle = (d: -1 | 1) => setDirection((cur) => (cur === d ? 0 : d));

  // Any manual interaction with the image hands control back to the reader.
  const stopOnInteract = (e: React.SyntheticEvent) => {
    if (direction !== 0 && !(e.target as HTMLElement).closest(`.${styles.autoscroll}`)) setDirection(0);
  };

  return (
    <div
      className={`${styles.viewer} ${idle ? styles.idle : ""}`}
      onPointerDownCapture={(e) => {
        stopOnInteract(e);
        wake();
      }}
      onWheelCapture={stopOnInteract}
      onPointerMove={wake}
      onPointerLeave={sleepSoon}
    >
      <div className={styles.frame}>
        <CanvasContext.Provider value={canvas}>
          <Canvas
            iiifContent={manifest as Record<string, unknown>}
            label={label}
            onReady={onReady}
            controlButtons={CONTROL_BUTTONS}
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
              <button
                type="button"
                className={styles.speedButton}
                aria-label={`Autoscroll speed ${speed}×, change`}
                title="Autoscroll speed"
                onClick={nextSpeed}
              >
                {speed === 0.5 ? "½" : speed}×
              </button>
            </div>
          </Canvas>
        </CanvasContext.Provider>
      </div>
    </div>
  );
}
