# Salesforce Brief

Salesforce Brief turns several official Salesforce feeds into **one short developer update, or none**. It separates two decisions: JavaScript decides which articles are eligible, and Gemini decides whether any of them describe a concrete product change worth summarizing.

[Read the latest brief and search the archive](https://sujithannadhurai-glitch.github.io/salesforce-brief-ai/) · [Browse the source](./daily.mjs) · [View test runs](https://github.com/sujithannadhurai-glitch/salesforce-brief-ai/actions)

## Publishing and the archive

**Ask Salesforce Brief** matches typed questions to saved phrases in [index.html](./index.html), ignoring case and punctuation. Visitors can also choose a suggested question. Answers link to the published brief and Salesforce source. No question is sent to a server or model. Unknown questions get a suggestion to search the archive instead.

The latest-update answer follows the newest edition automatically. To add a topic, add a `topics` entry referencing the published `brief-YYYY-MM-DD` element, with a reviewed answer and alternative phrasings. The first phrasing becomes the suggested question.

[history.json](./history.json) stores every edition, including the original title and link, summary, publication day and source date. An optional `headline` changes only the displayed title. The site features the newest brief and lets readers search or expand all editions. Search runs in the browser without an API key.

After reviewing the local output, run `node daily.mjs --build` to rebuild the archive from history without network requests. Open `index.html` locally, run `npm test`, then commit both history and HTML to `main` to update GitHub Pages. Keep older records intact. A local `--publish` alone does not deploy the site.

## Example brief

**Salesforce in Claude is now generally available**

Salesforce has added prebuilt skills for marketing, commerce, and revenue teams. Teams can use these skills to plan and run marketing campaigns directly in Claude.

[Salesforce News, 15 December 2026](https://www.salesforce.com/news/stories/salesforce-in-claude-ga-announcement/)

This is a reviewed, AI-assisted example from a [one-time run in the original portfolio repository](https://github.com/sujithannadhurai-glitch/sujithannadhurai-glitch.github.io/actions/runs/51331650780). The article was selected manually for that demonstration. The standalone project below uses a rolling seven-day window. **Scheduled publishing is off.**

## Try it without a key

Open [index.html](./index.html) in a browser to see the saved example. To run the pipeline, use Node.js 24.2 or newer and npm. No Salesforce org is required.

```sh
git clone https://github.com/sujithannadhurai-glitch/salesforce-brief-ai.git
cd salesforce-brief-ai
npm ci --ignore-scripts
npm test
npm run preview
```

Tests run offline after installation. Preview fetches public feeds and prints eligible titles and dates. It does not call Gemini or change files. `No fresh items or already published today.` is a normal result, not a failed request.

## How an article becomes a brief

| Stage | What happens | Why it matters |
| --- | --- | --- |
| Collect | Fetch Salesforce Developers, News and Blog RSS feeds concurrently with `Promise.allSettled`. | A single unavailable feed does not block the others. If no usable items remain, the run fails explicitly. |
| Normalize | `parseFeed` parses XML with `fast-xml-parser`, checks the feed's URL prefix, strips query strings and fragments, and cleans HTML from excerpts. | Tracking links resolve to the same article. Each excerpt is limited to 4,000 characters. |
| Shortlist | `candidates` excludes future stories, articles at least seven days old, and previously published links or titles. It keeps the five newest candidates. | The model sees a small selection. A recorded publication for today in `Asia/Kolkata` stops another selection. |
| Select | `selectUpdate` sends indexed titles and excerpts to Gemini Hydrogen. It asks for a product, release or developer tooling change, preserving pilot or beta status. | The model can return `{"index":-1}` instead of turning an opinion piece or tutorial into news. |
| Verify | `validate` checks the index, summary and supporting quote. The article title, link and date come from the feed. | The model cannot substitute its own source URL. |
| Render | `render` escapes output and replaces exactly one marked section of the local HTML. A successful publish also records the day, title and link in [history.json](./history.json). | The rest of the page stays intact, and later runs can recognize the story. |

### What the evidence check proves

The summary must be 40 to 400 characters, contain no HTML angle brackets or common web link prefixes, and not be copied verbatim from the excerpt. The supporting passage must be at least 35 characters and appear exactly in the selected excerpt.

That confirms the quote exists. It does **not** prove every claim follows from it. Compare the brief with the linked announcement before sharing it, particularly for release dates and availability.

## Optional Gemini commands

Check your Google project's quota and billing settings first. Provide `GEMINI_API_KEY` through your environment, never in a tracked file. These commands can use API quota and send public article text to Google.

| Command | Result |
| --- | --- |
| `node daily.mjs --check-gemini` | Reports whether Gemini returned a validated brief or skipped selection. Writes nothing. With no eligible articles, the check stops before contacting Gemini. |
| `node daily.mjs --publish` | If a brief passes validation, updates this checkout's `index.html` and `history.json`. It does not commit, deploy or update the separate portfolio. |

Gemini HTTP 500, 502, 503 and 504 responses trigger retries after 5 and 10 seconds, for three attempts total. Authentication errors and quota responses such as HTTP 429 stop immediately.

## Tests and repository guide

[daily.test.mjs](./daily.test.mjs) contains six tests covering feed links, date boundaries, duplicate history, invalid model responses, HTML preservation and retry behavior. The [GitHub Actions workflow](./.github/workflows/test.yml) runs these tests on pushes and pull requests without a Gemini key.

To trace a run, start at `main()` in [daily.mjs](./daily.mjs). For the available npm commands and pinned parser version, see [package.json](./package.json) and [package-lock.json](./package-lock.json).
