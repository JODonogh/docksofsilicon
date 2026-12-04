package com.docksofsilicon.data.repository;

import com.docksofsilicon.data.entity.CompanyProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CompanyProductRepository extends JpaRepository<CompanyProduct, UUID> {
    List<CompanyProduct> findByCompanyId(UUID companyId);
}
