package com.docksofsilicon.engine;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DemandCalculatorTest {

    @ParameterizedTest
    @CsvSource({"110, 950", "90, 1050", "100, 1000", "400, 0", "0, 1500", "100.1, 1000"})
    void adjustsQuantityDemandedForPriceChange(String proposedPrice, long expectedQuantityDemanded) {
        // Given
        BigDecimal originalPrice = new BigDecimal("100");
        BigDecimal newPrice = new BigDecimal(proposedPrice);
        long originalQuantityDemanded = 1_000;

        // When
        long newQuantityDemanded = DemandCalculator.applyPriceEffect(
                originalPrice, newPrice, originalQuantityDemanded);

        // Then
        assertEquals(expectedQuantityDemanded, newQuantityDemanded);
    }

    @ParameterizedTest
    @CsvSource({"-100, 110", "100, -90", "0, 100"})
    void rejectsInvalidPrice(String originalPriceInput, String newPriceInput) {
        // Given
        BigDecimal originalPrice = new BigDecimal(originalPriceInput);
        BigDecimal newPrice = new BigDecimal(newPriceInput);
        long originalQuantityDemanded = 1_000;

        // When and Then
        assertThrows(IllegalArgumentException.class,
                () -> DemandCalculator.applyPriceEffect(originalPrice, newPrice, originalQuantityDemanded));
    }
}
