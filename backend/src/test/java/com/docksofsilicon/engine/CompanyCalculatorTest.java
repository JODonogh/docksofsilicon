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
    void appliesValueLossWithDefaultSensitivity(int percentage, String expectedProductValue, long quantity) {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, percentage);

        assertProductState(product, expectedProductValue, quantity);
        assertEquals(new BigDecimal("125"), product.getUnitPrice());
    }

    @ParameterizedTest
    @CsvSource({"0.0, 1000", "0.5, 900", "1.0, 800", "2.0, 600"})
    void appliesSensitivityToQuantityDemanded(double sensitivity, long quantity) {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, product.getProductValue(), 20, sensitivity);

        assertProductState(product, "80", quantity);
    }

    @Test
    void completeLossForcesZeroQuantityAtZeroSensitivity() {
        ProductState product = givenProduct();

        CompanyCalculator.applyProductValueLoss(product, product.getProductValue(), 100, 0.0);

        assertProductState(product, "0", 0);
    }

    @Test
    void clampsQuantityAtZeroWhileProductStillHasValue() {
        // Given
        ProductState product = ProductState.builder()
                .productValue(new BigDecimal("100"))
                .unitPrice(new BigDecimal("125"))
                .quantityDemanded(1_000)
                .build();
        int lossPercentage = 75;
        double sensitivity = 2.0;

        // When
        CompanyCalculator.applyProductValueLoss(
                product, product.getProductValue(), lossPercentage, sensitivity);

        // Then
        assertEquals(0, new BigDecimal("25").compareTo(product.getProductValue()),
                "Product value should be €25");
        assertEquals(new BigDecimal("125"), product.getUnitPrice());
        assertEquals(0L, product.getQuantityDemanded(),
                "Quantity demanded should be floored at zero");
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
                () -> CompanyCalculator.applyProductValueLoss(product, product.getProductValue(), 20, sensitivity));

        assertEquals(givenProduct(), product);
    }

    private static ProductState givenProduct() {
        return ProductState.builder()
                .productValue(new BigDecimal("100"))
                .unitPrice(new BigDecimal("125"))
                .quantityDemanded(1000)
                .build();
    }

    private static void assertProductState(ProductState product, String expectedProductValue, long quantity) {
        assertEquals(0, new BigDecimal(expectedProductValue).compareTo(product.getProductValue()));
        assertEquals(quantity, product.getQuantityDemanded());
    }
}
