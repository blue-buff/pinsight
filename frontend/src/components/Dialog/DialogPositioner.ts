export type Placement = {
  left: number;
  top: number;
  arrowSide: "top" | "bottom";
  arrowOffsetX: number;
  ready: boolean;
};

export function placeDialog(opts: {
  anchor: { x: number; y: number };
  viewport: { w: number; h: number };
  size: { w: number; h: number };
  gap?: number;
}): Placement {
  const gap = opts.gap ?? 16;
  const { anchor, viewport, size } = opts;

  const ready = size.w > 0 && size.h > 0;
  if (!ready) {
    return { left: anchor.x, top: anchor.y, arrowSide: "top", arrowOffsetX: 16, ready: false };
  }

  const placeAbove = anchor.y > viewport.h / 2;
  const top = placeAbove
    ? Math.max(gap, anchor.y - size.h - gap)
    : Math.min(viewport.h - size.h - gap, anchor.y + gap);

  let left = anchor.x - size.w / 2;
  left = Math.max(gap, Math.min(viewport.w - size.w - gap, left));

  const arrowSide: "top" | "bottom" = placeAbove ? "bottom" : "top";
  const arrowOffsetX = Math.max(20, Math.min(size.w - 20, anchor.x - left));

  return { left, top, arrowSide, arrowOffsetX, ready: true };
}
