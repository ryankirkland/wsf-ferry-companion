variable "alarms_topic_arn" {
  type = string
}

resource "aws_cloudwatch_log_group" "api_status" {
  name              = "/aws/apigateway/wsf-prod-status"
  retention_in_days = 14
}

# Keep cardinality fixed. Routes, apps and countries are queried from logs.
locals {
  mcp_signals = {
    Gateway429 = {
      group   = aws_cloudwatch_log_group.api_status.name
      pattern = "{ ($.route = \"* /mcp*\") && ($.status = \"429\") }"
      help    = "Clients are receiving HTTP 429 on MCP routes. Check the gateway status log for reasons and the shared POST budget."
    }
    ToolErrors = {
      group   = aws_cloudwatch_log_group.mcp.name
      pattern = "{ ($.eventType = \"mcp_usage\") && ($.operation = \"tools/call\") && ($.outcome != \"ok\") }"
      help    = "Repeated MCP tool or protocol errors. Check the dashboard for the tool and client mix. Invalid requests count too."
    }
  }
}

resource "aws_cloudwatch_log_metric_filter" "mcp" {
  for_each       = local.mcp_signals
  name           = "wsf-prod-mcp-${each.key}"
  log_group_name = each.value.group
  pattern        = each.value.pattern
  metric_transformation {
    namespace = "WSF/MCP"
    name      = each.key
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "mcp" {
  for_each = merge(local.mcp_signals, {
    Errors    = { help = "MCP handler failures. Check the Lambda logs and deployment." }
    Throttles = { help = "MCP workers saturated. Check Lambda concurrency and duration." }
  })
  alarm_name          = "wsf-prod-mcp-${each.key}"
  alarm_description   = "${each.value.help} See the Sound-Ferries-MCP CloudWatch dashboard."
  namespace           = contains(keys(local.mcp_signals), each.key) ? "WSF/MCP" : "AWS/Lambda"
  dimensions          = contains(keys(local.mcp_signals), each.key) ? {} : { FunctionName = aws_lambda_function.mcp.function_name }
  metric_name         = each.key
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 3
  datapoints_to_alarm = 2
  threshold           = each.key == "ToolErrors" ? 5 : 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [var.alarms_topic_arn]
  ok_actions          = [var.alarms_topic_arn]
}
