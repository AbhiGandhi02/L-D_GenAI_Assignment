const URL_PATTERN = /https?:\/\/[^\s<>"'`[\]|]+/g;

function trimUrl(raw) {
  let url = raw.replace(/[.,;:!?*_]+$/, "");
  // Drop a closing bracket that belongs to Markdown, keep one that belongs to the URL.
  while (url.endsWith(")") && url.split(")").length > url.split("(").length) {
    url = url.slice(0, -1).replace(/[.,;:!?*_]+$/, "");
  }
  return url;
}

const normalize = (url) => url.replace(/#.*$/, "").replace(/\/+$/, "");

/** Successful results from Tavily; failures come back as { error } and yield nothing. */
export function getSearchResults(toolMessages, searchToolName) {
  return toolMessages
    .filter((message) => message.name === searchToolName && message.status !== "error")
    .flatMap((message) => {
      try {
        return JSON.parse(message.text).results ?? [];
      } catch {
        return [];
      }
    })
    .filter((result) => typeof result?.url === "string");
}

/** Remove links the model did not get from search, and report which ones it did cite. */
export function keepRetrievedLinks(text, results) {
  const retrieved = new Set(results.map((result) => normalize(result.url)));
  let citedCount = 0;
  const safeText = text.replace(URL_PATTERN, (raw) => {
    const url = trimUrl(raw);
    if (retrieved.has(normalize(url))) {
      citedCount += 1;
      return raw;
    }
    return `[unverified link removed]${raw.slice(url.length)}`;
  });
  return { text: safeText, citedCount };
}

export function listSources(results) {
  return [...new Set(results.map((result) => result.url))].map((url) => `- ${url}`).join("\n");
}
