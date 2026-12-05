package com.docksofsilicon.engine.calculator;

import com.docksofsilicon.data.entity.ProductQualityType;
import com.docksofsilicon.engine.model.ProductState;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class DemandCalculator {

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

        ProductQualityType quality = product.getQualityType() != null
                ? product.getQualityType()
                : ProductQualityType.NORMAL;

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
