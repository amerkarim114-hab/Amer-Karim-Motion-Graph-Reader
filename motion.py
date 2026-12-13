"""Motion from a velocity-time graph in Python, the same modes and formulas as lib.js."""
import sys
from math import isfinite

EPSILON = 1e-12


def clean(value):
    return 0.0 if abs(value) < EPSILON else value


def points_from(values):
    if len(values) < 4 or len(values) % 2:
        raise ValueError('INVALID_INPUT')
    points = [(values[i], values[i + 1]) for i in range(0, len(values), 2)]
    for index in range(1, len(points)):
        if not points[index][0] > points[index - 1][0]:
            raise ValueError('INVALID_INPUT')
    return points


def segment_distance(a, b):
    dt = b[0] - a[0]
    signed = (a[1] + b[1]) / 2 * dt
    if a[1] * b[1] >= 0:
        return abs(signed)
    crossing = a[1] / (a[1] - b[1]) * dt
    return (abs(a[1]) * crossing + abs(b[1]) * (dt - crossing)) / 2


def segment_kind(a, b):
    acceleration = (b[1] - a[1]) / (b[0] - a[0])
    if abs(acceleration) < EPSILON:
        return 'at rest' if abs(a[1]) < EPSILON else 'constant velocity'
    if a[1] * b[1] < 0:
        return 'turns around'
    return 'speeding up' if abs(b[1]) > abs(a[1]) else 'slowing down'


def analyse(points):
    segments = []
    displacement = 0.0
    distance = 0.0
    for index in range(1, len(points)):
        a, b = points[index - 1], points[index]
        dt = b[0] - a[0]
        area = (a[1] + b[1]) / 2 * dt
        travelled = segment_distance(a, b)
        displacement += area
        distance += travelled
        segments.append({
            'from': a[0], 'to': b[0], 'kind': segment_kind(a, b),
            'acceleration': clean((b[1] - a[1]) / dt),
            'displacement': clean(area), 'distance': clean(travelled),
        })
    duration = points[-1][0] - points[0][0]
    return {
        'segments': segments,
        'displacement': clean(displacement),
        'distance': clean(distance),
        'duration': duration,
        'average_velocity': clean(displacement / duration),
        'average_speed': clean(distance / duration),
        'max_speed': max(abs(point[1]) for point in points),
    }


def velocity_at(points, t):
    if t < points[0][0] or t > points[-1][0]:
        raise ValueError('OUT_OF_RANGE')
    for index in range(1, len(points)):
        if t <= points[index][0]:
            a, b = points[index - 1], points[index]
            return clean(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]))
    return clean(points[-1][1])


def cut_at(points, start, end):
    cut = [(start, velocity_at(points, start))]
    cut.extend(point for point in points if start < point[0] < end)
    cut.append((end, velocity_at(points, end)))
    return cut


def check_range(points, start, end):
    if start > end:
        raise ValueError('BAD_RANGE')
    if start < points[0][0] or end > points[-1][0]:
        raise ValueError('OUT_OF_RANGE')


def displacement_between(points, start, end):
    check_range(points, start, end)
    cut = cut_at(points, start, end)
    area = 0.0
    for index in range(1, len(cut)):
        area += (cut[index - 1][1] + cut[index][1]) / 2 * (cut[index][0] - cut[index - 1][0])
    return clean(area)


def distance_between(points, start, end):
    check_range(points, start, end)
    cut = cut_at(points, start, end)
    return clean(sum(segment_distance(cut[i - 1], cut[i]) for i in range(1, len(cut))))


def positions(points, x0):
    out = [clean(x0)]
    x = x0
    for index in range(1, len(points)):
        x += (points[index - 1][1] + points[index][1]) / 2 * (points[index][0] - points[index - 1][0])
        out.append(clean(x))
    return out


def calculate(mode, values):
    if not all(isfinite(v) for v in values):
        raise ValueError('INVALID_INPUT')
    if mode == 'read':
        graph = analyse(points_from(values))
        return [graph['duration'], graph['displacement'], graph['distance'],
                graph['average_velocity'], graph['average_speed'], graph['max_speed']]
    if mode == 'accel':
        return [segment['acceleration'] for segment in analyse(points_from(values))['segments']]
    if mode == 'at':
        if len(values) < 3:
            raise ValueError('INVALID_INPUT')
        points = points_from(values[1:])
        return [velocity_at(points, values[0]), displacement_between(points, points[0][0], values[0])]
    if mode == 'between':
        if len(values) < 4:
            raise ValueError('INVALID_INPUT')
        points = points_from(values[2:])
        return [displacement_between(points, values[0], values[1]),
                distance_between(points, values[0], values[1])]
    if mode == 'pos':
        if len(values) < 3:
            raise ValueError('INVALID_INPUT')
        return positions(points_from(values[1:]), values[0])
    raise ValueError('UNKNOWN_MODE')


def main(lines):
    for line in lines:
        parts = line.split()
        if not parts:
            continue
        mode, tokens = parts[0], parts[1:]
        try:
            try:
                values = [float(token) for token in tokens]
            except ValueError:
                raise ValueError('INVALID_INPUT')
            print('OK', *[repr(v) for v in calculate(mode, values)])
        except ValueError as error:
            print('ERROR', error.args[0])


if __name__ == '__main__':
    main(sys.stdin.read().splitlines())
