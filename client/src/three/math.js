export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

export const mix = (from, to, amount) => from + (to - from) * amount;

// Turns 0..1 into a smooth start and a smooth stop.
export function ease(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// The shortest turn from one direction to another.
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
