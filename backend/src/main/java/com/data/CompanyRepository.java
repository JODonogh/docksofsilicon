package com.data;

import org.springframework.data.jpa.repository.JpaRepository;

import com.domain.Company.Company;

import java.util.UUID;

public interface CompanyRepository extends JpaRepository<Company, UUID> {
}
