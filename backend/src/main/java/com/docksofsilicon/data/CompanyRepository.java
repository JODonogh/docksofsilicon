package com.docksofsilicon.data;

import org.springframework.data.jpa.repository.JpaRepository;

import com.docksofsilicon.domain.company.Company;

import java.util.UUID;

public interface CompanyRepository extends JpaRepository<Company, UUID> {
}
