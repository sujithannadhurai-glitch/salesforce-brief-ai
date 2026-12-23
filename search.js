function findBriefs(question, briefs) {
  const filler = new Set(("a an and are about any at be brief briefs by can could did do does for from " +
    "give has have how i in is it me new news of on please salesforce show tell that the there this to " +
    "update updates use was were what whats when where which who why with you").split(" "));
  function words(text) {
    return text.toLowerCase().replace(/[’']/g, "").replace(/\bga\b/g, "generally available")
      .split(/[^\p{L}\p{N}]+/u).filter(word => word && !filler.has(word))
      .map(word => word.replace(/([^s])s$/, "$1"));
  }
  const terms = [...new Set(words(question))];
  if (!terms.length) return [];
  return briefs.map(brief => {
    const title = new Set(words(brief.title));
    const body = new Set(words(brief.summary));
    const hits = terms.filter(term => title.has(term) || body.has(term));
    return { brief, hits: hits.length, titleHits: hits.filter(term => title.has(term)).length };
  }).filter(result => result.hits > terms.length / 2)
    .sort((a, b) => b.hits - a.hits || b.titleHits - a.titleHits)
    .slice(0, 3).map(result => result.brief);
}

if (typeof module !== "undefined") module.exports = findBriefs;
