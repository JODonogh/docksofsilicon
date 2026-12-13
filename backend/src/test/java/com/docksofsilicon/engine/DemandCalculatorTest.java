package com.docksofsilicon.engine;

import com.docksofsilicon.engine.model.ProductState;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DemandCalculatorTest {

    @ParameterizedTest
    @CsvSource({"110, 950", "90, 1050", "100, 1000", "400, 0", "0, 1500", "100.1, 1000"})
    void adjustsQuantityDemandedForPriceChange(String newPrice, long expectedQuantity) {
        ProductState product = givenProduct("100", 1000);

        DemandCalculator.applyPriceEffect(product, new BigDecimal(newPrice));

        assertEquals(expectedQuantity, product.getQuantityDemanded());
        assertEquals(new BigDecimal("100"), product.getUnitPrice());
    }

    @ParameterizedTest
    @CsvSource({"-100, 110", "100, -90", "0, 100"})
    void rejectsInvalidPriceWithoutChangingProduct(String originalPrice, String newPrice) {
        ProductState product = givenProduct(originalPrice, 1000);

        assertThrows(IllegalArgumentException.class,
                () -> DemandCalculator.applyPriceEffect(product, new BigDecimal(newPrice)));

        assertEquals(givenProduct(originalPrice, 1000), product);
    }

    private static ProductState givenProduct(String price, long quantityDemanded) {
        return ProductState.builder()
                .unitPrice(new BigDecimal(price))
                .quantityDemanded(quantityDemanded)
                .build();
    }
}
