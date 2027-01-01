package com.docksofsilicon.engine;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import static com.docksofsilicon.engine.PriceStudy.BASE_QUANTITY;
import static com.docksofsilicon.engine.PriceStudy.PRICES;

/** One notation per edit. A sketch supplies the previous estimates and a stroke in unit-square coordinates. */
public record ForecastInput(String write, String code, List<BigDecimal> units, List<Point> stroke) {
    public record Point(Double x, Double y) {
        public Point {
            if (x == null || y == null || !Double.isFinite(x) || !Double.isFinite(y)) {
                throw new IllegalArgumentException("Invalid pointer coordinates");
            }
        }
    }

    private static final Pattern SAME = Pattern.compile(
            "(?i)(?:I expect\\s+)?(\\d+) units at (?:each|every) price\\.?");
    private static final Pattern SENTENCE = Pattern.compile(
            "(?i)(?:I expect\\s+|Sell\\s+)?(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+)(\\d+)(?:\\s+units)?\\.?");
    private static final Pattern CONSTANT = Pattern.compile("sold\\s*=\\s*(\\d+);?");
    private static final Pattern LIST = Pattern.compile(
            "sold\\s*=\\s*\\[\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)\\s*];?");
    private static final Pattern LINE = Pattern.compile("sold\\s*=\\s*(\\d+)\\s*([+-])\\s*(\\d+)\\s*\\*\\s*price;?");

    public List<Integer> estimates() {
        if (units != null) {
            if (write != null || code != null || units.size() != PRICES.size() || units.stream().anyMatch(n -> n == null)) {
                throw new IllegalArgumentException("Invalid sales estimates");
            }
            List<Integer> values = units.stream().map(BigDecimal::intValueExact).toList();
            return stroke == null ? values : sample(values);
        }
        if (stroke != null || (write == null) == (code == null)) {
            throw new IllegalArgumentException("Use one forecast format");
        }
        String text = (code == null ? write : code).trim();
        if (text.length() > 256) throw new IllegalArgumentException("Forecast too long");

        var constant = (code == null ? SAME : CONSTANT).matcher(text);
        if (constant.matches()) {
            int value = Integer.parseInt(constant.group(1));
            return PRICES.stream().map(price -> value).toList();
        }
        var list = (code == null ? SENTENCE : LIST).matcher(text);
        if (list.matches()) {
            return List.of(Integer.parseInt(list.group(1)), Integer.parseInt(list.group(2)),
                    Integer.parseInt(list.group(3)));
        }
        var rule = LINE.matcher(text);
        if (code != null && rule.matches()) {
            int intercept = Integer.parseInt(rule.group(1));
            long slope = Long.parseLong(rule.group(2) + rule.group(3));
            return PRICES.stream().map(price -> Math.toIntExact(
                    Math.addExact(intercept, Math.multiplyExact(slope, price)))).toList();
        }
        throw new IllegalArgumentException("Unknown forecast format");
    }

    // Sample sparse pointer events in either direction. A tap affects only the nearest column.
    private List<Integer> sample(List<Integer> previous) {
        if (stroke.isEmpty() || stroke.size() > 4096 || stroke.stream().anyMatch(p -> p == null)) {
            throw new IllegalArgumentException("Invalid stroke");
        }
        var next = new ArrayList<>(previous);
        int last = PRICES.size() - 1;
        for (int i = 0; i <= last; i++) {
            double x = (double) i / last;
            double distance = 0.5 / last;
            Point from = stroke.getFirst();
            for (Point to : stroke) {
                boolean crosses = (from.x - x) * (to.x - x) < 0;
                double gap = crosses ? 0 : Math.abs(to.x - x);
                if (gap <= distance && (crosses || Math.round(to.x * last) == i)) {
                    double y = crosses ? from.y + (to.y - from.y) * (x - from.x) / (to.x - from.x) : to.y;
                    next.set(i, 10 * (int) Math.round(Math.clamp(1 - y, 0, 1) * BASE_QUANTITY / 10));
                    distance = gap;
                }
                from = to;
            }
        }
        return next;
    }
}
