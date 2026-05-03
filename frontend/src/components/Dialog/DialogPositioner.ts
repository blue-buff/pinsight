export type Placement = {
  left: number;
  top: number;
  arrowSide: "top" | "bottom";
  arrowOffsetX: number;
  ready: boolean;
};

const MARKER_HEIGHT = 32; // pin marker visual height in px (SVG 30px + small margin)

export function placeDialog(opts: {
  anchor: { x: number; y: number };
  viewport: { w: number; h: number };
  size: { w: number; h: number };
  gap?: number;
}): Placement {
  const gap = opts.gap ?? 40;
  const { anchor, viewport, size } = opts;

  const ready = size.w > 0 && size.h > 0;
  if (!ready) {
    return { left: anchor.x, top: anchor.y, arrowSide: "top", arrowOffsetX: 16, ready: false };
  }

  // Try both sides and pick the one that leaves the most breathing room
  // without pushing the dialog off-screen.
  const belowTop = anchor.y + gap;
  const belowBottom = belowTop + size.h;
  const belowFit = belowBottom <= viewport.h - gap;

  const aboveTop = anchor.y - size.h - gap - MARKER_HEIGHT;
  const aboveFit = aboveTop >= gap;

  let top: number;
  let arrowSide: "top" | "bottom";

  if (belowFit && aboveFit) {
    // Both fit — prefer the side with more empty space on that side.
    const spaceBelow = viewport.h - belowBottom;
    const spaceAbove = aboveTop;
    if (spaceBelow >= spaceAbove) {
      top = belowTop;
      arrowSide = "top";
    } else {
      top = aboveTop;
      arrowSide = "bottom";
    }
  } else if (belowFit) {
    top = belowTop;
    arrowSide = "top";
  } else if (aboveFit) {
    top = aboveTop;
    arrowSide = "bottom";
  } else {
    // Neither side fully fits. Clamp to viewport, keep arrow pointing toward pin.
    // Prefer below because the header is usually closer to the pin and easier to read.
    top = Math.min(Math.max(gap, belowTop), viewport.h - size.h - gap);
    arrowSide = "top";
  }

  let left = anchor.x - size.w / 2;
  left = Math.max(gap, Math.min(viewport.w - size.w - gap, left));

  const arrowOffsetX = Math.max(20, Math.min(size.w - 20, anchor.x - left));

  return { left, top, arrowSide, arrowOffsetX, ready: true };
}
