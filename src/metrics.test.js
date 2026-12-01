const os = require('os');
const metrics = require('./metrics.js');

jest.mock('./config', () => ({ metrics: { source: 'jwt-pizza-service-test', endpointUrl: 'https://metrics.test', accountId: '1', apiKey: 'key' } }));

test('every metric names its instance', () => {
  jest.useFakeTimers();
  global.fetch = jest.fn(() => Promise.resolve({ ok: true }));
  metrics.sendMetricsPeriodically(1000);
  jest.advanceTimersByTime(1000);
  jest.clearAllTimers();
  jest.useRealTimers();

  const body = JSON.parse(global.fetch.mock.calls[0][1].body);
  const dataPoints = body.resourceMetrics[0].scopeMetrics[0].metrics.flatMap((metric) => (metric.sum ?? metric.gauge).dataPoints);
  expect(dataPoints.length).toBeGreaterThan(0);
  dataPoints.forEach((dataPoint) => expect(dataPoint.attributes).toContainEqual({ key: 'instance', value: { stringValue: os.hostname() } }));
});
