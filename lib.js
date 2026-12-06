(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MotionLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function clean(x) { return Math.abs(x) < 1e-12 ? 0 : x; }
  // lines "t v" (time, velocity) in order of increasing time
  function parse(str) {
    var lines = String(str).replace(/−/g, '-').split(/\n|;/).map(function (l) { return l.trim(); }).filter(Boolean), pts = [];
    for (var i = 0; i < lines.length; i++) {
      var p = lines[i].split(/[\s,]+/).filter(Boolean);
      if (p.length !== 2) return { ok: false, reason: 'Line ' + (i + 1) + ' needs two numbers: time and velocity.' };
      var t = Number(p[0]), v = Number(p[1]);
      if (!fin(t) || !fin(v)) return { ok: false, reason: 'Line ' + (i + 1) + ' has something that is not a number.' };
      pts.push({ t: t, v: v });
    }
    if (pts.length < 2) return { ok: false, reason: 'Enter at least two points.' };
    for (var k = 1; k < pts.length; k++) if (!(pts[k].t > pts[k - 1].t)) return { ok: false, reason: 'Times must increase: point ' + (k + 1) + ' is not later than point ' + k + '.' };
    return { ok: true, points: pts };
  }
  // analyse a velocity-time graph made of straight segments
  function analyse(pts) {
    var segs = [], disp = 0, dist = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], dt = b.t - a.t, acc = (b.v - a.v) / dt, d = (a.v + b.v) / 2 * dt, dd;
      if (a.v * b.v >= 0) dd = Math.abs(d);
      else { var tc = a.v / (a.v - b.v) * dt; dd = (Math.abs(a.v) * tc + Math.abs(b.v) * (dt - tc)) / 2; }
      disp += d; dist += dd;
      segs.push({ from: a.t, to: b.t, acceleration: clean(acc), displacement: clean(d), distance: dd, kind: Math.abs(acc) < 1e-12 ? (Math.abs(a.v) < 1e-12 ? 'at rest' : 'constant velocity') : (Math.abs(b.v) > Math.abs(a.v) && a.v * b.v >= 0 ? 'speeding up' : (a.v * b.v < 0 ? 'turns around' : 'slowing down')) });
    }
    var T = pts[pts.length - 1].t - pts[0].t;
    return { segments: segs, displacement: clean(disp), distance: dist, duration: T, averageVelocity: clean(disp / T), averageSpeed: dist / T, maxSpeed: Math.max.apply(null, pts.map(function (p) { return Math.abs(p.v); })) };
  }
  // velocity at a time by straight-line interpolation
  function velocityAt(pts, t) {
    if (!fin(t) || t < pts[0].t || t > pts[pts.length - 1].t) return null;
    for (var i = 1; i < pts.length; i++) if (t <= pts[i].t) { var a = pts[i - 1], b = pts[i]; return clean(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t)); }
    return null;
  }
  // displacement from time t0 to t1 by trapezoids on the segments
  function displacementBetween(pts, t0, t1) {
    if (!fin(t0) || !fin(t1) || t0 > t1 || t0 < pts[0].t || t1 > pts[pts.length - 1].t) return null;
    var cut = [{ t: t0, v: velocityAt(pts, t0) }];
    pts.forEach(function (p) { if (p.t > t0 && p.t < t1) cut.push(p); });
    cut.push({ t: t1, v: velocityAt(pts, t1) });
    var d = 0; for (var i = 1; i < cut.length; i++) d += (cut[i - 1].v + cut[i].v) / 2 * (cut[i].t - cut[i - 1].t);
    return clean(d);
  }
  // position-time points from the velocity graph, starting at x0
  function positions(pts, x0) {
    var out = [{ t: pts[0].t, x: x0 }], x = x0;
    for (var i = 1; i < pts.length; i++) { x += (pts[i - 1].v + pts[i].v) / 2 * (pts[i].t - pts[i - 1].t); out.push({ t: pts[i].t, x: clean(x) }); }
    return out;
  }
  function text(kind) { return kind; }
  return { parse: parse, analyse: analyse, velocityAt: velocityAt, displacementBetween: displacementBetween, positions: positions, text: text };
});
