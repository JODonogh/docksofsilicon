package com.docksofsilicon.engine;

import com.docksofsilicon.engine.PriceAgent.Forecast;
import com.docksofsilicon.engine.PriceAgent.Plan;
import com.docksofsilicon.engine.PriceStudy.Market;
import com.docksofsilicon.engine.PriceStudy.Observation;
import com.docksofsilicon.engine.PriceStudy.Sale;

import java.math.BigDecimal;
import java.util.List;

import static com.docksofsilicon.engine.PriceStudy.BASE_QUANTITY;
import static com.docksofsilicon.engine.PriceStudy.PRICES;

/** Recompute a paused study from its inputs. A pin is another input, never a trusted decision. */
public record PriceDecision(List<String> markets, List<Integer> prices, int limit, int prior,
                            long cash, long dailyCosts, List<Observation> history, Plan agent,
                            Forecast forecast, Forecast pinned, Reveal observer) {
    public record Input(String market, Boolean agentView, Boolean stockSignal, BigDecimal prior,
                        ForecastInput forecast, ForecastInput pinned) {}

    public record Reveal(String market, Sale last, List<Sale> trials, int salesOnly, int withStock,
                         int referencePrice, List<Outcome> outcomes) {}

    public record Outcome(String id, long agentCash, long previous, Sale sale, long change) {}

    public static PriceDecision evaluate(PriceStudy study, Input input) {
        Market market = input.market == null ? study.markets().getFirst() : study.market(input.market);
        int prior = input.prior == null ? 50 : input.prior.intValueExact();
        List<Observation> history = market.observe(Boolean.TRUE.equals(input.stockSignal));
        Plan plan = PriceAgent.plan(study, history, prior);
        Forecast forecast = PriceAgent.forecast(study, input.forecast == null
                ? List.of(700, 700, 600) : input.forecast.estimates());
        Forecast pinned = input.pinned == null ? null : PriceAgent.forecast(study, input.pinned.estimates());

        Reveal observer = null;
        if (Boolean.TRUE.equals(input.agentView)) {
            // Per-market balances would disclose the trials even without the observer panel.
            plan = new Plan(plan.best(), plan.options(), List.of());
        } else {
            int reference = pinned == null ? plan.best().price() : pinned.best().price();
            observer = new Reveal(market.id(), market.history().getLast(), market.trials(),
                    PriceAgent.plan(study, market.observe(false), prior).best().price(),
                    PriceAgent.plan(study, market.observe(true), prior).best().price(),
                    reference, compare(study, plan.best().price(), reference, forecast.best().price()));
        }

        return new PriceDecision(study.markets().stream().map(Market::id).toList(), PRICES,
                BASE_QUANTITY, prior, study.openingCash(), study.dailyCosts(), history, plan, forecast, pinned, observer);
    }

    private static List<Outcome> compare(PriceStudy study, int independent, int reference, int selected) {
        return study.markets().stream().map(market -> {
            long previous = market.trial(reference).closingCash();
            Sale sale = market.trial(selected);
            return new Outcome(market.id(), market.trial(independent).closingCash(), previous, sale,
                    sale.closingCash() - previous);
        }).toList();
    }
}
