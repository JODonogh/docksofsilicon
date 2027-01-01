package com.docksofsilicon.web;

import com.docksofsilicon.engine.PriceStudy;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PriceStudyController {

    @GetMapping("/api/studies/price")
    public PriceStudy priceStudy() {
        return PriceStudy.simulate();
    }
}
