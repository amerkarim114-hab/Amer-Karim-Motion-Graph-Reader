/**
 * Page wiring: read the points, ask the library, print the numbers.
 * Every calculation lives in lib.js, so the tests and the page share one implementation.
 */
const { parse, analyse, velocityAt, displacementBetween, positions } = globalThis.MotionLib;

const DECIMALS = 4;
const MESSAGES = {
  INVALID_INPUT: 'Each line needs two numbers, time then velocity, with the times increasing.',
  OUT_OF_RANGE: 'That time is outside the graph you typed.',
  BAD_RANGE: 'The first time must not be after the second.',
  UNKNOWN_MODE: 'That calculation is not part of this tool.'
};

function format(value) {
  if (!Number.isFinite(value)) return '—';
  const rounded = Number(value.toFixed(DECIMALS));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

const number = id => {
  const raw = document.getElementById(id).value;
  if (String(raw).trim() === '') throw new RangeError('INVALID_INPUT');
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new RangeError('INVALID_INPUT');
  return value;
};

function show(ids, rows) {
  for (const id of ids) document.getElementById(id).hidden = true;
  const box = document.getElementById(ids[0]);
  box.replaceChildren();
  for (const [label, value] of rows) {
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    if (typeof value === 'string') {
      detail.textContent = value;
      detail.className = 'error';
    } else {
      detail.textContent = value.text;
      if (value.error) detail.className = 'error';
    }
    box.append(term, detail);
  }
  box.hidden = false;
}

function run(ids, work) {
  try {
    work();
  } catch (error) {
    const message = MESSAGES[error.message] || 'That calculation could not be done.';
    show(ids, [['Problem', { text: message, error: true }]]);
  }
}

const points = () => parse(document.getElementById('vt').value);

document.getElementById('btnRead').addEventListener('click', () => {
  run(['outRead', 'outSegments'], () => {
    const graph = analyse(points());
    show(['outRead', 'outSegments'], [
      ['Total displacement (area with sign)', { text: `${format(graph.displacement)} m` }],
      ['Total distance travelled', { text: `${format(graph.distance)} m` }],
      ['Average velocity', { text: `${format(graph.averageVelocity)} m/s` }],
      ['Average speed', { text: `${format(graph.averageSpeed)} m/s` }],
      ['Top speed', { text: `${format(graph.maxSpeed)} m/s` }],
      ['Duration', { text: `${format(graph.duration)} s` }]
    ]);
    const segmentRows = graph.segments.map(segment => [
      `${format(segment.from)} to ${format(segment.to)} s, ${segment.kind}`,
      { text: `${format(segment.acceleration)} m/s², ${format(segment.displacement)} m` }
    ]);
    const box = document.getElementById('outSegments');
    box.replaceChildren();
    for (const [label, value] of segmentRows) {
      const term = document.createElement('dt');
      term.textContent = label;
      const detail = document.createElement('dd');
      detail.textContent = value.text;
      box.append(term, detail);
    }
    box.hidden = false;
  });
});

document.getElementById('btnAt').addEventListener('click', () => {
  run(['outAt'], () => {
    const graph = points();
    const t = number('at');
    const x0 = number('ax0');
    const v = velocityAt(graph, t);
    const moved = displacementBetween(graph, graph[0].t, t);
    show(['outAt'], [
      [`Velocity at ${format(t)} s`, { text: `${format(v)} m/s` }],
      [`Position if x starts at ${format(x0)}`, { text: `${format(x0 + moved)} m` }]
    ]);
  });
});

document.getElementById('btnBetween').addEventListener('click', () => {
  run(['outBetween'], () => {
    const graph = points();
    const from = number('b0');
    const to = number('b1');
    const moved = displacementBetween(graph, from, to);
    show(['outBetween'], [
      [`Displacement from ${format(from)} to ${format(to)} s`, { text: `${format(moved)} m` }],
      ['Velocity at the start', { text: `${format(velocityAt(graph, from))} m/s` }],
      ['Velocity at the end', { text: `${format(velocityAt(graph, to))} m/s` }]
    ]);
  });
});

document.getElementById('btnPos').addEventListener('click', () => {
  run(['outPos'], () => {
    const graph = points();
    const x0 = number('px0');
    const rows = positions(graph, x0).map(point => [
      `At ${format(point.t)} s`,
      { text: `${format(point.x)} m` }
    ]);
    show(['outPos'], rows);
  });
});
