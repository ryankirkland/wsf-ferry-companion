locals {
  mcp_calls = "filter eventType = 'mcp_usage' and operation = 'tools/call'"
  mcp_reports = [
    {
      title = "Tool calls by source · all attempts"
      view  = "pie"
      query = "${local.mcp_calls} | stats count(*) as calls by channel | sort calls desc"
    },
    {
      title = "Daily tool calls by source · UTC"
      view  = "timeSeries"
      query = "${local.mcp_calls} | stats count(*) as calls by bin(1d), channel"
    },
    {
      title = "Most used clients · reported on the call"
      view  = "table"
      query = "${local.mcp_calls} | stats count(*) as calls, sum(if(attribution = 'metadata', 1, 0)) as viaMetadata by app, channel | sort calls desc"
    },
    {
      title = "Tool usage · outcomes and handler latency"
      view  = "table"
      query = "${local.mcp_calls} | stats count(*) as calls, sum(if(outcome = 'ok',1,0)) as successes, sum(if(outcome = 'tool_error',1,0)) as toolErrors, sum(if(outcome = 'protocol_error',1,0)) as protocolErrors, pct(elapsedMs,95) as p95ms by tool | sort calls desc"
    },
    {
      title = "Tool errors by cause · earlier events are unclassified"
      view  = "table"
      query = "${local.mcp_calls} and outcome = 'tool_error' | fields coalesce(errorCode, 'unclassified') as cause | stats count(*) as errors by cause, tool | sort errors desc"
    },
    {
      title = "Tool errors by source · excludes transport failures"
      view  = "table"
      query = "${local.mcp_calls} and outcome = 'tool_error' | fields coalesce(errorCode, 'unclassified') as cause | stats count(*) as errors by cause, channel | sort errors desc"
    },
    {
      title = "Common requests · inferred from successful calls"
      view  = "table"
      query = "${local.mcp_calls} and outcome = 'ok' | stats count(*) as calls, sum(if(channel = 'Agent client', 1, 0)) as agents, sum(if(channel = 'Explorer', 1, 0)) as explorer, sum(if(channel = 'Unknown', 1, 0)) as unidentified, sum(if(channel = 'Developer', 1, 0)) as developer by intent | sort calls desc"
    },
    {
      title = "Top crossings · successful calls by direction"
      view  = "table"
      query = "${local.mcp_calls} and ispresent(crossing) | stats count(*) as calls, sum(if(channel = 'Agent client', 1, 0)) as agents, sum(if(channel = 'Explorer', 1, 0)) as explorer, sum(if(channel = 'Unknown', 1, 0)) as unidentified, sum(if(channel = 'Developer', 1, 0)) as developer by crossing | sort calls desc | limit 25"
    },
    {
      title = "Connection country · network egress, not rider location"
      view  = "table"
      query = "${local.mcp_calls} | stats count(*) as calls, sum(if(channel = 'Agent client', 1, 0)) as agents, sum(if(channel = 'Explorer', 1, 0)) as explorer, sum(if(channel = 'Unknown', 1, 0)) as unidentified, sum(if(channel = 'Developer', 1, 0)) as developer by countryCode | sort calls desc | limit 25"
    },
    {
      title = "Weekly networks · active and seen on multiple UTC days"
      view  = "table"
      query = "${local.mcp_calls} and ispresent(networkToken) | stats count_distinct(datefloor(@timestamp, 1d)) as daysSeen by weekUtc, networkToken, channel | stats count(*) as active, sum(if(daysSeen > 1, 1, 0)) as returning by weekUtc, channel | sort weekUtc desc"
    },
    {
      title = "Client introductions · initialize only"
      view  = "table"
      query = "filter eventType = 'mcp_usage' and operation = 'initialize' | stats count(*) as handshakes by app | sort handshakes desc"
    },
    {
      title = "Discovery and traffic · includes non-tool requests"
      view  = "table"
      query = "filter eventType = 'mcp_usage' | stats count(*) as requests by operation | sort requests desc"
    },
    {
      gateway = true
      title   = "Gateway responses · includes blocked requests"
      view    = "table"
      query   = "filter route like / \\/mcp/ | stats count(*) as requests by route, status, reason | sort requests desc"
    },
    {
      title = "Collection gaps · empty is healthy"
      view  = "table"
      query = "filter eventType = 'mcp_unclassified' or ispresent(keyMissing) or ispresent(geoMissing) | stats count(*) as events by eventType"
    }
  ]
}

resource "aws_cloudwatch_dashboard" "mcp" {
  dashboard_name = "Sound-Ferries-MCP"
  dashboard_body = jsonencode({
    start = "-P7D"
    widgets = concat([
      {
        type = "text", x = 0, y = 0, width = 24, height = 4
        properties = {
          markdown = <<-MD
            # Sound Ferries | MCP usage
            **Explorer** is the website. **Agent client** means a recognized self-reported app, not proof of automation. **Unknown** includes clients that identify only during setup. Tests count. Request categories are inferred, never prompt text.

            Networks are approximate /24 or /48 groups within a UTC week and selected range. Shared proxies can combine riders. Logs cover 14 days. IP Geolocation by [DB-IP](https://db-ip.com/) · December 2026 Lite · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
          MD
        }
      },
      {
        type = "metric", x = 0, y = 4, width = 12, height = 6
        properties = {
          title  = "Gateway 429s, tool errors and Lambda failures · counts"
          region = "us-west-2", period = 300, stat = "Sum"
          metrics = [
            ["WSF/MCP", "Gateway429"], ["WSF/MCP", "ToolErrors"],
            ["AWS/Lambda", "Throttles", "FunctionName", aws_lambda_function.mcp.function_name],
            ["AWS/Lambda", "Errors", "FunctionName", aws_lambda_function.mcp.function_name]
          ]
        }
      },
      {
        type = "metric", x = 12, y = 4, width = 12, height = 6
        properties = {
          title  = "Peak workers (limit 4) and p95 Lambda duration (ms)"
          region = "us-west-2", period = 300
          metrics = [
            ["AWS/Lambda", "ConcurrentExecutions", "FunctionName", aws_lambda_function.mcp.function_name, { stat = "Maximum" }],
            ["AWS/Lambda", "Duration", "FunctionName", aws_lambda_function.mcp.function_name, { stat = "p95", yAxis = "right" }]
          ]
        }
      }], [
      for i, report in local.mcp_reports : {
        type = "log", x = i % 2 * 12, y = 10 + floor(i / 2) * 6, width = 12, height = 6
        properties = {
          title  = report.title
          view   = report.view
          region = "us-west-2"
          query  = "SOURCE '${try(report.gateway, false) ? aws_cloudwatch_log_group.api_status.name : aws_cloudwatch_log_group.mcp.name}' | ${report.query}"
        }
      }
    ])
  })
}
