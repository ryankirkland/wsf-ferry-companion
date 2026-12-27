// The loader reads the document URL on startup. Construct it from campaign
// labels only. Never forward the original query, fragment or referring path.
export function acquisition(search: string, referrer: string) {
  const input = new URLSearchParams(search);
  const campaign = new URLSearchParams();
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"]) {
    const value = input.get(key)?.trim();
    if (value && /^[a-z0-9][a-z0-9 _.-]{0,63}$/i.test(value) && !/\d{7}/.test(value)) {
      campaign.set(key, value);
    }
  }
  if (!campaign.has("utm_source") && referrer) {
    let url: URL | undefined;
    try { url = new URL(referrer); } catch { /* Ignore non-URL referrers. */ }
    if (url && /\.[a-z]+$/.test(url.hostname) && /^https?:$/.test(url.protocol) && !/(^|\.)soundferries\.com$/.test(url.hostname)) {
      const source = url.hostname.replace(/^www\./, "");
      const organic = /(^|\.)(google\.com|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(source);
      campaign.set("utm_source", organic ? source.split(".").at(-2)! : source);
      if (!campaign.has("utm_medium")) campaign.set("utm_medium", organic ? "organic" : "referral");
    }
  }
  return campaign.size ? "?" + campaign : "";
}
