package com.docksofsilicon.engine;

import com.docksofsilicon.engine.PriceStudy.Market;
import com.docksofsilicon.engine.PriceStudy.Observation;

import java.util.Comparator;
import java.util.List;

import static com.docksofsilicon.engine.PriceStudy.PRICES;

/** Price decisions use evidence or one supplied forecast. Only the observer selects the real market. */
public class PriceAgent {
    public record Choice(int price, long expected) {}
    public record Model(String id, int weight, List<Long> cash) {}
    public record Plan(Choice best, List<Choice> options, List<Model> models) {}
    public record Forecast(List<Integer> units, Choice best, int sold, long receipts, boolean tie) {}

    public static Plan plan(PriceStudy study, List<Observation> evidence, int stockPrior) {
        if (stockPrior < 1 || stockPrior > 99) {
            throw new IllegalArgumentException("Initial probability must be between 1 and 99");
        }
        List<Market> compatible = study.markets().stream()
                .filter(market -> matches(market, evidence)).toList();
        if (compatible.isEmpty()) {
            throw new IllegalArgumentException("Neither market fits the sales history");
        }

        List<Model> models = compatible.stream().map(market -> {
            int prior = market.id().equals("limited-stock") ? stockPrior : 100 - stockPrior;
            int weight = compatible.size() == 1 ? 100 : prior;
            return new Model(market.id(), weight, market.trials().stream()
                    .map(PriceStudy.Sale::closingCash).toList());
        }).toList();

        List<Choice> options = PRICES.stream().map(price -> {
            long weighted = models.stream()
                    .mapToLong(model -> model.weight * model.cash.get(PRICES.indexOf(price))).sum();
            // The six trial balances are multiples of €100, so whole percentages divide exactly.
            return new Choice(price, weighted / 100);
        }).toList();
        return new Plan(best(options), options, models);
    }

    private static boolean matches(Market market, List<Observation> evidence) {
        // A signal, when enabled, is supplied for the whole history.
        boolean signal = evidence.stream().anyMatch(row -> row.soldOut() != null);
        return market.observe(signal).equals(evidence);
    }

    public static Forecast forecast(PriceStudy study, List<Integer> units) {
        if (units.size() != PRICES.size() ||
                units.stream().anyMatch(n -> n == null || n < 0 || n > PriceStudy.BASE_QUANTITY)) {
            throw new IllegalArgumentException("Supply three estimates from 0 to 1,000");
        }
        List<Choice> options = PRICES.stream().map(price -> {
            int sold = units.get(PRICES.indexOf(price));
            long expectedCash = study.openingCash() + (long) price * sold - study.dailyCosts();
            return new Choice(price, expectedCash);
        }).toList();
        Choice best = best(options);
        int sold = units.get(PRICES.indexOf(best.price));
        boolean tie = options.stream().filter(choice -> choice.expected == best.expected).count() > 1;
        return new Forecast(List.copyOf(units), best, sold, (long) best.price * sold, tie);
    }

    private static Choice best(List<Choice> options) {
        return options.stream().min(Comparator.comparingLong(Choice::expected).reversed()
                .thenComparingInt(Choice::price)).orElseThrow();
    }
}
