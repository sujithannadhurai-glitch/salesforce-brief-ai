# Salesforce Brief

A Node.js agent that reads official Salesforce RSS feeds, filters repeated stories,
and asks Gemini to summarize one product announcement or skip the run.

[See the portfolio example](https://sujithannadhurai-glitch.github.io/#salesforce-updates)

## Try it without an API key

Use Node.js 24.2 or newer. Open `index.html` for the sample, or run:

```sh
npm ci --ignore-scripts
npm test
npm run preview
```

Tests use fixtures. Preview fetches public feeds without calling Gemini.
The agent skips days already recorded in `history.json` (India time).

## Optional Gemini integration

Supply `GEMINI_API_KEY` through your environment, never in source control.
Check your project's billing tier first. Public excerpts go to Gemini Hydrogen.

- `node daily.mjs --check-gemini` checks the response without writing files.
- `node daily.mjs --publish` updates only this project's `index.html` and
  `history.json`. It does not modify a separate portfolio or deploy a website.

The agent checks that the evidence is in the source and uses the feed URL,
not a model-generated link. This does not guarantee factual accuracy.
Temporary server errors get up to two retries; quota and key errors stop the run.
GitHub Actions runs offline tests only. Daily publishing is disabled.
