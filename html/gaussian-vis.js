import { boundedGaussianRandom, SamplingExhaustionError } from '../dist/esm/index.js';

const element = id => document.getElementById(id);
const optionalNumber = id => element(id).value === '' ? undefined : Number(element(id).value);
element('parameters').addEventListener('submit', async event => {
  event.preventDefault();
  const button = element('generate');
  button.disabled = true;
  element('histogram').replaceChildren();
  element('bins').replaceChildren();
  let attempts = 0, accepted = 0, sum = 0;
  try {
    const min = Number(element('min').value), max = Number(element('max').value);
    const count = Number(element('count').value), span = max - min;
    if (!Number.isInteger(count) || count < 1 || count > 10000) throw new RangeError('Request 1 to 10000 samples.');
    if (!Number.isFinite(span) || span <= 0) throw new RangeError('Histogram requires a positive finite span.');
    const options = { min, max, mean: optionalNumber('mean'), stdDev: optionalNumber('stdDev'), skew: Number(element('skew').value), maxAttempts: 1 };
    const bins = Array(40).fill(0);
    // A single-candidate library call lets the example count attempts exactly.
    // Exhaustion here rejects one candidate; the batch has its own finite budget.
    while (accepted < count && attempts < 50000) {
      attempts++;
      try {
        const value = boundedGaussianRandom(options);
        accepted++;
        sum += value / count;
        bins[Math.min(39, Math.floor(((value - min) / span) * 40))]++;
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
      interval.textContent = `[${(min + span * (i / 40)).toPrecision(5)}, ${(min + span * ((i + 1) / 40)).toPrecision(5)}${i === 39 ? ']' : ')'}`;
      frequency.textContent = String(bins[i]);
      row.append(interval, frequency);
      element('bins').append(row);
    }
    element('status').textContent = `${accepted === count ? 'Complete' : 'Batch budget exhausted'}: requested ${count}; attempted ${attempts}; accepted/displayed ${accepted}; rejected ${attempts - accepted}. No out-of-range values displayed. ${accepted ? `Sample mean: ${(sum * (count / accepted)).toPrecision(6)}.` : ''}`;
  } catch (error) {
    element('status').textContent = `${error.name}: ${error.message} (${attempts} candidate calls started; ${accepted} accepted.)`;
  } finally {
    button.disabled = false;
  }
});
