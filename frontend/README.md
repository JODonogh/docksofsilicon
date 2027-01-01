# Docks of Silicon · Study 01

## Run the study

Use Node 24 and JDK 25. Check that `JAVA_HOME` points to the JDK if you have several installed. From the repository root, run

```sh
cd frontend
npm ci
npm run dev
```

Open the Local URL printed by Vite, normally [http://localhost:5173/](http://localhost:5173/). Stop any old dev server before restarting. The first run downloads Gradle and the Java dependencies. The study profile needs no database, Docker or model key.

The launcher reuses a working study API on port 8080 or starts the backend wrapper with the `study` profile, then starts Vite. Ctrl+C stops the processes it started. If you run Spring in an IDE, use `npm run dev:ui` for Vite alone. Set `STUDY_API_URL` to the backend origin before starting Vite to use a different host or port. In a deployed build, route `/api` to Spring on the same origin.

The price study also accepts `/?study=price`. The original thread illustration is at `/?study=thread`.

## Try one extra sale

1. **Day 02** shows two explanations for 700 sales. Switch markets in Observer. Switch to Agent view to see the same evidence in both. Give the agent the stock signal and compare its independent choice.
2. **Write**, **Code** and **Sketch** edit the same predicted sales at €100, €120 and €140. Try “I expect 700, 700 and 600 units.” or `sold = [700, 700, 600]`. Code also accepts a constant or a linear rule such as `sold = 1500 - 5 * price`. The parser accepts whole results from 0 to 1,000 and never executes input as JavaScript.
3. Draw across the plot or choose **Load tie**. **Pin forecast** keeps a blue reference and hides the outcomes. Try **+1 unit at €140**, or focus the last slider and press the right arrow. Strokes round to tens. Sliders move in ones.
4. Predict which market will gain and **Reveal outcomes**. The forecast raises expected receipts at €140 from €84,000 to €84,140, breaking the tie with €120. The business still sells only what the simulated market allows.

| Forecast at €140 | Chosen price | Limited stock | Price sensitive |
| --- | ---: | ---: | ---: |
| 600 | €120 | −€2,000 | −€2,000 |
| 601 | €140 | €12,000 | −€30,000 |

**Save note** downloads the two forecasts, your prediction, both outcomes and a sentence of your own. Reset and reload discard unsaved work.

## Where the boundary sits

- Spring serves `GET /api/studies/price`. `PriceStudy` uses `DemandCalculator` with sensitivities 0.5 and 1.5. Each market contains two days of history and three independent day 03 alternatives. Each trial starts at €6,000 with replenished stock and €92,000 in costs. Amounts are whole euros.
- Vite proxies `/api`. The browser loads both hypotheses once because the agent compares their conditional outcomes. The selected market lives in Observer. The rule receives the same hypotheses in either market, plus a projection of the history containing only day, price, sales and the optional stock signal. Agent view is a learning aid. Anyone using browser developer tools can inspect the snapshot.
- The independent rule weighs compatible hypotheses by the initial odds. An authored forecast replaces those estimates for one choice. Both rules maximise expected closing cash and choose the lower price on ties. Drawing, switching modes and comparing choices are local. Spring owns every realised outcome. No local market simulator runs if the API fails.

## Tests

From `backend`, run `sh gradlew test` (Windows `gradlew.bat test`). The HTTP integration test checks the actual Spring response against `backend/src/test/resources/price-study.json`. The frontend tests read the same fixture. It is never bundled as application data.

From `frontend`, run `npm test`, `npm run lint` and `npm run build`. With the dev stack running, use a second terminal in `frontend` for the real browser check.

```sh
npx playwright install chromium
npm run test:browser
```

Set `STUDY_URL` if Vite chose another port. `CHROMIUM_EXECUTABLE_PATH` can point to an existing Chromium installation.
