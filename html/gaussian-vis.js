import { boundedGaussianRandom, SamplingExhaustionError } from '../dist/esm/index.js';
import { updateMean, histogramEdges, histogramIndex } from './example-math.js';

const element = id => document.getElementById(id);
const optionalNumber = id => element(id).value === '' ? undefined : Number(element(id).value);
element('parameters').addEventListener('submit', async event => {
  event.preventDefault();
  const button = element('generate');
  button.disabled = true;
  element('histogram').replaceChildren();
  element('bins').replaceChildren();
  let attempts = 0, accepted = 0, sampleMean = 0;
  try {
    const min = Number(element('min').value), max = Number(element('max').value);
    const count = Number(element('count').value);
    if (!Number.isInteger(count) || count < 1 || count > 10000) throw new RangeError('Request 1 to 10000 samples.');
    const edges = histogramEdges(min, max);
    const options = { min, max, mean: optionalNumber('mean'), stdDev: optionalNumber('stdDev'), skew: Number(element('skew').value), maxAttempts: 1 };
    const bins = Array(40).fill(0);
    // A single-candidate library call lets the example count attempts exactly.
    // Exhaustion here rejects one candidate; the batch has its own finite budget.
    while (accepted < count && attempts < 50000) {
      attempts++;
      try {
        const value = boundedGaussianRandom(options);
        accepted++;
        sampleMean = updateMean(sampleMean, value, accepted);
        bins[histogramIndex(value, edges)]++;
      } catch (error) {
        if (!(error instanceof SamplingExhaustionError)) throw error;
      }
      if (attempts % 100 === 0) {
        element('status').textContent = `Generating: ${accepted}/${count} accepted, ${attempts} candidates attempted.`;
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    const peak = Math.max(1, ...bins);
    for (let i = 0; i < 40; i++) {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      const height = 230 * bins[i] / peak;
      for (const [key, value] of Object.entries({ x: i * 20, y: 250 - height, width: 18, height })) rect.setAttribute(key, value);
      element('histogram').append(rect);
      const row = document.createElement('tr');
      const interval = document.createElement('td'), frequency = document.createElement('td');
      interval.textContent = `[${edges[i]}, ${edges[i + 1]}${i === 39 ? ']' : ')'}`;
      frequency.textContent = String(bins[i]);
      row.append(interval, frequency);
      element('bins').append(row);
    }
    element('status').textContent = `${accepted === count ? 'Complete' : 'Batch budget exhausted'}: requested ${count}; attempted ${attempts}; accepted/displayed ${accepted}; rejected ${attempts - accepted}. No out-of-range values displayed. ${accepted ? `Sample mean: ${sampleMean.toPrecision(6)}.` : ''}`;
  } catch (error) {
    element('status').textContent = `${error.name}: ${error.message} (${attempts} candidate calls started; ${accepted} accepted.)`;
  } finally {
    button.disabled = false;
  }
});
