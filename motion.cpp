// Motion from a velocity-time graph in C++, the same modes and formulas as lib.js.
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

constexpr double EPSILON = 1e-12;

struct InputError : std::runtime_error {
    explicit InputError(const std::string& code) : std::runtime_error(code) {}
};

struct Point {
    double t;
    double v;
};

double clean(double value) {
    return std::fabs(value) < EPSILON ? 0.0 : value;
}

std::vector<Point> pointsFrom(const std::vector<double>& values) {
    if (values.size() < 4 || values.size() % 2 != 0) throw InputError("INVALID_INPUT");
    std::vector<Point> points;
    for (std::size_t i = 0; i < values.size(); i += 2) points.push_back({values[i], values[i + 1]});
    for (std::size_t i = 1; i < points.size(); ++i) {
        if (!(points[i].t > points[i - 1].t)) throw InputError("INVALID_INPUT");
    }
    return points;
}

double segmentDistance(const Point& a, const Point& b) {
    const double dt = b.t - a.t;
    const double signedArea = (a.v + b.v) / 2 * dt;
    if (a.v * b.v >= 0) return std::fabs(signedArea);
    const double crossing = a.v / (a.v - b.v) * dt;
    return (std::fabs(a.v) * crossing + std::fabs(b.v) * (dt - crossing)) / 2;
}

double velocityAt(const std::vector<Point>& points, double t) {
    if (t < points.front().t || t > points.back().t) throw InputError("OUT_OF_RANGE");
    for (std::size_t i = 1; i < points.size(); ++i) {
        if (t <= points[i].t) {
            const Point& a = points[i - 1];
            const Point& b = points[i];
            return clean(a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t));
        }
    }
    return clean(points.back().v);
}

void checkRange(const std::vector<Point>& points, double start, double end) {
    if (start > end) throw InputError("BAD_RANGE");
    if (start < points.front().t || end > points.back().t) throw InputError("OUT_OF_RANGE");
}

std::vector<Point> cutAt(const std::vector<Point>& points, double start, double end) {
    std::vector<Point> cut{{start, velocityAt(points, start)}};
    for (const Point& point : points) {
        if (point.t > start && point.t < end) cut.push_back(point);
    }
    cut.push_back({end, velocityAt(points, end)});
    return cut;
}

double displacementBetween(const std::vector<Point>& points, double start, double end) {
    checkRange(points, start, end);
    const std::vector<Point> cut = cutAt(points, start, end);
    double area = 0;
    for (std::size_t i = 1; i < cut.size(); ++i) {
        area += (cut[i - 1].v + cut[i].v) / 2 * (cut[i].t - cut[i - 1].t);
    }
    return clean(area);
}

double distanceBetween(const std::vector<Point>& points, double start, double end) {
    checkRange(points, start, end);
    const std::vector<Point> cut = cutAt(points, start, end);
    double distance = 0;
    for (std::size_t i = 1; i < cut.size(); ++i) distance += segmentDistance(cut[i - 1], cut[i]);
    return clean(distance);
}

std::vector<double> calculate(const std::string& mode, const std::vector<double>& values) {
    if (mode == "read") {
        const std::vector<Point> points = pointsFrom(values);
        double displacement = 0;
        double distance = 0;
        double maxSpeed = 0;
        for (std::size_t i = 1; i < points.size(); ++i) {
            displacement += (points[i - 1].v + points[i].v) / 2 * (points[i].t - points[i - 1].t);
            distance += segmentDistance(points[i - 1], points[i]);
        }
        for (const Point& point : points) maxSpeed = std::max(maxSpeed, std::fabs(point.v));
        const double duration = points.back().t - points.front().t;
        return {duration, clean(displacement), clean(distance),
                clean(displacement / duration), clean(distance / duration), maxSpeed};
    }
    if (mode == "accel") {
        const std::vector<Point> points = pointsFrom(values);
        std::vector<double> out;
        for (std::size_t i = 1; i < points.size(); ++i) {
            out.push_back(clean((points[i].v - points[i - 1].v) / (points[i].t - points[i - 1].t)));
        }
        return out;
    }
    if (mode == "at") {
        if (values.size() < 3) throw InputError("INVALID_INPUT");
        const std::vector<double> rest(values.begin() + 1, values.end());
        const std::vector<Point> points = pointsFrom(rest);
        return {velocityAt(points, values[0]), displacementBetween(points, points.front().t, values[0])};
    }
    if (mode == "between") {
        if (values.size() < 4) throw InputError("INVALID_INPUT");
        const std::vector<double> rest(values.begin() + 2, values.end());
        const std::vector<Point> points = pointsFrom(rest);
        return {displacementBetween(points, values[0], values[1]),
                distanceBetween(points, values[0], values[1])};
    }
    if (mode == "pos") {
        if (values.size() < 3) throw InputError("INVALID_INPUT");
        const std::vector<double> rest(values.begin() + 1, values.end());
        const std::vector<Point> points = pointsFrom(rest);
        std::vector<double> out{clean(values[0])};
        double x = values[0];
        for (std::size_t i = 1; i < points.size(); ++i) {
            x += (points[i - 1].v + points[i].v) / 2 * (points[i].t - points[i - 1].t);
            out.push_back(clean(x));
        }
        return out;
    }
    throw InputError("UNKNOWN_MODE");
}

}  // namespace

int main() {
    std::cout << std::setprecision(17);
    std::string line;
    while (std::getline(std::cin, line)) {
        std::istringstream stream(line);
        std::string mode;
        if (!(stream >> mode)) continue;
        std::vector<double> values;
        std::string token;
        bool bad = false;
        while (stream >> token) {
            try {
                std::size_t used = 0;
                const double value = std::stod(token, &used);
                if (used != token.size()) bad = true;
                values.push_back(value);
            } catch (const std::exception&) {
                bad = true;
                values.push_back(std::nan(""));
            }
        }
        try {
            if (bad) throw InputError("INVALID_INPUT");
            for (double value : values) {
                if (!std::isfinite(value)) throw InputError("INVALID_INPUT");
            }
            const std::vector<double> out = calculate(mode, values);
            std::cout << "OK";
            for (double value : out) std::cout << ' ' << value;
            std::cout << '\n';
        } catch (const InputError& error) {
            std::cout << "ERROR " << error.what() << '\n';
        }
    }
    return 0;
}
