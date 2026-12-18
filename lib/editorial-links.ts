/** Editorial link policy. Unknown sources remain follow until an editor classifies them. */
export type LinkPolicy = "auto" | "brand" | "reference";
export type LinkKind = "internal" | "authority" | "brand" | "review";

const INTERNAL = ["miidasu.co", "miidasu-zeta.vercel.app", "miidasu-nakama8.vercel.app"];
const AUTHORITY = [
  "businesslistingmanagement.com", "businesslistingmanagement.co", "locallistingsmanagement.co", "miidasu.co",
  "google.com", "google.co.uk", "google.co.in", "google.ca", "google.com.au", "google.de",
  "developers.google.com", "support.google.com", "schema.org", "w3.org", "ietf.org",
  "wikipedia.org", "wikimedia.org", "doi.org", "crossref.org", "arxiv.org",
  "who.int", "un.org", "oecd.org", "worldbank.org", "europa.eu",
  "reuters.com", "apnews.com", "bbc.com", "bbc.co.uk", "nytimes.com", "theguardian.com",
  "searchengineland.com", "searchenginejournal.com", "searchenginewatch.com",
  "pewresearch.org", "nielsen.com", "statista.com", "data.gov", "nist.gov",
  "bing.com", "microsoft.com", "apple.com", "developer.mozilla.org",
  "github.com", "stackoverflow.com", "acm.org", "ieee.org",
];
const BRANDS = [
  "synup", "yext", "inventive", "autorfp", "storepoint", "loopio", "responsive", "rfpio", "rfp360", "ombud", "qorusdocs", "conveyor", "1up", "birdeye", "brightlocal", "uberall", "moz", "semrush",
  "whitespark", "rioseo", "reputation", "partoo", "localfalcon", "localsearchgrid", "localclarity", "localistico", "meetsoci", "mozlocal", "dataaxle", "localeze", "foursquare", "mapquest", "neustar", "opentable",
  "alchemer", "profound", "tryprofound", "peec", "peecai", "scrunch", "localo", "georanker", "placescout", "nightwatch", "yelp", "tripadvisor", "trustpilot", "getweave", "writesonic", "gatherup", "reviewtrackers", "podium", "soci", "chatmeter", "vendasta", "yoast",
  "hubspot", "ahrefs", "g2", "capterra", "harness", "udemy", "edureka", "simplilearn", "coursera", "upgrad", "scaler", "intellipaat", "greatlearning", "pluralsight", "datacamp", "edx", "skillshare", "freecodecamp", "testbook",
];
const GENERIC = new Set(["home", "blog", "source", "reference", "research", "study", "report", "website", "official", "support", "news", "data", "read", "docs"]);
const domainMatches = (host: string, domain: string) => host === domain || host.endsWith("." + domain);
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const decode = (value: string) => value.replace(/&amp;|&#38;|&#x26;/gi, "&").replace(/&quot;|&#34;|&#x22;/gi, '"').replace(/&apos;|&#39;|&#x27;/gi, "'");

export function classifyLink(href: string, label = ""): LinkKind {
  if (!href || !/^(?:https?:)?\/\//i.test(href.trim())) return "internal";
  let url: URL;
  try { url = new URL(decode(href.trim()), "https://miidasu.co"); } catch { return "review"; }
  let host = url.hostname.toLowerCase().replace(/\.$/, "");
  // Google Docs exports can wrap an external destination in a redirect URL.
  if ((host === "google.com" || host === "www.google.com") && url.pathname === "/url") {
    const target = url.searchParams.get("q") || url.searchParams.get("url");
    if (target && /^https?:\/\//i.test(target)) {
      try { url = new URL(target); host = url.hostname.toLowerCase().replace(/\.$/, ""); } catch { return "review"; }
    }
  }
  if (INTERNAL.some(d => domainMatches(host, d))) return "internal";
  // Neutral directory/review pages are editorial evidence, not the vendor website.
  if ((domainMatches(host, "g2.com") && /^\/(categories|products)\//i.test(url.pathname)) || (domainMatches(host, "capterra.com") && /^\/(directory|p)\//i.test(url.pathname))) return "authority";
  if (AUTHORITY.some(d => domainMatches(host, d)) || /\.(?:gov|edu|mil)(?:\.[a-z]{2})?$|\.(?:gov|ac)\.[a-z]{2}$/.test(host)) return "authority";
  const parts = host.replace(/^www\./, "").split(".");
  const root = parts[parts.length - (/\.(?:co|com|org|net)\.[a-z]{2}$/.test(host) ? 3 : 2)] || "";
  const brand = normalize(root);
  if (BRANDS.includes(brand) || BRANDS.some(b => brand === b + "app" || brand === b + "hq")) return "brand";
  const anchor = normalize(label);
  const alternateBrand = brand.replace(/^(?:get|try|use|meet|join)/, "").replace(/(?:app|hq)$/, "");
  if (brand.length >= 3 && !GENERIC.has(brand) && (anchor === brand || (alternateBrand.length >= 3 && anchor === alternateBrand) || anchor === brand + "website" || anchor === "visit" + brand || anchor === brand + "pricing")) return "brand";
  if (brand && /^(?:\/(?:pricing|demo|products?|solutions?|platform|features|integrations?|plans|book-a-demo|alternatives?|signup|trial)(?:\/|$))/.test(url.pathname)) return "brand";
  return "review";
}

export function resolveLinkRel(href: string, label: string, rel = "", policy: LinkPolicy = "auto"): string {
  const tokens = new Set(rel.trim().toLowerCase().split(/\s+/).filter(Boolean));
  const kind = classifyLink(href, label);
  if (tokens.has("sponsored") || tokens.has("ugc")) return [...tokens].join(" ");
  if (kind === "authority" || kind === "internal" || policy === "reference") tokens.delete("nofollow");
  else if (policy === "brand" || kind === "brand") tokens.add("nofollow");
  // Preserve an existing explicit nofollow on an unclassified link.
  return [...tokens].join(" ");
}

/** Attribute tokenization respects quoted > characters and avoids matching data-href as href. */
const ANCHOR = /<a(?=\s|>)(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
const ATTRIBUTE = /([^\s=<>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
function attributes(tag: string) {
  return [...tag.slice(2,-1).matchAll(ATTRIBUTE)].map(m => ({ name: m[1].toLowerCase(), value: m[2] ?? m[3] ?? m[4] ?? "", raw: m[0] }));
}
function safeAttr(value: string) { return value.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function policyValue(value: string | undefined): LinkPolicy {
  return value === "brand" || value === "reference" ? value : "auto";
}

/** Keep only safe link attributes when the rich editor cleans imported or edited HTML. */
export function cleanLinkAttributes(html: string): string {
  return html.replace(ANCHOR, tag => {
    const attrs = attributes(tag);
    const href = attrs.find(a => a.name === "href")?.value;
    if (href === undefined) return "<a>";
    const rel = attrs.find(a => a.name === "rel")?.value;
    const policy = policyValue(attrs.find(a => a.name === "data-link-policy")?.value);
    return '<a href="' + safeAttr(decode(href)) + '"' + (rel ? ' rel="' + safeAttr(decode(rel)) + '"' : "") + (policy !== "auto" ? ' data-link-policy="' + policy + '"' : "") + ">";
  });
}

/** Render and persist link policy without changing URLs, anchor text or non-link markup. */
export function applyEditorialLinkPolicy(html: string, overrides: LinkOverrides = new Map()): string {
  return html.replace(ANCHOR, (tag, offset: number) => {
    const attrs = attributes(tag);
    const href = attrs.find(a => a.name === "href")?.value;
    if (href === undefined) return tag;
    const close = html.toLowerCase().indexOf("</a", offset + tag.length);
    const alt = close < 0 ? "" : html.slice(offset + tag.length, close);
    const label = decode(alt.replace(/<[^>]*>/g, "").trim());
    const oldRel = attrs.find(a => a.name === "rel")?.value || "";
    const policy = overrides.get(decode(href)) ?? policyValue(attrs.find(a => a.name === "data-link-policy")?.value);
    const rel = resolveLinkRel(href, label, decode(oldRel), policy);
    if (rel === oldRel) return tag;
    return "<a" + attrs.filter(a => a.name !== "rel").map(a => " " + a.raw).join("") + (rel ? ' rel="' + safeAttr(rel) + '"' : "") + ">";
  });
}

export type LinkOverrides = ReadonlyMap<string, LinkPolicy>;
const OVERRIDE_MARKER = /\n\n<!-- editorial-link-policies:([^\n]*?) -->\s*$/;

export function splitMarkdownLinkPolicies(source: string): { body: string; overrides: Map<string, LinkPolicy> } {
  const match = source.match(OVERRIDE_MARKER);
  const overrides = new Map<string, LinkPolicy>();
  if (match) {
    try {
      const entries: unknown = JSON.parse(decodeURIComponent(match[1]));
      if (Array.isArray(entries)) for (const entry of entries) {
        if (Array.isArray(entry) && typeof entry[0] === "string" && (entry[1] === "brand" || entry[1] === "reference")) overrides.set(entry[0], entry[1]);
      }
    } catch { /* Corrupt or edited markers don't prevent article rendering. */ }
  }
  return { body: match ? source.slice(0, match.index) : source, overrides };
}

export function joinMarkdownLinkPolicies(body: string, overrides: LinkOverrides): string {
  return overrides.size ? body + "\n\n<!-- editorial-link-policies:" + encodeURIComponent(JSON.stringify([...overrides])) + " -->" : body;
}

/** Gather all outbound links for a review panel. Duplicates are grouped by exact URL. */
export function listEditorialLinks(html: string) {
  const links = new Map<string, { href: string; label: string; kind: LinkKind; rel: string }>();
  for (const match of html.matchAll(ANCHOR)) {
    const attrs = attributes(match[0]);
    const href = decode(attrs.find(a => a.name === "href")?.value || "");
    const start = (match.index || 0) + match[0].length;
    const end = html.toLowerCase().indexOf("</a", start);
    const label = decode((end < 0 ? "" : html.slice(start, end)).replace(/<[^>]*>/g, "").trim()) || href;
    const kind = classifyLink(href, label);
    if (kind === "internal" || links.has(href)) continue;
    links.set(href, { href, label, kind, rel: decode(attrs.find(a => a.name === "rel")?.value || "") });
  }
  return [...links.values()];
}

