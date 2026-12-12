package com.docksofsilicon.engine.model;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

import com.docksofsilicon.domain.company.CompanyStage;
import com.docksofsilicon.domain.company.Honesty;
import com.docksofsilicon.domain.company.SolvencyState;

@Data
@Builder
public class CompanyState {
    private UUID companyId;
    private String name;
    private CompanyStage stage;
    private Honesty honesty;
    private SolvencyState solvencyState;
    private LegalState legalState;

    // Financials & Quarterly / Tax Metrics
    private BigDecimal cash;
    private BigDecimal debt;
    private BigDecimal creditLimit;
    private BigDecimal sales;
    private BigDecimal preTaxProfit;
    private BigDecimal effectiveTaxRate;     // e.g. 0.125 for 12.5%
    private BigDecimal growthRate;           // e.g. 0.08 for +8%
    private BigDecimal burnRate;             // cash burn per period

    // Workforce & Product Effort
    private int headcount;
    private int workerDissatisfaction;     // e.g. 0..100
    private long customerCount;
    private int partnerCount;
    private int partnerSatisfaction;       // e.g. 0..100
    private BigDecimal hoursPerUnit;         // hours per employee to make a product

    // Infrastructure, Inference & Data Flows
    private BigDecimal allocatedPowerMw;
    private BigDecimal allocatedFiberGbps;
    private int powerConnectors;
    private BigDecimal inferenceCapacity;
    private long apiRateLimit;
    private boolean subseaCableConnected;
    private boolean crossBorderDataAllowed;
    private String relocationThreatTarget;   // e.g. "NORDICS", "NETHERLANDS", "FRANKFURT", or null

    // Strategy, Opportunity Cost & Market Perception
    private BigDecimal innovationBudget;
    private BigDecimal performanceEngineBudget;
    private BigDecimal opportunityCost;
    private BigDecimal comparativeAdvantage;
    private BigDecimal stockPrice;
    private BigDecimal investorSentiment;    // negative = bearish, positive = bullish
    private boolean euInvestigationFlagged;
}