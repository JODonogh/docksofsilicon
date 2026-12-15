package com.docksofsilicon.engine;

import com.docksofsilicon.domain.company.SolvencyState;
import com.docksofsilicon.engine.model.CompanyState;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public class CompanyCalculator {

    private static final double PRODUCT_VALUE_LOSS_SENSITIVITY = 0.5;

    private static final BigDecimal HIGH_PROFIT_PER_EMPLOYEE_THRESHOLD = new BigDecimal("500000.00");
    private static final BigDecimal HIGH_SALES_THRESHOLD = new BigDecimal("5000000.00");
    private static final BigDecimal HIGH_PROFIT_THRESHOLD = new BigDecimal("2000000.00");

    public record ProductValueLossResult(BigDecimal productValue, long quantityDemanded) {}

    /**
     * Calculates the monetary value and quantity demanded after a loss.
     */
    public static ProductValueLossResult applyProductValueLoss(
            BigDecimal originalProductValue, long originalQuantityDemanded, int lossPercentage
    ) {
        return applyProductValueLoss(
                originalProductValue, originalQuantityDemanded, lossPercentage, PRODUCT_VALUE_LOSS_SENSITIVITY);
    }

    static ProductValueLossResult applyProductValueLoss(
            BigDecimal originalProductValue, long originalQuantityDemanded, int lossPercentage, double sensitivity
    ) {
        if (lossPercentage < 0 || lossPercentage > 100) {
            throw new IllegalArgumentException("Loss percentage must be between 0 and 100");
        }
        if (!Double.isFinite(sensitivity) || sensitivity < 0) {
            throw new IllegalArgumentException("Sensitivity must be finite and non-negative");
        }
        if (originalProductValue == null) {
            return new ProductValueLossResult(null, originalQuantityDemanded);
        }

        // Convert the percentage into the fraction lost, so 20% becomes 0.20.
        double lossRatio = lossPercentage / 100.0;
        // Subtract the loss from the full value to get the fraction of value left.
        double retainedValueRatio = 1.0 - lossRatio;
        // Scale the loss by sensitivity to find the fraction of quantity left.
        double retainedQuantityRatio = 1.0 - sensitivity * lossRatio;

        // Apply the retained fraction to the original monetary value.
        BigDecimal newProductValue = lossPercentage == 0
                ? originalProductValue
                : originalProductValue.multiply(BigDecimal.valueOf(retainedValueRatio));

        // Quantity stays at zero if the product is worthless or the quantity multiplier is non-positive.
        long newQuantityDemanded = 0;
        if (newProductValue.compareTo(BigDecimal.ZERO) != 0 && retainedQuantityRatio > 0) {
            // Scale the original quantity, floor it at zero, and round to whole units.
            newQuantityDemanded = BigDecimal.valueOf(originalQuantityDemanded)
                    .multiply(BigDecimal.valueOf(retainedQuantityRatio))
                    .max(BigDecimal.ZERO)
                    .setScale(0, RoundingMode.HALF_UP)
                    .longValueExact();
        }

        return new ProductValueLossResult(newProductValue, newQuantityDemanded);
    }

    /**
     * Pro-business / high-performance tax adjustment: strong sales & profits lower effective tax burden.
     */
    public static void applyTaxRules(CompanyState company) {
        if (company == null) {
            return;
        }
        BigDecimal sales = zeroIfNull(company.getSales());
        BigDecimal profit = zeroIfNull(company.getPreTaxProfit());
        BigDecimal baseRate = company.getEffectiveTaxRate() != null
                ? company.getEffectiveTaxRate()
                : new BigDecimal("0.2000");

        if (sales.compareTo(HIGH_SALES_THRESHOLD) >= 0 && profit.compareTo(HIGH_PROFIT_THRESHOLD) >= 0) {
            company.setEffectiveTaxRate(baseRate.min(new BigDecimal("0.1250")));
        }
    }

    /**
     * Power connectors scale AI inference capacity; lacking connectors triggers relocation threats
     * toward hubs like the Nordics, Netherlands, or Frankfurt.
     */
    public static void evaluatePowerAndInference(CompanyState company, List<String> alternativeHubs) {
        if (company == null) {
            return;
        }
        int connectors = Math.max(0, company.getPowerConnectors());
        BigDecimal powerMw = zeroIfNull(company.getAllocatedPowerMw());

        // Inference scales with available power and connector count
        BigDecimal connectorFactor = BigDecimal.valueOf(Math.max(1, connectors));
        BigDecimal inference = powerMw.multiply(connectorFactor).multiply(new BigDecimal("10.0"))
                .setScale(2, RoundingMode.HALF_UP);
        company.setInferenceCapacity(inference);

        // If running heavy power without enough connectors, threaten relocation
        if (powerMw.compareTo(new BigDecimal("25.0000")) >= 0 && connectors < 2) {
            String target = (alternativeHubs != null && !alternativeHubs.isEmpty())
                    ? alternativeHubs.get(0)
                    : "NORDICS";
            company.setRelocationThreatTarget(target);
        } else {
            company.setRelocationThreatTarget(null);
        }
    }

    /**
     * High pre-tax profit per employee can spark workforce dissatisfaction and EU scrutiny.
     */
    public static void evaluateProfitPerEmployeePressure(CompanyState company) {
        if (company == null || company.getHeadcount() <= 0) {
            return;
        }
        BigDecimal profitPerEmployee = zeroIfNull(company.getPreTaxProfit())
                .divide(BigDecimal.valueOf(company.getHeadcount()), 2, RoundingMode.HALF_UP);

        if (profitPerEmployee.compareTo(HIGH_PROFIT_PER_EMPLOYEE_THRESHOLD) > 0) {
            company.setWorkerDissatisfaction(clamp0To100(company.getWorkerDissatisfaction() + 8));
            company.setEuInvestigationFlagged(true);
        }
    }

    /**
     * Opportunity cost between Innovation Initiatives and Performance Engine:
     * - Innovation above Performance Engine -> higher opportunity cost & client churn risk
     * - Performance Engine only -> product quality/novelty stagnates over time
     */
    public static void evaluateInnovationVsPerformance(CompanyState company) {
        if (company == null) {
            return;
        }
        BigDecimal innovation = zeroIfNull(company.getInnovationBudget());
        BigDecimal performance = zeroIfNull(company.getPerformanceEngineBudget());

        BigDecimal diff = innovation.subtract(performance);
        company.setOpportunityCost(diff.abs().setScale(2, RoundingMode.HALF_UP));

        if (diff.compareTo(BigDecimal.ZERO) > 0) {
            // Innovation draws resources away from core performance engine -> client churn pressure
            long churn = diff.multiply(new BigDecimal("0.01")).longValue();
            company.setCustomerCount(Math.max(0L, company.getCustomerCount() - churn));
        } else if (innovation.compareTo(BigDecimal.ZERO) == 0 && performance.compareTo(BigDecimal.ZERO) > 0) {
            // Pure performance focus without innovation -> slight long-term appeal drag
            company.setInvestorSentiment(zeroIfNull(company.getInvestorSentiment()).subtract(new BigDecimal("0.05")));
        }
    }

    /**
     * Updates solvency state and stock price from cash, debt, growth, burn, and investor sentiment.
     */
    public static void updateSolvencyAndStock(CompanyState company) {
        if (company == null) {
            return;
        }
        BigDecimal cash = zeroIfNull(company.getCash());
        BigDecimal debt = zeroIfNull(company.getDebt());
        BigDecimal creditLimit = zeroIfNull(company.getCreditLimit());
        BigDecimal growth = zeroIfNull(company.getGrowthRate());
        BigDecimal burn = zeroIfNull(company.getBurnRate());

        if (cash.compareTo(BigDecimal.ZERO) <= 0 && debt.compareTo(creditLimit) > 0 && burn.compareTo(BigDecimal.ZERO) > 0) {
            company.setSolvencyState(SolvencyState.COLLAPSING);
        } else if (cash.compareTo(BigDecimal.ZERO) < 0 && growth.compareTo(BigDecimal.ZERO) < 0 && burn.compareTo(BigDecimal.ZERO) > 0) {
            company.setSolvencyState(SolvencyState.DECLINING);
        } else if (cash.compareTo(BigDecimal.ZERO) >= 0 && debt.compareTo(BigDecimal.ZERO) >= 0 && growth.compareTo(BigDecimal.ZERO) > 0) {
            company.setSolvencyState(SolvencyState.GROWING);
        } else {
            company.setSolvencyState(SolvencyState.STALLING);
        }

        // Stock price responds to investor sentiment (buy pressure vs. sell/avoidance pressure)
        BigDecimal stockPrice = zeroIfNull(company.getStockPrice());
        BigDecimal sentiment = zeroIfNull(company.getInvestorSentiment());
        if (stockPrice.compareTo(BigDecimal.ZERO) > 0 && sentiment.compareTo(BigDecimal.ZERO) != 0) {
            BigDecimal adjusted = stockPrice.multiply(BigDecimal.ONE.add(sentiment))
                    .max(new BigDecimal("0.01"))
                    .setScale(2, RoundingMode.HALF_UP);
            company.setStockPrice(adjusted);
        }
    }

    private static BigDecimal zeroIfNull(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    private static int clamp0To100(int value) {
        return Math.max(0, Math.min(100, value));
    }
}