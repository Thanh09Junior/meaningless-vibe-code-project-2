import type { Rect } from '../types';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Swept segment-vs-AABB check using slab intersection.
 * Prevents high-speed projectiles (e.g. Laser) from tunneling through thin targets.
 */
export function sweptRectOverlap(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  w: number,
  h: number,
  target: Rect
): boolean {
  // Fast reject using bounding box of sweep
  const minX = Math.min(prevX, nextX);
  const maxX = Math.max(prevX, nextX) + w;
  const minY = Math.min(prevY, nextY);
  const maxY = Math.max(prevY, nextY) + h;
  if (
    maxX <= target.x ||
    minX >= target.x + target.w ||
    maxY <= target.y ||
    minY >= target.y + target.h
  ) {
    return false;
  }

  // Expand target by moving box dimensions (Minkowski sum) and test ray from (prevX, prevY) to (nextX, nextY)
  const ex = target.x - w;
  const ey = target.y - h;
  const ew = target.w + w;
  const eh = target.h + h;

  const dx = nextX - prevX;
  const dy = nextY - prevY;

  if (dx === 0 && dy === 0) {
    return prevX > ex && prevX < ex + ew && prevY > ey && prevY < ey + eh;
  }

  let tMin = 0;
  let tMax = 1;

  if (dx !== 0) {
    const tx1 = (ex - prevX) / dx;
    const tx2 = (ex + ew - prevX) / dx;
    tMin = Math.max(tMin, Math.min(tx1, tx2));
    tMax = Math.min(tMax, Math.max(tx1, tx2));
  } else if (prevX <= ex || prevX >= ex + ew) {
    return false;
  }

  if (dy !== 0) {
    const ty1 = (ey - prevY) / dy;
    const ty2 = (ey + eh - prevY) / dy;
    tMin = Math.max(tMin, Math.min(ty1, ty2));
    tMax = Math.min(tMax, Math.max(ty1, ty2));
  } else if (prevY <= ey || prevY >= ey + eh) {
    return false;
  }

  return tMax >= tMin && tMax >= 0 && tMin <= 1;
}

/**
 * Shortest distance from point (px, py) to ray segment (ox, oy) -> (ox + dx*len, oy + dy*len).
 */
export function pointToRayDistance(
  px: number,
  py: number,
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  length: number
): number {
  const vx = px - ox;
  const vy = py - oy;
  const proj = vx * dx + vy * dy;
  const clamped = Math.max(0, Math.min(length, proj));
  const cx = ox + dx * clamped;
  const cy = oy + dy * clamped;
  return Math.hypot(px - cx, py - cy);
}
