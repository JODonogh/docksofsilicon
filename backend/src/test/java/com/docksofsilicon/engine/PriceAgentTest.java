package com.docksofsilicon.engine;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PriceAgentTest {
    private final PriceStudy study = PriceStudy.simulate();

    @Test
    void salesAloneCannotDistinguishTheMarkets() {
        // Given
        var limited = study.market("limited-stock").observe(false);
        var sensitive = study.market("price-sensitive").observe(false);
        int stockPrior = 50;

        // When
        var plan = PriceAgent.plan(study, limited, stockPrior);

        // Then
        assertEquals(limited, sensitive);
        assertNull(limited.getLast().soldOut());
        assertEquals(6_000, study.openingCash());
        assertEquals(List.of(-1_000L, -2_000L, -9_000L),
                plan.options().stream().map(PriceAgent.Choice::expected).toList());
        assertEquals(100, plan.best().price());
    }

    @ParameterizedTest
    @CsvSource({"limited-stock, 900, 800, 700, 12000", "price-sensitive, 700, 400, 400, -30000"})
    void trialsUseFreshStockAndTheSameOpeningCash(String id, int dayTwoRequests, int requests, int sold, int cash) {
        // Given
        var market = study.market(id);
        int price = 140;

        // When
        var trial = market.trial(price);

        // Then
        assertEquals(dayTwoRequests, market.history().getLast().requested());
        assertEquals(700, market.history().getLast().sold());
        assertEquals(-2_000, market.trial(120).closingCash());
        assertEquals(requests, trial.requested());
        assertEquals(sold, trial.sold());
        assertEquals(cash, trial.closingCash());
    }

    @ParameterizedTest
    @CsvSource({"limited-stock, true, 1, 140", "price-sensitive, true, 99, 100",
                "limited-stock, false, 1, 100", "price-sensitive, false, 99, 140"})
    void signalOverridesThePrior(String id, boolean signal, int prior, int expectedPrice) {
        // Given
        var observations = study.market(id).observe(signal);

        // When
        var plan = PriceAgent.plan(study, observations, prior);

        // Then
        assertEquals(expectedPrice, plan.best().price());
    }

    @ParameterizedTest
    @CsvSource({"600, 120, -2000, true", "601, 140, -1860, false", "700, 140, 12000, false"})
    void oneExtraSaleBreaksTheTie(int at140, int expectedPrice, int cash, boolean tie) {
        // Given
        var units = List.of(700, 700, at140);

        // When
        var forecast = PriceAgent.forecast(study, units);

        // Then
        assertEquals(expectedPrice, forecast.best().price());
        assertEquals(cash, forecast.best().expected());
        assertEquals(tie, forecast.tie());
    }
}
