package com.engine.model;

import com.domain.PaymentModel;
import com.domain.ProductLifecycleState;
import com.domain.ProductQualityType;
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