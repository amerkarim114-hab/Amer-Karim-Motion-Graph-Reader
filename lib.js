/**
 * Motion from a velocity-time graph: straight segments between the points you give.
 * No page code here; the page, the CLI and the tests all use these functions.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MotionLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const EPSILON = 1e-12;

  function clean(value) {
    return Math.abs(value) < EPSILON ? 0 : value;
  }

  function assertNumbers(values) {
    for (const value of values) {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new RangeError('INVALID_INPUT');
    }
  }

  function assertPoints(points) {
    if (points.length < 2) throw new RangeError('INVALID_INPUT');
    for (const point of points) assertNumbers([point.t, point.v]);
    for (let i = 1; i < points.length; i += 1) {
      if (!(points[i].t > points[i - 1].t)) throw new RangeError('INVALID_INPUT');
    }
  }

  function toPoints(values) {
    if (values.length < 4 || values.length % 2 !== 0) throw new RangeError('INVALID_INPUT');
    const points = [];
    for (let i = 0; i < values.length; i += 2) points.push({ t: values[i], v: values[i + 1] });
    return points;
  }

  /** Parse the page's "time velocity" lines, separated by semicolons or new lines. */
  function parse(text) {
    const lines = String(text).replace(/\u2212/g, '-').split(/[\n;]/).map(line => line.trim()).filter(Boolean);
    const points = [];
    for (const line of lines) {
      const parts = line.split(/[\s,]+/).filter(Boolean);
      if (parts.length !== 2) throw new RangeError('INVALID_INPUT');
      const t = Number(parts[0]);
      const v = Number(parts[1]);
      if (!Number.isFinite(t) || !Number.isFinite(v)) throw new RangeError('INVALID_INPUT');
      points.push({ t, v });
    }
    assertPoints(points);
    return points;
  }

  function segmentKind(a, b) {
    const acceleration = (b.v - a.v) / (b.t - a.t);
    if (Math.abs(acceleration) < EPSILON) return Math.abs(a.v) < EPSILON ? 'at rest' : 'constant velocity';
    if (a.v * b.v < 0) return 'turns around';
    return Math.abs(b.v) > Math.abs(a.v) ? 'speeding up' : 'slowing down';
  }

  /** Distance on one segment, splitting it where the velocity changes sign. */
  function segmentDistance(a, b) {
    const dt = b.t - a.t;
    const signed = (a.v + b.v) / 2 * dt;
    if (a.v * b.v >= 0) return Math.abs(signed);
    const crossing = a.v / (a.v - b.v) * dt;
    return (Math.abs(a.v) * crossing + Math.abs(b.v) * (dt - crossing)) / 2;
  }

  function analyse(points) {
    assertPoints(points);
    const segments = [];
    let displacement = 0;
    let distance = 0;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      const dt = b.t - a.t;
      const area = (a.v + b.v) / 2 * dt;
      const travelled = segmentDistance(a, b);
      displacement += area;
      distance += travelled;
      segments.push({
        from: a.t,
        to: b.t,
        kind: segmentKind(a, b),
        acceleration: clean((b.v - a.v) / dt),
        displacement: clean(area),
        distance: clean(travelled)
      });
    }
    const duration = points[points.length - 1].t - points[0].t;
    let maxSpeed = 0;
    for (const point of points) maxSpeed = Math.max(maxSpeed, Math.abs(point.v));
    return {
      segments,
      displacement: clean(displacement),
      distance: clean(distance),
      duration,
      averageVelocity: clean(displacement / duration),
      averageSpeed: clean(distance / duration),
      maxSpeed
    };
  }

  function velocityAt(points, t) {
    assertPoints(points);
    assertNumbers([t]);
    if (t < points[0].t || t > points[points.length - 1].t) throw new RangeError('OUT_OF_RANGE');
    for (let i = 1; i < points.length; i += 1) {
      if (t <= points[i].t) {
        const a = points[i - 1];
        const b = points[i];
        return clean(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t));
      }
    }
    return clean(points[points.length - 1].v);
  }

  function cutAt(points, from, to) {
    const cut = [{ t: from, v: velocityAt(points, from) }];
    for (const point of points) {
      if (point.t > from && point.t < to) cut.push(point);
    }
    cut.push({ t: to, v: velocityAt(points, to) });
    return cut;
  }

  function checkRange(points, from, to) {
    assertNumbers([from, to]);
    if (from > to) throw new RangeError('BAD_RANGE');
    if (from < points[0].t || to > points[points.length - 1].t) throw new RangeError('OUT_OF_RANGE');
  }

  function displacementBetween(points, from, to) {
    assertPoints(points);
    checkRange(points, from, to);
    const cut = cutAt(points, from, to);
    let area = 0;
    for (let i = 1; i < cut.length; i += 1) {
      area += (cut[i - 1].v + cut[i].v) / 2 * (cut[i].t - cut[i - 1].t);
    }
    return clean(area);
  }

  function distanceBetween(points, from, to) {
    assertPoints(points);
    checkRange(points, from, to);
    const cut = cutAt(points, from, to);
    let distance = 0;
    for (let i = 1; i < cut.length; i += 1) distance += segmentDistance(cut[i - 1], cut[i]);
    return clean(distance);
  }

  function positions(points, x0) {
    assertPoints(points);
    assertNumbers([x0]);
    const out = [{ t: points[0].t, x: clean(x0) }];
    let x = x0;
    for (let i = 1; i < points.length; i += 1) {
      x += (points[i - 1].v + points[i].v) / 2 * (points[i].t - points[i - 1].t);
      out.push({ t: points[i].t, x: clean(x) });
    }
    return out;
  }

  /** One entry point for every language: mode, numbers in, array of numbers out. */
  function calculate(mode, values) {
    assertNumbers(values);
    if (mode === 'read') {
      const result = analyse(toPoints(values));
      return [result.duration, result.displacement, result.distance,
        result.averageVelocity, result.averageSpeed, result.maxSpeed];
    }
    if (mode === 'accel') {
      return analyse(toPoints(values)).segments.map(segment => segment.acceleration);
    }
    if (mode === 'at') {
      if (values.length < 3) throw new RangeError('INVALID_INPUT');
      const points = toPoints(values.slice(1));
      return [velocityAt(points, values[0]), displacementBetween(points, points[0].t, values[0])];
    }
    if (mode === 'between') {
      if (values.length < 4) throw new RangeError('INVALID_INPUT');
      const points = toPoints(values.slice(2));
      return [displacementBetween(points, values[0], values[1]), distanceBetween(points, values[0], values[1])];
    }
    if (mode === 'pos') {
      if (values.length < 3) throw new RangeError('INVALID_INPUT');
      return positions(toPoints(values.slice(1)), values[0]).map(point => point.x);
    }
    throw new RangeError('UNKNOWN_MODE');
  }

  return { parse, analyse, velocityAt, displacementBetween, distanceBetween, positions, calculate };
});
