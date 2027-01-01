package com.docksofsilicon.engine;

import java.math.BigDecimal;
import java.util.List;

/** One snapshot in whole euros. Both markets explain the same two days of sales. */
public record PriceStudy(long dailyCosts, List<Market> markets) {
    private static final long DAILY_COSTS = 92_000;
    private static final int BASE_PRICE = 100;
    public static final int BASE_QUANTITY = 1_000;
    public static final List<Integer> PRICES = List.of(100, 120, 140);

    public record Market(String id, List<Sale> history, List<Sale> trials) {
        public List<Observation> observe(boolean stockSignal) {
            return history.stream().map(sale -> new Observation(sale.day, sale.price, sale.sold,
                    sale.receipts, BASE_QUANTITY - sale.sold, stockSignal ? sale.soldOut : null)).toList();
        }

        public Sale trial(int price) {
            return trials.get(PRICES.indexOf(price));
        }
    }

    public record Observation(int day, int price, long sold, long receipts, long fewerSales, Boolean soldOut) {}

    public record Sale(int day, int price, long requested, long sold, boolean soldOut,
                       long receipts, long closingCash, long unfilled, long demandDrop) {}

    public Market market(String id) {
        return markets.stream().filter(market -> market.id.equals(id)).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown market"));
    }

    public long openingCash() {
        // The two histories have identical receipts.
        return markets.getFirst().history.getLast().closingCash;
    }

    public static PriceStudy simulate() {
        return new PriceStudy(DAILY_COSTS, List.of(
                market("limited-stock", new BigDecimal("0.5"), 700),
                market("price-sensitive", new BigDecimal("1.5"), 1_200)
        ));
    }

    private static Market market(String id, BigDecimal sensitivity, long dailyStockAfterDayOne) {
        long initialCash = 6_000;
        Sale first = sale(1, BASE_PRICE, sensitivity, 1_200, initialCash);
        Sale second = sale(2, 120, sensitivity, dailyStockAfterDayOne, first.closingCash());

        // Each alternative starts at the same close of day two, with fresh stock.
        List<Sale> trials = PRICES.stream()
                .map(price -> sale(3, price, sensitivity, dailyStockAfterDayOne, second.closingCash()))
                .toList();
        return new Market(id, List.of(first, second), trials);
    }

    private static Sale sale(int day, int price, BigDecimal sensitivity, long stock, long openingCash) {
        long requested = DemandCalculator.applyPriceEffect(
                BigDecimal.valueOf(BASE_PRICE), BigDecimal.valueOf(price), BASE_QUANTITY, sensitivity);
        long sold = Math.min(requested, stock);
        long receipts = price * sold;
        long closingCash = openingCash + receipts - DAILY_COSTS;
        return new Sale(day, price, requested, sold, sold == stock, receipts, closingCash,
                requested - sold, BASE_QUANTITY - requested);
    }
}
