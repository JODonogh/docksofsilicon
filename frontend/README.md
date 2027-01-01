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

## Try the stock signal

Both markets sold 700 units at €120 on day 02. Switch markets in Observer to see how many orders went unfilled. Switch to Agent view, enable **Give stock signal** and watch the independent choice change. Back in Observer, drag the orange price or use the arrow keys to inspect each day 03 trial.

## Where the boundary sits

- Spring serves `GET /api/studies/price` for the opening screen and `POST /api/studies/price` for a fresh decision from the current inputs. The endpoint is stateless. The two markets start each trial with €6,000 and incur €92,000 in costs.
- Java calculates demand, sales, cash and the best price. The independent agent weighs markets consistent with its observations and picks the highest expected closing cash. The lower price wins ties.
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
