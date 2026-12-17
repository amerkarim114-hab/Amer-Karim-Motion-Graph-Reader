<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or Day One</a>
</p>

---

# Amer Karim — Motion Graph Reader

Type the points of a velocity-time graph and read what the motion does: the acceleration on each
straight segment, the displacement and the distance travelled, the average velocity and speed, the
velocity at any moment, and a position-time table. Built for the Thanawiya kinematics chapter by
**Amer Karim**.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-Motion-Graph-Reader/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-Motion-Graph-Reader

## What it answers

| Panel | Question | How it is worked out |
|---|---|---|
| 1 | What does the graph do? | the slope of each straight segment is the acceleration; the area under each segment is its displacement |
| 1 | How far did it go? | displacement is the signed area; distance adds the areas on both sides of a turn, splitting a segment where the velocity passes through zero |
| 2 | Velocity at a moment | straight-line interpolation between the neighbouring points |
| 3 | Displacement between two times | trapezoids on the segments, cut at the two times |
| 4 | Position table | position at every point, adding each segment's area to the starting position |

## Run it in four languages

```bash
node cli.mjs read 0 0 4 8 10 8 12 0
python3 motion.py read 0 0 4 8 10 8 12 0
g++ -std=c++17 -O2 motion.cpp -o motion && ./motion read 0 0 4 8 10 8 12 0
java Motion.java read 0 0 4 8 10 8 12 0
```

Modes: `read <t v>...`, `accel <t v>...`, `at <time> <t v>...`, `between <from> <to> <t v>...`,
`pos <x0> <t v>...`. Points are pairs of time and velocity, at least two, with the times increasing.
Good lines start with `OK`; refused input starts with `ERROR` and the reason (`INVALID_INPUT`,
`OUT_OF_RANGE`, `BAD_RANGE`, `UNKNOWN_MODE`).

## Tests

```bash
npm test            # node --test: 9 tests against lib.js
python3 verify.py   # the stored fixtures in all four languages
```

The tests use the page's own default graph, 0 0 / 4 8 / 10 8 / 12 0, and check it against arithmetic
done by hand: segments of 2, 0 and −4 m/s², areas of 16, 48 and 8 m, so 72 m of displacement over
12 s at an average of 6 m/s; a velocity of 4 m/s at t = 2 s; and positions 0, 16, 64, 72. A graph
that turns around (0 4 to 2 −4) must give zero displacement but 4 m of distance.

## What it refuses instead of answering

- Fewer than two points, a line that is not two numbers, or times that do not increase.
- A time outside the graph, and a range whose start is after its end.

## Layout

```
index.html        the four panels
style.css         the styling
app.mjs           reads the fields, calls lib.js, prints the numbers
lib.js            the physics (browser global MotionLib, or require in Node)
cli.mjs           the same physics from a terminal
motion.py         Python version
motion.cpp        C++ version
Motion.java       Java version
cases.json        the shared fixtures
verify.py         runs the fixtures in four languages
motion.test.mjs   the node:test suite
```

## Limits

- Straight lines between the points you type; it does not smooth or curve-fit a real trace.
- One object along one line, so velocity can be negative but the motion never leaves that line.
- The page rounds to 4 decimals; the CLI prints full precision.

By Amer Karim.
