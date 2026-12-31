# Public page crawler monitoring

For the operator's weekly visibility report, the existing CloudFront viewer request function records a recognized crawler token and a fixed public page label. This shows where discovery requests reach the site, including cache hits. CloudFront access logs would capture much more traffic and require broader data handling. No raw user agents, IPs, query strings, cookies, or referrers are emitted by this code.

Only GET requests on the primary host after redirects qualify. The public page allowlist lives in infra/modules/static-site/crawler-pages.json. Review it when changing the sitemap. Include public HTML pages and robots.txt, sitemap.xml and llms.txt. Keep accounts, private betas, unsubscribe links, data and assets out. Missing labels leave routing unaffected.

CloudFront delivers logs on a best-effort basis in us-east-1. AWS supplies request identifiers and timestamps. Retention is 30 days. Requests may be repeated or spoofed and do not establish response status, indexing, answer inclusion, clicks or unique users. Googlebot and Bingbot are general search crawlers. Keep GPTBot separate from OAI-SearchBot and ChatGPT-User. See the [report query](../runbooks/observability.md#crawler-requests).
