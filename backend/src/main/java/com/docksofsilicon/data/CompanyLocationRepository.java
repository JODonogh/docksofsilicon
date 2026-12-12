package com.docksofsilicon.data;

import org.springframework.data.jpa.repository.JpaRepository;

import com.docksofsilicon.domain.company.CompanyLocation;

import java.util.List;
import java.util.UUID;

public interface CompanyLocationRepository extends JpaRepository<CompanyLocation, UUID> {
    List<CompanyLocation> findByCompanyId(UUID companyId);
}
