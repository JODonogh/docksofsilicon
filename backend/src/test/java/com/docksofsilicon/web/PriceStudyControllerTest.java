package com.docksofsilicon.web;

import org.junit.jupiter.api.Test;
import org.skyscreamer.jsonassert.JSONAssert;
import org.skyscreamer.jsonassert.JSONCompareMode;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.context.ActiveProfiles;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("study")
class PriceStudyControllerTest {

    @Test
    void returnsBothHistoriesAndIndependentTrialsWithoutADatabase(@LocalServerPort int port) throws Exception {
        // Given the same contract fixture used by the frontend tests
        String expected = new ClassPathResource("price-study.json").getContentAsString(StandardCharsets.UTF_8);
        URI endpoint = URI.create("http://127.0.0.1:" + port + "/api/studies/price");
        HttpRequest request = HttpRequest.newBuilder(endpoint).GET().build();

        // When
        try (HttpClient client = HttpClient.newHttpClient()) {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());

            // Then
            assertEquals(200, response.statusCode());
            JSONAssert.assertEquals(expected, response.body(), JSONCompareMode.STRICT);
        }
    }
}
