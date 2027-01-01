package com.docksofsilicon.web;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("study")
class PriceStudyControllerTest {
    @LocalServerPort int port;
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Test
    void opensThePausedStudyWithoutADatabase() throws Exception {
        // Given
        var request = endpoint().GET().build();

        // When
        JsonNode view = send(request, 200);

        // Then
        assertEquals(200, view.at("/observer/last/unfilled").asInt());
        assertEquals(100, view.at("/observer/salesOnly").asInt());
        assertEquals(140, view.at("/observer/withStock").asInt());
        assertTrue(view.at("/forecast/tie").asBoolean());
    }

    @Test
    void agentReceivesTheSameEvidenceUntilTheStockSignalIsEnabled() throws Exception {
        // Given
        String limited = """
                {"agentView":true,"market":"limited-stock"}
                """;
        String sensitive = """
                {"agentView":true,"market":"price-sensitive"}
                """;

        // When
        var view = send(post(limited), 200);
        var other = send(post(sensitive), 200);
        var informed = send(post("""
                {"agentView":true,"stockSignal":true}
                """), 200);

        // Then
        assertEquals(view, other);
        assertTrue(view.path("observer").isNull());
        assertTrue(view.at("/agent/models").isEmpty());
        assertTrue(view.at("/history/1/requested").isMissingNode());
        assertTrue(view.at("/history/1/soldOut").isNull());
        assertEquals(100, view.at("/agent/best/price").asInt());
        assertTrue(informed.at("/history/1/soldOut").asBoolean());
        assertEquals(140, informed.at("/agent/best/price").asInt());
    }

    @Test
    void comparesRealCashInBothMarketsWhenOneSaleBreaksTheTie() throws Exception {
        // Given
        var edit = post("""
                {"pinned":{"write":"I expect 700, 700 and 600 units."},
                 "forecast":{"code":"sold = [700,700,601]"}}
                """);

        // When
        var view = send(edit, 200);

        // Then
        assertEquals(120, view.at("/observer/referencePrice").asInt());
        assertEquals(140, view.at("/forecast/best/price").asInt());
        assertEquals(84_140, view.at("/forecast/receipts").asInt());
        assertEquals(14_000, view.at("/observer/outcomes/0/change").asInt());
        assertEquals(-28_000, view.at("/observer/outcomes/1/change").asInt());
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"code\":\"sold = 1500 - 5 * price\"}",
            "{\"write\":\"1000,900,800\"}",
            "{\"units\":[0,0,0],\"stroke\":[{\"x\":1,\"y\":0.2},{\"x\":0,\"y\":0}]}"
    })
    void acceptsEquivalentForecasts(String forecast) throws Exception {
        // Given
        var request = post("{\"forecast\":" + forecast + "}");

        // When
        var view = send(request, 200);

        // Then
        assertEquals(JSON.valueToTree(List.of(1000, 900, 800)), view.at("/forecast/units"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"write\":\"I expect 700 units at each price.\"}",
            "{\"code\":\"sold = 700\"}",
            "{\"units\":[700,200,700],\"stroke\":[{\"x\":0.5,\"y\":0.301}]}"
    })
    void acceptsAConstantOrATapOnJustTheMiddleColumn(String forecast) throws Exception {
        // Given
        var request = post("{\"forecast\":" + forecast + "}");

        // When
        var view = send(request, 200);

        // Then
        assertEquals(JSON.valueToTree(List.of(700, 700, 700)), view.at("/forecast/units"));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"market\":\"unknown\"}", "{\"prior\":100}", "{\"prior\":1.5}",
            "{\"forecast\":{\"units\":[100,200,300],\"stroke\":[{}]}}",
            "{\"forecast\":{\"write\":\"invalid\"}}", "{\"forecast\":{\"code\":\"sold = alert(1)\"}}",
            "{\"forecast\":{\"code\":\"sold = 500 - 10 * price\"}}", "{\"forecast\":{\"units\":[1,null,3]}}",
            "{\"pinned\":{\"units\":[1,2,1001]}}", "{\"forecast\":{\"units\":[1,2,3.7]}}",
            "{\"forecast\":{\"write\":\"1,2,3\",\"code\":\"sold = 1\"}}"
    })
    void rejectsMalformedOrOutOfRangeEdits(String body) throws Exception {
        // Given
        var request = post(body);

        // When / Then
        send(request, 400);
    }

    private HttpRequest.Builder endpoint() {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/studies/price"));
    }

    private HttpRequest post(String json) {
        return endpoint().header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(json)).build();
    }

    private JsonNode send(HttpRequest request, int status) throws Exception {
        try (HttpClient client = HttpClient.newHttpClient()) {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            assertEquals(status, response.statusCode(), response.body());
            return JSON.readTree(response.body());
        }
    }
}
