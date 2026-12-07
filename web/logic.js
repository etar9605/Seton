// Pure helpers (no DOM) so they can be unit-tested with `npm test`.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const parseJSON = (raw, fallback) => {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

/** Flip the first ☐/☑ on line `i`; other lines are left alone. */
export function toggleLine(text, i) {
  const lines = text.split('\n');
  const line = lines[i];
  if (!line) return text;
  if (line.includes('☐')) lines[i] = line.replace('☐', '☑');
  else if (line.includes('☑')) lines[i] = line.replace('☑', '☐');
  return lines.join('\n');
}

/** Replace text[start,end) with `s`; returns the new text and where the caret goes. */
export function insertAt(text, start, end, s) {
  return { text: text.slice(0, start) + s + text.slice(end), caret: start + s.length };
}

/** New rectangle when dragging `edge` ("top_left", "right"...) by (dx, dy); never smaller than `min`. */
export function resizeRect(edge, r, dx, dy, min) {
  let { x, y, w, h } = r;
  if (edge.includes('right')) w = Math.max(min, r.w + dx);
  if (edge.includes('left')) {
    w = Math.max(min, r.w - dx);
    x = r.x + r.w - w;
  }
  if (edge.includes('bottom')) h = Math.max(min, r.h + dy);
  if (edge.includes('top')) {
    h = Math.max(min, r.h - dy);
    y = r.y + r.h - h;
  }
  return { x, y, w, h };
}

/** Shrink (never enlarge) an image so it fits in maxW x maxH. */
export function fitImage(w, h, maxW, maxH) {
  const s = Math.min(1, maxW / w, maxH / h);
  return { width: Math.round(w * s), height: Math.round(h * s) };
}
