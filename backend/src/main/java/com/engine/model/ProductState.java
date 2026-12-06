package com.engine.model;

import com.domain.Company.PaymentModel;
import com.domain.Product.ProductLifecycleState;
import com.domain.Product.ProductQualityType;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class ProductState {
    private UUID productId;
    private String name;
    private boolean ai;
    private ProductLifecycleState lifecycleState;
    private PaymentModel paymentModel;
    private ProductQualityType qualityType;
    private int valueScore;
    private BigDecimal unitCost;
    private BigDecimal unitPrice;
    private long quantityDemanded;
}