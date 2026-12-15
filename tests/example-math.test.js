import { expect, test } from 'vitest';
import { updateMean, histogramEdges, histogramIndex } from '../html/example-math.js';

const meanOf = values => values.reduce((mean, value, i) => updateMean(mean, value, i + 1), 0);

test.each([Number.MAX_VALUE, -Number.MAX_VALUE, Number.MIN_VALUE, -Number.MIN_VALUE])(
  'constant finite samples retain their mean at %s', value => {
    expect(meanOf(Array(1000).fill(value))).toBe(value);
  }
);

test('opposite extreme samples do not overflow the online difference', () => {
  expect(meanOf([Number.MAX_VALUE, -Number.MAX_VALUE])).toBe(0);
  expect(meanOf([-Number.MAX_VALUE, Number.MAX_VALUE])).toBe(0);
});

test('mean uses accepted samples only, including a partial batch', () => {
  expect(meanOf([4, 8, 12])).toBe(8);
  expect(meanOf([4])).toBe(4);
});

test.each([[0, 1], [1, 1.0000001], [1.7e308, Number.MAX_VALUE]])(
  'bin boundaries remain distinct and retain exact endpoints for [%s, %s]', (min, max) => {
    const edges = histogramEdges(min, max);
    expect(edges).toHaveLength(41);
    expect(edges[0]).toBe(min);
    expect(edges[40]).toBe(max);
    expect(new Set(edges.map(String)).size).toBe(41);
    for (let i = 1; i < edges.length; i++) expect(edges[i]).toBeGreaterThan(edges[i - 1]);
    for (let i = 0; i < 40; i++) expect(histogramIndex(edges[i], edges)).toBe(i);
    expect(histogramIndex(max, edges)).toBe(39);
  }
);

test('values on either side of a boundary match the displayed intervals', () => {
  const edges = histogramEdges(0, 40);
  expect(histogramIndex(0, edges)).toBe(0);
  expect(histogramIndex(1 - Number.EPSILON, edges)).toBe(0);
  expect(histogramIndex(1, edges)).toBe(1);
  expect(histogramIndex(1 + Number.EPSILON, edges)).toBe(1);
  expect(histogramIndex(40, edges)).toBe(39);
});

test.each([[0, Number.MIN_VALUE], [1, 1 + Number.EPSILON]])(
  'unrepresentable 40-bin intervals [%s, %s] fail explicitly', (min, max) => {
    expect(() => histogramEdges(min, max)).toThrow('40 distinct bins');
  }
);

test.each([[NaN, 1], [0, Infinity], [-Infinity, 1], [-Number.MAX_VALUE, Number.MAX_VALUE], [1, 1], [2, 1]])(
  'unsupported histogram bounds [%s, %s] fail explicitly', (min, max) => {
    expect(() => histogramEdges(min, max)).toThrow(RangeError);
  }
);
