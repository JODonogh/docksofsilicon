package com.docksofsilicon.data.repository;

import com.docksofsilicon.data.entity.CompanyLocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CompanyLocationRepository extends JpaRepository<CompanyLocation, UUID> {
    List<CompanyLocation> findByCompanyId(UUID companyId);
}
