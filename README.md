# Baltic Desk

A browser-based voyage chartering and shipbroking teaching simulator.

## Run locally

Use Node.js 24.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. The default mode uses deterministic, local teaching rules and needs no API key. Scenarios and fixture data run in the browser.

## Publish on GitHub Pages

1. Create a GitHub repository and upload the project contents, including the hidden `.github` folder and `package-lock.json`.
2. Push to the `main` branch.
3. In Settings → Pages → Build and deployment, select GitHub Actions.
4. Run the Deploy simulator to GitHub Pages workflow under Actions, or push a commit.
5. Open the deployment URL shown in the workflow.

The workflow builds a static site with relative paths. No secrets are required. The simulated negotiation, hints and debrief use fixed rules and do not evaluate free-text answers. Browser storage is device-specific. Export or record work before clearing browser data.

## Optional original Gemini backend

The original Express server is retained for a separate server host. Set `VITE_USE_BACKEND=true` when building or running locally with the backend. Set `GEMINI_API_KEY` in the server environment. The original model identifier `gemini-4-hydrogen` must be replaced with a model supported by your Google project and SDK before use. Never put API keys in client environment variables or commit secrets. Add authentication, rate limits and server-side validation before making the API public. GitHub Pages cannot host this server.

## Teaching and technical review

- TCE is calculated before vessel OPEX, with voyage expenses deducted from net freight. The separate margin subtracts OPEX.
- Calendar factors are illustrative approximations. Actual laytime depends on the charterparty wording, exceptions, dates and port calendars. Model reversible/separate laytime and demurrage explicitly for advanced exercises.
- The static counterparty uses a simple freight ceiling and limited clause rules. Its ceiling and benchmarks are visible in the browser source. Use it for practice, not confidential assessments.
- Add independent worked examples and automated tests for commissions, ballast allocation, bunker reserves, cargo capacity and rounding.
- Add lecturer-controlled scenarios, marking rubrics and transcript export for assessed work. Check accessibility and keyboard navigation with students.
- Consider voyage-specific emissions costs, emissions trading exposure, weather and fuel sensitivity, and time-charter-equivalent comparisons as advanced exercises.
- Local feedback is indicative. Lecturers should assess negotiation rationale and legal interpretation.

## Teaching sessions

The current session is saved automatically in browser storage as inputs change. Use **Export session** to download a versioned JSON file and **Import session** to restore it on another browser or computer. Import replaces the current working session. Export before starting a new voyage or switching cases. Only the current working session is automatically saved, alongside the existing archive of completed fixtures. Keep weekly JSON files in your course folder or submit them through Canvas. Files are editable and should not be treated as tamper-proof assessment evidence.

## Scenario calibration

Freight indications and owner targets are illustrative teaching assumptions. Opening, initial and ceiling freight rates have been recalibrated using the simulator's existing voyage-time, cost and commission assumptions and target TCEs. They are not historical fixture quotations. Case 01 positioning is described as the Atlantic US Gulf to avoid assuming a Panama transit. Students should cross-reference route distances, bunker prices, port costs, terms and dates independently. Worldscale flat rates are illustrative. Laytime remains an approximate calendar multiplier and the tanker case uses the common voyage engine. The negotiation opponent is rule-based and does not assess free-text arguments.
