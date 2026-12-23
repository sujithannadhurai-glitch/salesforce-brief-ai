import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseFeed, candidates, validate, render, requestGemini } from "./daily.mjs";
import findBriefs from "./search.js";

test("questions find older and newly added briefs without preset prompts", () => {
  const older = { title: "Campaigns in Claude", summary: "Marketing teams plan campaigns." };
  const newer = { title: "Flow testing", summary: "Teams can test flows." };
  const briefs = [newer, older];
  assert.deepEqual(findBriefs("Tell me about marketing campaign", briefs), [older]);
  assert.deepEqual(findBriefs("What's new in FLOWS?", briefs), [newer]);
  assert.deepEqual(findBriefs("Which teams?", briefs), briefs);
  assert.deepEqual(findBriefs("What does Salesforce cost?", briefs), []);
  assert.deepEqual(findBriefs("Claude pricing?", briefs), []);
});

test("temporary outages back off and stop on recovery", async () => {
  const delays = [];
  const responses = [503, 502, 200];
  const result = await requestGemini({}, async () => new Response('{"ok":true}', {
    status: responses.shift()
  }), ms => delays.push(ms));
  assert.equal(result.ok, true);
  assert.deepEqual(delays, [5000, 10000]);
});

test("persistent outages stop after three attempts; quota and key errors stop immediately", async () => {
  for (const status of [503, 429, 403, 401, 400]) {
    let calls = 0;
    await assert.rejects(requestGemini({}, async () => {
      calls++;
      return new Response(null, { status });
    }, () => {}), new RegExp(`HTTP ${status}`));
    assert.equal(calls, status === 503 ? 3 : 1);
  }
});

const now = Date.parse("2026-12-23T03:30:00Z");
const evidence = "Developers can now preview changes to flows before deployment.";
const article = {
  title: "Flows & testing", date: now - 1000,
  link: "https://www.salesforce.com/news/stories/test/",
  excerpt: evidence + " The feature is available in the developer preview."
};
const summary = "A developer preview lets teams check flow changes before deploying.";

test("RSS accepts official links only and strips tracking parameters", () => {
  const feed = "https://www.salesforce.com/news/feed/";
  const item = link => `<item><title>Test</title><link>${link}</link>
    <description><![CDATA[<p>${article.excerpt}</p>]]></description>
    <pubDate>${new Date(now).toUTCString()}</pubDate></item>`;
  const xml = `<rss><channel>${item(article.link + "?ref=test")}${item("https://example.org/news/")}</channel></rss>`;
  assert.deepEqual(parseFeed(xml, feed), [{ ...article, date: now, title: "Test" }]);
  assert.throws(() => parseFeed("<html/>", feed));
});

test("filters stale, future and repeated news and enforces Chennai midnight", () => {
  const past = [{ ...article, day: "2026-12-22" }];
  const fresh = { ...article, title: "New release", link: article.link + "new/" };
  assert.deepEqual(candidates([article, fresh, { ...fresh, date: now + 1 },
    { ...fresh, date: now - 7 * 86400000 }], past, now), [fresh]);
  const midnight = Date.parse("2026-12-22T18:30:00Z");
  const early = { ...fresh, date: midnight - 1000 };
  assert.deepEqual(candidates([early], past, midnight - 1), []);
  assert.deepEqual(candidates([early], past, midnight), [early]);
});

test("invalid citations, links and invented article IDs cannot publish", () => {
  assert.equal(validate([article], { index: -1 }), null);
  for (const bad of [{ index: 2 }, { evidence: summary }, { summary: summary + " https://example.org" }]) {
    assert.throws(() => validate([article], { index: 0, summary, evidence, ...bad }));
  }
});

test("render replaces only the update and uses the feed URL, not model metadata", async () => {
  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  const post = validate([article], { index: 0, summary, evidence, link: "https://example.org" });
  const prior = JSON.parse(await readFile(new URL("./history.json", import.meta.url), "utf8"));
  const history = [...prior, { ...post, day: "2099-01-02", sourceDay: "2099-01-01" }];
  const output = render(html, history);
  assert.ok(output.indexOf("brief-2099-01-02") < output.indexOf(`brief-${prior[0].day}`));
  assert.ok(output.includes(prior[0].link));
  assert.equal(output.match(/<details id="brief-/g).length, history.length);
  assert.ok(output.includes("2 Jan 2099") && output.includes("1 Jan 2099"));
  assert.ok(output.includes(`href="${article.link}"`));
  assert.ok(output.includes("Flows &amp; testing") && output.includes(summary));
  const surrounding = text => text.split(/<!-- salesforce-update:start -->[\s\S]*?<!-- salesforce-update:end -->/);
  assert.deepEqual(surrounding(output), surrounding(html));
  assert.equal(render(output, history), output);
});
