package com.docksofsilicon.engine.model;

import com.docksofsilicon.data.entity.PaymentModel;
import com.docksofsilicon.data.entity.ProductLifecycleState;
import com.docksofsilicon.data.entity.ProductQualityType;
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
