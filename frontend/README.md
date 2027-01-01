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
2. **Write**, **Code** and **Sketch** edit the same predicted sales at €100, €120 and €140. Try “I expect 700, 700 and 600 units.” or `sold = [700, 700, 600]`. Code also accepts a constant or a linear rule such as `sold = 1500 - 5 * price`. The Java parser accepts whole results from 0 to 1,000 and never runs user code.
3. Draw across the plot or choose **Load tie**. **Pin forecast** keeps a blue reference and hides the outcomes. Try **+1 unit at €140**, or focus the last slider and press the right arrow. Strokes round to tens. Sliders move in ones.
4. Predict which market will gain and **Reveal outcomes**. The forecast raises expected receipts at €140 from €84,000 to €84,140, breaking the tie with €120. The business still sells only what the simulated market allows.

| Forecast at €140 | Chosen price | Limited stock | Price sensitive |
| --- | ---: | ---: | ---: |
| 600 | €120 | −€2,000 | −€2,000 |
| 601 | €140 | €12,000 | −€30,000 |

**Save note** downloads the two forecasts, your prediction, both outcomes and a sentence of your own. Reset and reload discard unsaved work.

## Where the boundary sits

- Spring serves `GET /api/studies/price` for the opening screen and `POST /api/studies/price` for a fresh decision from the current inputs. The endpoint is stateless. The two markets start each trial with €6,000 and incur €92,000 in costs.
- Java calculates demand, sales, cash and the best price. The independent agent weighs markets consistent with its observations and picks the highest expected closing cash. The lower price wins ties.
- Java also interprets the written forecast, the limited code grammar and the completed sketch. React sends the raw text or a stroke in normalised coordinates. A pin contains only the three estimates. Spring recomputes both decisions, actual outcomes and changes on every edit.
- Agent responses omit the selected market, actual demand and per-market outcomes. The view switch is a teaching tool. Anyone with access to this local study can switch back to Observer.
- React handles input, navigation and SVG drawing. Dragging the price selects one of the returned trials. If Spring is unavailable, the screen offers a retry.

## Tests

From `backend`, run `sh gradlew test` (Windows `gradlew.bat test`). The HTTP tests run against a real Spring server on a random port.

From `frontend`, run `npm test`, `npm run lint` and `npm run build`. With the dev stack running, use a second terminal in `frontend` for the browser check.

```sh
npx playwright install chromium
npm run test:browser
```

Set `STUDY_URL` if Vite chose another port. `CHROMIUM_EXECUTABLE_PATH` can point to an existing Chromium installation.
