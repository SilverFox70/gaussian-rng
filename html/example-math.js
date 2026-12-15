/** Online mean of finite samples; count includes the new sample. */
export function updateMean(mean, value, count) {
  const delta = value - mean;
  // Same-sign subtraction is safe; opposite extremes may overflow the delta.
  return Number.isFinite(delta)
    ? mean + delta / count
    : mean * ((count - 1) / count) + value / count;
}

/** The example requires 40 distinct representable intervals. */
export function histogramEdges(min, max) {
  const span = max - min;
  if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(span) || span <= 0) {
    throw new RangeError('Histogram requires finite bounds and a positive finite span.');
  }
  const edges = Array.from({ length: 41 }, (_, i) => i === 40 ? max : min + span * (i / 40));
  if (edges.some((edge, i) => i > 0 && edge <= edges[i - 1])) {
    throw new RangeError('Histogram bounds are too close to represent 40 distinct bins.');
  }
  return edges;
}

/** Locate an already accepted sample using the actual displayed boundaries. */
export function histogramIndex(value, edges) {
  const upper = edges.findIndex(edge => value < edge);
  return upper === -1 ? edges.length - 2 : upper - 1;
}
