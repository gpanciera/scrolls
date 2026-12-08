"use client";
/* eslint-disable @next/next/no-img-element */

import "@nulib/clover/styles.css";
import type { CanvasHandle } from "@nulib/clover";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./HeroScroll.module.css";

// Clover draws with WebGL/Canvas2D, so it loads only in the browser.
const Canvas = dynamic(() => import("@nulib/clover").then((m) => m.Canvas), { ssr: false });

/** Milliseconds after a drag ends before the drift picks up again. */
const RESUME_DELAY = 2500;

type Props = {
  /** The scroll's IIIF Image API service. */
  service: string;
  label: string;
  /** Opening view, in image pixels: left edge, and the vertical band to show. */
  start: { x: number; y: number; height: number };
  secondsPerScreen: number;
  /** Shown until the first tiles are drawn. */
  poster: string;
};

/**
 * A slowly drifting, draggable view of a scroll for the homepage hero. Clover's controls
 * are hidden and zoom gestures are off: the view stays at one height, and the reader can
 * only drag it sideways. A plain wheel and a one-finger swipe still scroll the page.
 */
export default function HeroScroll({ service, label, start, secondsPerScreen, poster }: Props) {
  const [canvas, setCanvas] = useState<CanvasHandle | null>(null);
  const [ready, setReady] = useState(false);
  const dragging = useRef(false);
  const resumeAt = useRef(0);

  /** The view at left edge `x`: the band `start` names, as wide as the hero's shape. */
  const viewAt = useCallback(
    (handle: CanvasHandle, x: number) => {
      const { width, height } = handle.getBounds();
      const aspect = height ? width / height : 16 / 9;
      return { x, y: start.y, width: start.height * aspect, height: start.height };
    },
    [start.y, start.height],
  );

  const onReady = useCallback(
    (handle: CanvasHandle) => {
      handle.fitBounds(viewAt(handle, start.x), true);
      setCanvas(handle);
      // Let the first tiles paint before the poster fades.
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

  // The drift: leftward, a hero-width every `secondsPerScreen`, paused while dragging and
  // for a moment after. It turns round at either end of the scroll.
  useEffect(() => {
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let direction = -1;
    let last = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const home = canvas.getHomeBounds();
      if (home && !dragging.current && now >= resumeAt.current && !document.hidden) {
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

  const onPointerDown = () => {
    dragging.current = true;
  };
  const onPointerUp = () => {
    dragging.current = false;
    resumeAt.current = performance.now() + RESUME_DELAY;
  };

  return (
    <div
      className={styles.hero}
      onPointerDownCapture={onPointerDown}
      onPointerUpCapture={onPointerUp}
      onPointerCancelCapture={onPointerUp}
      onLostPointerCaptureCapture={onPointerUp}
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
      <img src={poster} alt="" className={`${styles.poster} ${ready ? styles.posterHidden : ""}`} />
    </div>
  );
}
