import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GlobeGl from "react-globe.gl";
import type { GlobeMethods } from "react-globe.gl";
import { useAppStore } from "../../store/useAppStore";
import { fetchGeocode } from "../../lib/api";
import type { Pin } from "../../types";
import {
  ATMOSPHERE_ALTITUDE,
  ATMOSPHERE_COLOR,
  EARTH_TEXTURE,
  INITIAL_POV,
  MAX_PIXEL_RATIO,
} from "./globeConfig";

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// Pin DOM is built once per pin and never recreated for active-state changes
// (we toggle the .active class on the existing node via a separate effect).
// Rebuilding all marker DOM nodes on every activePinId change was a major
// per-click cost, especially with many pins.
function buildPinElement(pin: Pin): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "pin-marker";
  el.dataset.pinId = pin.id;
  el.innerHTML = `
    <div style="position:relative;width:22px;height:30px;">
      <div class="pin-pulse" style="position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:50%;background:#0a84ff;opacity:0.45;"></div>
      <svg width="22" height="30" viewBox="0 0 22 30" xmlns="http://www.w3.org/2000/svg" style="position:relative;display:block;">
        <path d="M11 0C4.9 0 0 4.9 0 11c0 7.7 11 19 11 19s11-11.3 11-19C22 4.9 17.1 0 11 0z" fill="#0a84ff"/>
        <circle cx="11" cy="11" r="3.6" fill="white"/>
      </svg>
    </div>
  `;
  el.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const store = useAppStore.getState();
    store.openDialog(pin.id, { x: ev.clientX, y: ev.clientY });
  });
  return el;
}

export function Globe() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });

  const pins = useAppStore((s) => s.pins);
  const activePinId = useAppStore((s) => s.activePinId);
  const addPin = useAppStore((s) => s.addPin);
  const enrichPin = useAppStore((s) => s.enrichPin);
  const openDialog = useAppStore((s) => s.openDialog);
  const closeSidebar = useAppStore((s) => s.closeSidebar);

  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // One-shot setup: pixel-ratio cap, controls config, initial POV,
  // and idle-pause hooks so the render loop doesn't burn 60fps while no
  // user input or camera motion is happening.
  useEffect(() => {
    const g = globeRef.current as
      | (GlobeMethods & { pauseAnimation?: () => void; resumeAnimation?: () => void })
      | undefined;
    if (!g) return;
    const renderer = (g as unknown as { renderer?: () => { setPixelRatio: (r: number) => void } })
      .renderer?.();
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
    }
    g.pointOfView(INITIAL_POV, 0);
    const controls = g.controls() as unknown as {
      autoRotate: boolean;
      autoRotateSpeed: number;
      enableDamping: boolean;
      dampingFactor: number;
      minDistance: number;
      maxDistance: number;
      addEventListener?: (event: string, fn: () => void) => void;
      removeEventListener?: (event: string, fn: () => void) => void;
    };
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.25;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 160;
    controls.maxDistance = 600;

    // Idle-pause: stop rAF after the initial intro animation, resume on
    // user interaction, re-pause after damping settles.
    let pauseTimer: ReturnType<typeof setTimeout> | null = null;
    const queuePause = (delayMs: number) => {
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = setTimeout(() => {
        if (useAppStore.getState().activePinId === null && !document.hidden) {
          g.pauseAnimation?.();
        }
      }, delayMs);
    };
    const onStart = () => {
      if (pauseTimer) clearTimeout(pauseTimer);
      g.resumeAnimation?.();
    };
    const onEnd = () => queuePause(1500);
    controls.addEventListener?.("start", onStart);
    controls.addEventListener?.("end", onEnd);
    // Initial pause after intro fly-in.
    queuePause(3000);

    return () => {
      if (pauseTimer) clearTimeout(pauseTimer);
      controls.removeEventListener?.("start", onStart);
      controls.removeEventListener?.("end", onEnd);
    };
  }, []);

  // Active-pin lifecycle: lock/unlock controls, run any fly-to animation,
  // then pause the render loop while the dialog is open. Pin positions are
  // anchored to screen coords captured at click time (not reprojected), so
  // freezing the scene under an open dialog is safe and saves real GPU.
  useEffect(() => {
    const g = globeRef.current as
      | (GlobeMethods & { pauseAnimation?: () => void; resumeAnimation?: () => void })
      | undefined;
    if (!g) return;
    const controls = g.controls() as unknown as {
      enabled: boolean;
      enableZoom: boolean;
      enableRotate: boolean;
      enablePan: boolean;
    };
    const dialogOpen = activePinId !== null;
    controls.enabled = !dialogOpen;
    controls.enableZoom = !dialogOpen;
    controls.enableRotate = !dialogOpen;
    controls.enablePan = false;

    if (!dialogOpen) {
      // Resume so the next user gesture / fly-to is rendered. The idle-pause
      // timer (set up in the one-shot effect via controls "end") will pause
      // again after damping settles.
      g.resumeAnimation?.();
      return;
    }

    // Dialog is opening: maybe fly to the pin, then pause once it lands.
    const pin = useAppStore.getState().pins.find((p) => p.id === activePinId);
    let flyDuration = 0;
    if (pin) {
      const pov = g.pointOfView();
      const dLat = Math.abs(pov.lat - pin.lat);
      const dLng = Math.abs(pov.lng - pin.lng);
      if (dLat > 30 || dLng > 30) {
        g.pointOfView({ lat: pin.lat, lng: pin.lng, altitude: 1.6 }, 900);
        flyDuration = 900;
      }
    }
    g.resumeAnimation?.();
    const t = setTimeout(() => g.pauseAnimation?.(), flyDuration + 100);
    return () => clearTimeout(t);
  }, [activePinId]);

  // Pause the render loop when the tab is hidden. We don't auto-resume on
  // visible — controls events / activePinId changes will wake it as needed.
  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden) return;
      const g = globeRef.current as unknown as { pauseAnimation?: () => void } | undefined;
      g?.pauseAnimation?.();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const handleGlobeClick = useCallback(
    (coords: { lat: number; lng: number }, ev: MouseEvent) => {
      const store = useAppStore.getState();
      // sidebar collapses on any globe click
      if (store.sidebarOpen) closeSidebar();
      // ignore clicks while a dialog is already open — outside-click handler will close it first
      if (store.activePinId !== null) return;
      const id = makeId();
      const pin: Pin = {
        id,
        lat: coords.lat,
        lng: coords.lng,
        createdAt: Date.now(),
      };
      addPin(pin);
      openDialog(id, { x: ev.clientX, y: ev.clientY });
      void fetchGeocode(coords.lat, coords.lng).then((data) => {
        if (data.placeName || data.country || data.region) enrichPin(id, data);
      });
    },
    [addPin, enrichPin, openDialog, closeSidebar],
  );

  // Stable builder — has no React-state deps, so react-globe.gl never tears
  // down and rebuilds existing pin DOM nodes when activePinId changes.
  const htmlElementBuilder = useCallback((d: object) => buildPinElement(d as Pin), []);

  // When activePinId changes, just toggle the .active class on the affected
  // marker(s) via the DOM — no recreation, no React reconciliation.
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".pin-marker");
    nodes.forEach((n) => {
      const isActive = n.dataset.pinId === activePinId;
      n.classList.toggle("active", isActive);
    });
  }, [activePinId, pins]);

  // Memoize array reference to keep react-globe.gl from re-mounting markers needlessly.
  const pinData = useMemo(() => pins as unknown as object[], [pins]);

  return (
    <div className="absolute inset-0">
      <GlobeGl
        ref={globeRef}
        width={size.w}
        height={size.h}
        animateIn={true}
        globeImageUrl={EARTH_TEXTURE}
        atmosphereColor={ATMOSPHERE_COLOR}
        atmosphereAltitude={ATMOSPHERE_ALTITUDE}
        showAtmosphere
        showGraticules={false}
        onGlobeClick={handleGlobeClick}
        htmlElementsData={pinData}
        htmlElement={htmlElementBuilder}
        htmlLat={(d: object) => (d as Pin).lat}
        htmlLng={(d: object) => (d as Pin).lng}
        htmlAltitude={() => 0.001}
      />
    </div>
  );
}
