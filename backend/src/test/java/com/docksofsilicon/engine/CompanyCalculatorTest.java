package com.docksofsilicon.engine;

import com.docksofsilicon.engine.CompanyCalculator.ProductValueLossResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CompanyCalculatorTest {

    private static final BigDecimal ORIGINAL_PRODUCT_VALUE = new BigDecimal("100");
    private static final long ORIGINAL_QUANTITY_DEMANDED = 1_000;

    @ParameterizedTest
    @CsvSource({"20, 80, 900", "0, 100, 1000", "100, 0, 0"})
    void appliesValueLossWithDefaultSensitivity(int lossPercentage, String expectedProductValue, long quantity) {
        ProductValueLossResult result = CompanyCalculator.applyProductValueLoss(
                ORIGINAL_PRODUCT_VALUE, ORIGINAL_QUANTITY_DEMANDED, lossPercentage);

        assertResult(result, expectedProductValue, quantity);
    }

    @ParameterizedTest
    @CsvSource({"0.0, 1000", "0.5, 900", "1.0, 800", "2.0, 600"})
    void appliesSensitivityToQuantityDemanded(double sensitivity, long quantity) {
        ProductValueLossResult result = CompanyCalculator.applyProductValueLoss(
                ORIGINAL_PRODUCT_VALUE, ORIGINAL_QUANTITY_DEMANDED, 20, sensitivity);

        assertResult(result, "80", quantity);
    }

    @Test
    void completeLossForcesZeroQuantityAtZeroSensitivity() {
        ProductValueLossResult result = CompanyCalculator.applyProductValueLoss(
                ORIGINAL_PRODUCT_VALUE, ORIGINAL_QUANTITY_DEMANDED, 100, 0.0);

        assertResult(result, "0", 0);
    }

    @Test
    void clampsQuantityAtZeroWhileProductStillHasValue() {
        // Given
        BigDecimal originalProductValue = new BigDecimal("100");
        long originalQuantityDemanded = 1_000;
        int lossPercentage = 75;
        double sensitivity = 2.0;

        // When
        ProductValueLossResult result = CompanyCalculator.applyProductValueLoss(
                originalProductValue, originalQuantityDemanded, lossPercentage, sensitivity);

        // Then
        assertEquals(0, new BigDecimal("25").compareTo(result.productValue()),
                "Product value should be €25");
        assertEquals(0L, result.quantityDemanded(),
                "Quantity demanded should be floored at zero");
    }

    @ParameterizedTest
    @ValueSource(ints = {-1, 101})
    void rejectsInvalidPercentage(int lossPercentage) {
        assertThrows(IllegalArgumentException.class,
                () -> CompanyCalculator.applyProductValueLoss(
                        ORIGINAL_PRODUCT_VALUE, ORIGINAL_QUANTITY_DEMANDED, lossPercentage));
    }

    @ParameterizedTest
    @ValueSource(doubles = {-0.5, Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY})
    void rejectsInvalidSensitivity(double sensitivity) {
        assertThrows(IllegalArgumentException.class,
                () -> CompanyCalculator.applyProductValueLoss(
                        ORIGINAL_PRODUCT_VALUE, ORIGINAL_QUANTITY_DEMANDED, 20, sensitivity));
    }

    private static void assertResult(ProductValueLossResult result, String expectedProductValue, long quantity) {
        assertEquals(0, new BigDecimal(expectedProductValue).compareTo(result.productValue()));
        assertEquals(quantity, result.quantityDemanded());
    }
}
