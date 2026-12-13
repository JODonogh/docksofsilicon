package com.docksofsilicon.engine;

import com.docksofsilicon.domain.product.ProductDemandType;
import com.docksofsilicon.engine.model.ProductState;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class DemandCalculator {

    private static final BigDecimal PRICE_SENSITIVITY = new BigDecimal("0.5");

    /**
     * Adjusts quantity demanded for a proposed price using the product's current unit price.
     */
    public static void applyPriceEffect(ProductState product, BigDecimal newPrice) {
        if (product == null || product.getUnitPrice() == null || newPrice == null) {
            return;
        }

        BigDecimal originalPrice = product.getUnitPrice();
        if (originalPrice.signum() <= 0 || newPrice.signum() < 0) {
            throw new IllegalArgumentException("Original price must be positive and new price must be non-negative");
        }

        BigDecimal priceDifference = newPrice.subtract(originalPrice);
        // Keep the original price as the denominator so rounding happens only at the whole-unit result.
        BigDecimal multiplierNumerator = originalPrice.subtract(PRICE_SENSITIVITY.multiply(priceDifference))
                .max(BigDecimal.ZERO);
        BigDecimal newQuantityDemanded = BigDecimal.valueOf(product.getQuantityDemanded())
                .multiply(multiplierNumerator)
                .divide(originalPrice, 0, RoundingMode.HALF_UP)
                .max(BigDecimal.ZERO)
                .min(BigDecimal.valueOf(Long.MAX_VALUE));

        product.setQuantityDemanded(newQuantityDemanded.longValueExact());
    }

    /**
     * Adjusts demand based on percentage change in consumer/customer income.
     * - NORMAL goods: income up -> demand up; income down -> demand down
     * - INFERIOR goods: income up -> demand down; income down -> demand up
     *
     * @param product           product state to update
     * @param incomeChangeRatio e.g. 0.05 for +5% income, -0.05 for -5% income
     * @param incomeElasticity  positive sensitivity factor (e.g. 1.0)
     */
    public static void applyIncomeEffect(
            ProductState product,
            BigDecimal incomeChangeRatio,
            BigDecimal incomeElasticity
    ) {
        if (product == null || incomeChangeRatio == null || incomeElasticity == null) {
            return;
        }
        if (incomeChangeRatio.compareTo(BigDecimal.ZERO) == 0) {
            return;
        }

        ProductDemandType quality = product.getQualityType() != null
                ? product.getQualityType()
                : ProductDemandType.NORMAL;

        BigDecimal rawEffect = incomeChangeRatio.multiply(incomeElasticity);
        BigDecimal signedEffect = switch (quality) {
            case NORMAL -> rawEffect;
            case INFERIOR -> rawEffect.negate();
        };

        // Clamp multiplier above zero so demand never becomes negative
        BigDecimal multiplier = BigDecimal.ONE.add(signedEffect);
        if (multiplier.compareTo(BigDecimal.ZERO) < 0) {
            multiplier = BigDecimal.ZERO;
        }

        long updatedDemand = BigDecimal.valueOf(product.getQuantityDemanded())
                .multiply(multiplier)
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();

        product.setQuantityDemanded(Math.max(0L, updatedDemand));
    }
}