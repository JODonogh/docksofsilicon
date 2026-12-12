package com.docksofsilicon.data;

import org.springframework.data.jpa.repository.JpaRepository;

import com.docksofsilicon.domain.company.CompanyProduct;

import java.util.List;
import java.util.UUID;

public interface CompanyProductRepository extends JpaRepository<CompanyProduct, UUID> {
    List<CompanyProduct> findByCompanyId(UUID companyId);
}
