# Sound Ferries MCP usage

The [private CloudWatch dashboard](https://us-west-2.console.aws.amazon.com/cloudwatch/home?region=us-west-2#dashboards/dashboard/Sound-Ferries-MCP)
helps the operator compare hosted assistant activity with website experiments,
understand demand and diagnose errors. The local stdio server sends no events.
Instrumentation starts at deployment. Prior Lambda invocation totals include setup
and discovery and cannot recover this history.

## Reading the charts

- A call is an observed tools/call attempt. Listing tools, fetching the server
  card and initializing a client do not count. Failures before the HTTP adapter
  returns (including timeouts) are tracked separately by Lambda. Gateway
  rejections can precede any tool identification.
- Explorer requires the site's origin and the explorer client name. Known app
  names come from MCP client metadata or a recognized user-agent prefix.
  These labels can be spoofed. Agent client indicates an app, not who pressed
  a button. Inspector is a developer client. Unknown includes scripts and
  clients that identify only at initialization. An introduction is not an
  installation. We never infer attribution from matching addresses. For example,
  Inspector CLI 2.21.0 identifies at initialization, then sends only "node".
  Those later calls remain unknown. Codex sends an identifiable user agent.
- Common requests use successful tool names and whether a date was supplied.
  Routes use canonical terminal labels. No prompt, exact date, response body,
  raw client name, full user agent or IP address belongs in the usage record.
  An OK tool response can still report unavailable bulletins.
- [DB-IP Country Lite](../../tools/mcp/country.md) runs inside Lambda. The
  connection may come from a VPN or AI provider. The result estimates egress
  country. There is no third-party lookup or location permission.
- Each UTC ISO week, a keyed digest groups IPv4 /24 and IPv6 /48 prefixes.
  A returning network appears on two or more UTC days within the same week,
  channel and selected time window. Multiple people can share one group or
  use several. Never sum these into unique users. Treat tokens as pseudonymous.
  A dedicated write-only Terraform SecureString supplies the secret. Increment
  value_wo_version to replace it and recycle warm workers when rotating.
- Detailed events expire after 14 days. Aggregate failure metrics can outlive
  those events. The gateway logs only request ID, matched route template,
  status and error category across the shared stage. No raw paths or queries.

## Error classification

The two tool error tables group by cause and tool or source. Expected causes
are assigned when the tool rejects a request or cannot verify the feed.
The MCP adapter maps SDK validation and unexpected exceptions separately.
Only recognized codes from result metadata enter the usage log. Historical
errors and results without recognized classification remain `unclassified`.
Changing human-facing copy does not affect the reports.

| Code | Meaning |
| --- | --- |
| `invalid_arguments` | Missing, blank, unknown or mistyped fields, including malformed dates |
| `unsupported_crossing` | No direct match in the live pairs index |
| `date_out_of_range` | Valid date outside the published window |
| `unknown_tool` | Requested tool is not offered |
| `upstream_data` | Required feed missing, invalid or mismatched |
| `internal_error` | Unexpected tool exception or output conversion failure |

The SDK can return a tool error inside HTTP 200. Protocol failures, Lambda
crashes and gateway throttles have separate signals. A successful response
with unavailable bulletin coverage remains a success with a coverage warning.

## Design and operation

The stateless gateway extracts a fixed set of labels after processing each
request. Failures in enrichment do not change tool results. CloudWatch Logs
Insights avoids a separate event store and per-client metric dimensions.
A session database could connect some legacy requests, but would add state,
retention obligations and another failure mode without resolving shared
proxies. An operator must refresh the offline country snapshot periodically.

Two fixed log metrics and four alarms notify the existing operations topic.
Dashboard refreshes run queries, so avoid leaving a frequent auto-refresh on.
See the [runbook](../runbooks/observability.md#public-ferry-mcp) for verification.
