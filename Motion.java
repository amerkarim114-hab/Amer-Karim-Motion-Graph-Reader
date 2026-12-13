// Motion from a velocity-time graph in Java, the same modes and formulas as lib.js.
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

public final class Motion {

    private static final double EPSILON = 1e-12;

    private static final class InputError extends Exception {
        InputError(String code) {
            super(code);
        }
    }

    private static final class Point {
        final double t;
        final double v;

        Point(double t, double v) {
            this.t = t;
            this.v = v;
        }
    }

    private static double clean(double value) {
        return Math.abs(value) < EPSILON ? 0.0 : value;
    }

    private static List<Point> pointsFrom(double[] values) throws InputError {
        if (values.length < 4 || values.length % 2 != 0) {
            throw new InputError("INVALID_INPUT");
        }
        List<Point> points = new ArrayList<>();
        for (int i = 0; i < values.length; i += 2) {
            points.add(new Point(values[i], values[i + 1]));
        }
        for (int i = 1; i < points.size(); i++) {
            if (!(points.get(i).t > points.get(i - 1).t)) {
                throw new InputError("INVALID_INPUT");
            }
        }
        return points;
    }

    private static double segmentDistance(Point a, Point b) {
        double dt = b.t - a.t;
        double signedArea = (a.v + b.v) / 2 * dt;
        if (a.v * b.v >= 0) {
            return Math.abs(signedArea);
        }
        double crossing = a.v / (a.v - b.v) * dt;
        return (Math.abs(a.v) * crossing + Math.abs(b.v) * (dt - crossing)) / 2;
    }

    private static double velocityAt(List<Point> points, double t) throws InputError {
        if (t < points.get(0).t || t > points.get(points.size() - 1).t) {
            throw new InputError("OUT_OF_RANGE");
        }
        for (int i = 1; i < points.size(); i++) {
            if (t <= points.get(i).t) {
                Point a = points.get(i - 1);
                Point b = points.get(i);
                return clean(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t));
            }
        }
        return clean(points.get(points.size() - 1).v);
    }

    private static void checkRange(List<Point> points, double start, double end) throws InputError {
        if (start > end) {
            throw new InputError("BAD_RANGE");
        }
        if (start < points.get(0).t || end > points.get(points.size() - 1).t) {
            throw new InputError("OUT_OF_RANGE");
        }
    }

    private static List<Point> cutAt(List<Point> points, double start, double end) throws InputError {
        List<Point> cut = new ArrayList<>();
        cut.add(new Point(start, velocityAt(points, start)));
        for (Point point : points) {
            if (point.t > start && point.t < end) {
                cut.add(point);
            }
        }
        cut.add(new Point(end, velocityAt(points, end)));
        return cut;
    }

    private static double displacementBetween(List<Point> points, double start, double end) throws InputError {
        checkRange(points, start, end);
        List<Point> cut = cutAt(points, start, end);
        double area = 0;
        for (int i = 1; i < cut.size(); i++) {
            area += (cut.get(i - 1).v + cut.get(i).v) / 2 * (cut.get(i).t - cut.get(i - 1).t);
        }
        return clean(area);
    }

    private static double distanceBetween(List<Point> points, double start, double end) throws InputError {
        checkRange(points, start, end);
        List<Point> cut = cutAt(points, start, end);
        double distance = 0;
        for (int i = 1; i < cut.size(); i++) {
            distance += segmentDistance(cut.get(i - 1), cut.get(i));
        }
        return clean(distance);
    }

    private static double[] calculate(String mode, double[] values) throws InputError {
        if (mode.equals("read")) {
            List<Point> points = pointsFrom(values);
            double displacement = 0;
            double distance = 0;
            double maxSpeed = 0;
            for (int i = 1; i < points.size(); i++) {
                displacement += (points.get(i - 1).v + points.get(i).v) / 2 * (points.get(i).t - points.get(i - 1).t);
                distance += segmentDistance(points.get(i - 1), points.get(i));
            }
            for (Point point : points) {
                maxSpeed = Math.max(maxSpeed, Math.abs(point.v));
            }
            double duration = points.get(points.size() - 1).t - points.get(0).t;
            return new double[] {duration, clean(displacement), clean(distance),
                clean(displacement / duration), clean(distance / duration), maxSpeed};
        }
        if (mode.equals("accel")) {
            List<Point> points = pointsFrom(values);
            double[] out = new double[points.size() - 1];
            for (int i = 1; i < points.size(); i++) {
                out[i - 1] = clean((points.get(i).v - points.get(i - 1).v) / (points.get(i).t - points.get(i - 1).t));
            }
            return out;
        }
        if (mode.equals("at")) {
            if (values.length < 3) {
                throw new InputError("INVALID_INPUT");
            }
            double[] rest = new double[values.length - 1];
            System.arraycopy(values, 1, rest, 0, rest.length);
            List<Point> points = pointsFrom(rest);
            return new double[] {velocityAt(points, values[0]),
                displacementBetween(points, points.get(0).t, values[0])};
        }
        if (mode.equals("between")) {
            if (values.length < 4) {
                throw new InputError("INVALID_INPUT");
            }
            double[] rest = new double[values.length - 2];
            System.arraycopy(values, 2, rest, 0, rest.length);
            List<Point> points = pointsFrom(rest);
            return new double[] {displacementBetween(points, values[0], values[1]),
                distanceBetween(points, values[0], values[1])};
        }
        if (mode.equals("pos")) {
            if (values.length < 3) {
                throw new InputError("INVALID_INPUT");
            }
            double[] rest = new double[values.length - 1];
            System.arraycopy(values, 1, rest, 0, rest.length);
            List<Point> points = pointsFrom(rest);
            double[] out = new double[points.size()];
            out[0] = clean(values[0]);
            double x = values[0];
            for (int i = 1; i < points.size(); i++) {
                x += (points.get(i - 1).v + points.get(i).v) / 2 * (points.get(i).t - points.get(i - 1).t);
                out[i] = clean(x);
            }
            return out;
        }
        throw new InputError("UNKNOWN_MODE");
    }

    public static void main(String[] args) throws IOException {
        BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder output = new StringBuilder();
        String line;
        while ((line = reader.readLine()) != null) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            String[] parts = trimmed.split("\\s+");
            List<Double> values = new ArrayList<>();
            boolean bad = false;
            for (int i = 1; i < parts.length; i++) {
                try {
                    values.add(Double.parseDouble(parts[i]));
                } catch (NumberFormatException error) {
                    bad = true;
                    values.add(Double.NaN);
                }
            }
            try {
                if (bad) {
                    throw new InputError("INVALID_INPUT");
                }
                double[] numbers = new double[values.size()];
                for (int i = 0; i < numbers.length; i++) {
                    numbers[i] = values.get(i);
                    if (!Double.isFinite(numbers[i])) {
                        throw new InputError("INVALID_INPUT");
                    }
                }
                double[] results = calculate(parts[0], numbers);
                output.append("OK");
                for (double value : results) {
                    output.append(' ').append(Double.toString(value));
                }
                output.append('\n');
            } catch (InputError error) {
                output.append("ERROR ").append(error.getMessage()).append('\n');
            }
        }
        System.out.print(output);
    }
}
