"use client";

import "@nulib/clover/styles.css";
import type { CanvasHandle } from "@nulib/clover";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./HeroScroll.module.css";

// Clover draws with WebGL/Canvas2D, so it loads only in the browser.
const Canvas = dynamic(() => import("@nulib/clover").then((m) => m.Canvas), { ssr: false });

/** Milliseconds after a drag ends before the drift picks up again. */
const RESUME_DELAY = 2500;
/** A press shorter than this, moving less than CLICK_SLOP pixels, is a click. */
const CLICK_MS = 400;
const CLICK_SLOP = 6;
/** The smallest the painting is drawn, in device pixels per image pixel. Below about this,
 * its silk texture shimmers as it drifts. */
const MIN_DEVICE_PX_PER_IMAGE_PX = 0.9;

type Props = {
  /** The scroll's IIIF Image API service. */
  service: string;
  label: string;
  /** Opening view, in image pixels: left edge, and the vertical band to show. */
  start: { x: number; y: number; height: number };
  secondsPerScreen: number;
};

/**
 * A slowly drifting, draggable view of a scroll for the homepage hero. Clover's controls
 * are hidden and zoom gestures are off: the view stays at one height, and the reader can
 * only drag it sideways, or click to pause and resume the drift. A plain wheel and a one-finger swipe still scroll the page.
 */
export default function HeroScroll({ service, label, start, secondsPerScreen }: Props) {
  const [canvas, setCanvas] = useState<CanvasHandle | null>(null);
  const [ready, setReady] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const resumeAt = useRef(0);
  // A click (a tap, not a drag) pauses the drift until the next one. Readers who ask for
  // reduced motion start paused, and can click to set it going.
  const paused = useRef(false);

  /**
   * The view at left edge `x`: the band `start` names, as wide as the hero's shape. A short
   * hero shows only the band's middle, so the painting is never drawn smaller than
   * MIN_DEVICE_PX_PER_IMAGE_PX: shrunk any further, its fine silk texture shimmers like
   * rippling water as it drifts.
   */
  const viewAt = useCallback(
    (handle: CanvasHandle, x: number) => {
      const { width, height } = handle.getBounds();
      const aspect = height ? width / height : 16 / 9;
      const heroPx = (heroRef.current?.clientHeight ?? 0) * window.devicePixelRatio;
      const bandHeight = heroPx ? Math.min(start.height, heroPx / MIN_DEVICE_PX_PER_IMAGE_PX) : start.height;
      const y = start.y + (start.height - bandHeight) / 2;
      return { x, y, width: bandHeight * aspect, height: bandHeight };
    },
    [start.y, start.height],
  );

  const onReady = useCallback(
    (handle: CanvasHandle) => {
      handle.fitBounds(viewAt(handle, start.x), true);
      setCanvas(handle);
      // Fade the painting in once it is at its starting view and the first tiles have painted.
      setTimeout(() => setReady(true), 400);
    },
    [viewAt, start.x],
  );

  // Keep the view on its band (a drag may move it up or down), and refit on resize.
  useEffect(() => {
    if (!canvas) return;
    let fixing = false;
    const off = canvas.on("viewport", () => {
      if (fixing) return;
      const view = canvas.getBounds();
      const want = viewAt(canvas, view.x);
      if (Math.abs(view.y - want.y) > 0.5 || Math.abs(view.height - want.height) > 0.5) {
        fixing = true;
        canvas.fitBounds(want, true);
        fixing = false;
      }
    });
    return off;
  }, [canvas, viewAt]);

  useEffect(() => {
    if (!canvas) return;
    paused.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, [canvas]);

  // The drift: leftward, a hero-width every `secondsPerScreen`, paused while dragging and
  // for a moment after, and while the reader has paused it. It turns round at either end
  // of the scroll.
  useEffect(() => {
    if (!canvas) return;
    let direction = -1;
    let last = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const home = canvas.getHomeBounds();
      if (home && !paused.current && !dragging.current && now >= resumeAt.current && !document.hidden) {
        const view = viewAt(canvas, canvas.getBounds().x);
        const minX = home.x;
        const maxX = home.x + home.width - view.width;
        let x = view.x + (direction * view.width * dt) / secondsPerScreen;
        if (x <= minX) [x, direction] = [minX, 1];
        if (x >= maxX) [x, direction] = [maxX, -1];
        canvas.fitBounds({ ...view, x }, true);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [canvas, viewAt, secondsPerScreen]);

  const press = useRef<{ x: number; y: number; t: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    press.current = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false;
    const p = press.current;
    press.current = null;
    // A click: a quick press and release that barely moved. It toggles the pause.
    if (e.type === "pointerup" && p && e.timeStamp - p.t < CLICK_MS && Math.hypot(e.clientX - p.x, e.clientY - p.y) < CLICK_SLOP) {
      paused.current = !paused.current;
      resumeAt.current = 0;
      return;
    }
    resumeAt.current = performance.now() + RESUME_DELAY;
  };

  return (
    <div
      ref={heroRef}
      className={`${styles.hero} ${ready ? styles.ready : ""}`}
      onPointerDownCapture={onPointerDown}
      onPointerUpCapture={onPointerUp}
      onPointerCancelCapture={onPointerUp}
    >
      <Canvas
        src={service}
        isTiledImage
        label={label}
        onReady={onReady}
        controls={false}
        options={{
          constrainDuringPan: true,
          maxZoomPixelRatio: 4,
          hideDelay: 0,
          gestures: {
            clickToZoom: false,
            dblClickToZoom: false,
            pinchToZoom: false,
            scrollToZoom: false,
            flickEnabled: true,
          },
        }}
      />
    </div>
  );
}
