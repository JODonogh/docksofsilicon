package com.docksofsilicon;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "com")
public class DocksOfSiliconApplication {
    public static void main(String[] args) {
        SpringApplication.run(DocksOfSiliconApplication.class, args);
    }
}
