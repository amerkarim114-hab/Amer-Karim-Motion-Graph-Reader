import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('./lib.js');

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `${actual} is not within ${tolerance} of ${expected}`);

const GRAPH = M.parse('0 0; 4 8; 10 8; 12 0');

test('the default graph speeds up, cruises, then stops', () => {
  const result = M.analyse(GRAPH);
  assert.equal(result.duration, 12);
  near(result.displacement, 72);
  near(result.distance, 72);
  near(result.averageVelocity, 6);
  near(result.averageSpeed, 6);
  near(result.maxSpeed, 8);
  assert.deepEqual(result.segments.map(segment => segment.kind),
    ['speeding up', 'constant velocity', 'slowing down']);
  assert.deepEqual(result.segments.map(segment => segment.acceleration), [2, 0, -4]);
});

test('the areas of the three segments add up to the whole', () => {
  assert.deepEqual(M.analyse(GRAPH).segments.map(segment => segment.displacement), [16, 48, 8]);
});

test('velocity between the points comes from the straight line', () => {
  near(M.velocityAt(GRAPH, 0), 0);
  near(M.velocityAt(GRAPH, 2), 4);
  near(M.velocityAt(GRAPH, 4), 8);
  near(M.velocityAt(GRAPH, 7), 8);
  near(M.velocityAt(GRAPH, 11), 4);
  near(M.velocityAt(GRAPH, 12), 0);
  assert.throws(() => M.velocityAt(GRAPH, -1), /OUT_OF_RANGE/);
  assert.throws(() => M.velocityAt(GRAPH, 12.5), /OUT_OF_RANGE/);
});

test('displacement between two times is the signed area', () => {
  near(M.displacementBetween(GRAPH, 0, 4), 16);
  near(M.displacementBetween(GRAPH, 4, 10), 48);
  near(M.displacementBetween(GRAPH, 10, 12), 8);
  // 2 to 4 s: (4 + 8)/2 * 2 = 12 m; 4 to 10 s: 8 * 6 = 48 m; 10 to 11 s: (8 + 4)/2 * 1 = 6 m
  near(M.displacementBetween(GRAPH, 2, 11), 66);
  assert.throws(() => M.displacementBetween(GRAPH, 11, 2), /BAD_RANGE/);
  assert.throws(() => M.displacementBetween(GRAPH, 0, 13), /OUT_OF_RANGE/);
});

test('a graph that turns around counts distance on both sides', () => {
  const turn = M.parse('0 4; 2 -4');
  const result = M.analyse(turn);
  near(result.displacement, 0);
  near(result.distance, 4, 1e-12);
  near(M.distanceBetween(turn, 0, 2), 4, 1e-12);
  near(M.displacementBetween(turn, 0, 2), 0, 1e-12);
});

test('the position table starts where you say and adds each area', () => {
  assert.deepEqual(M.positions(GRAPH, 0).map(point => point.x), [0, 16, 64, 72]);
  assert.deepEqual(M.positions(GRAPH, 10).map(point => point.x), [10, 26, 74, 82]);
  assert.deepEqual(M.positions(GRAPH, 0).map(point => point.t), [0, 4, 10, 12]);
});

test('the parser accepts commas, new lines and a minus sign', () => {
  assert.deepEqual(M.parse('0,0\n4,8\n10,8\n12,0').map(point => point.v), [0, 8, 8, 0]);
  assert.deepEqual(M.parse('0 0; 1 \u22122').map(point => point.v), [0, -2]);
});

test('a graph that is not a graph is refused', () => {
  assert.throws(() => M.parse('0 0'), /INVALID_INPUT/, 'one point is not a graph');
  assert.throws(() => M.parse('0 0; 0 5'), /INVALID_INPUT/, 'times must increase');
  assert.throws(() => M.parse('0 0; 4'), /INVALID_INPUT/, 'a line needs two numbers');
  assert.throws(() => M.parse('0 0; 4 fast'), /INVALID_INPUT/, 'a velocity must be a number');
  assert.throws(() => M.parse(''), /INVALID_INPUT/);
});

test('every mode returns the number of values the page prints', () => {
  assert.equal(M.calculate('read', [0, 0, 4, 8, 10, 8, 12, 0]).length, 6);
  assert.equal(M.calculate('accel', [0, 0, 4, 8, 10, 8, 12, 0]).length, 3);
  assert.equal(M.calculate('at', [2, 0, 0, 4, 8]).length, 2);
  assert.equal(M.calculate('between', [4, 12, 0, 0, 4, 8, 10, 8, 12, 0]).length, 2);
  assert.equal(M.calculate('pos', [0, 0, 0, 4, 8, 10, 8, 12, 0]).length, 4);
  assert.throws(() => M.calculate('nope', [0, 0, 1, 1]), /UNKNOWN_MODE/);
});
