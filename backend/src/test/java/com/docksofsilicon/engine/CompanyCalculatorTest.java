package com.docksofsilicon.engine;

import com.docksofsilicon.engine.model.ProductState;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CompanyCalculatorTest {

    @ParameterizedTest
    @CsvSource({"20, 80, 900", "0, 100, 1000", "100, 0, 0"})
    void appliesValueLossWithDefaultSensitivity(int percentage, String value, long quantity) {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, percentage);

        assertProductState(product, value, quantity);
        assertEquals(new BigDecimal("125"), product.getUnitPrice());
    }

    @ParameterizedTest
    @CsvSource({"0.0, 1000", "0.5, 900", "1.0, 800", "2.0, 600"})
    void appliesSensitivityToQuantityDemanded(double sensitivity, long quantity) {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, 20, sensitivity);

        assertProductState(product, "80", quantity);
    }

    @Test
    void completeLossForcesZeroQuantityAtZeroSensitivity() {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, 100, 0.0);

        assertProductState(product, "0", 0);
    }

    @Test
    void clampsQuantityAtZeroWhileProductStillHasValue() {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, 75, 2.0);

        assertProductState(product, "25", 0);
    }

    @ParameterizedTest
    @ValueSource(ints = {-1, 101})
    void rejectsInvalidPercentageWithoutChangingProduct(int percentage) {
        ProductState product = givenProduct();

        assertThrows(IllegalArgumentException.class,
                () -> CompanyCalculator.applyProductValueLoss(product, percentage));

        assertEquals(givenProduct(), product);
    }

    @ParameterizedTest
    @ValueSource(doubles = {-0.5, Double.NaN, Double.POSITIVE_INFINITY, Double.NEGATIVE_INFINITY})
    void rejectsInvalidSensitivityWithoutChangingProduct(double sensitivity) {
        ProductState product = givenProduct();

        assertThrows(IllegalArgumentException.class,
                () -> CompanyCalculator.applyProductValueLoss(product, 20, sensitivity));

        assertEquals(givenProduct(), product);
    }

    private static ProductState givenProduct() {
        return ProductState.builder()
                .productValue(new BigDecimal("100"))
                .unitPrice(new BigDecimal("125"))
                .quantityDemanded(1000)
                .build();
    }

    private static void assertProductState(ProductState product, String value, long quantity) {
        assertEquals(0, new BigDecimal(value).compareTo(product.getProductValue()));
        assertEquals(quantity, product.getQuantityDemanded());
    }
}
