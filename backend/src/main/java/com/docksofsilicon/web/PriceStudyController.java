package com.docksofsilicon.web;

import com.docksofsilicon.engine.PriceDecision;
import com.docksofsilicon.engine.PriceStudy;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/studies/price")
public class PriceStudyController {
    private final PriceStudy study = PriceStudy.simulate();

    @GetMapping
    public PriceDecision initial() {
        return decide(new PriceDecision.Input(null, false, false, null, null, null));
    }

    @PostMapping
    public PriceDecision decide(@RequestBody PriceDecision.Input input) {
        return PriceDecision.evaluate(study, input);
    }

    @ExceptionHandler({IllegalArgumentException.class, ArithmeticException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public void invalidInput() {}
}
