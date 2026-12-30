locals {
  kitsap = {
    realtime = {
      module      = "realtime"
      cadence     = "rate(1 minute)"
      timeout     = 55
      period      = 60
      evaluations = 10
      metric      = "KitsapAlertsOK"
    }
    schedule = {
      module      = "publish"
      cadence     = "rate(1 hour)"
      timeout     = 90
      period      = 3600
      evaluations = 3
      metric      = "KitsapScheduleOK"
    }
  }
}

resource "aws_iam_role" "kitsap" {
  name               = "wsf-prod-ingest-kitsap"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "kitsap_logs" {
  role       = aws_iam_role.kitsap.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_iam_role_policy" "kitsap" {
  role = aws_iam_role.kitsap.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "s3:PutObject"
      Resource = "${var.data_bucket_arn}/data/kitsap/*"
      }, {
      Effect   = "Allow"
      Action   = "s3:GetObject"
      Resource = [for name in ["schedule", "fleet", "alerts"] : "${var.data_bucket_arn}/data/kitsap/${name}.json"]
    }]
  })
}

resource "aws_cloudwatch_log_group" "kitsap" {
  for_each          = local.kitsap
  name              = "/aws/lambda/wsf-prod-ingest-kitsap-${each.key}"
  retention_in_days = 30
}

resource "aws_lambda_function" "kitsap" {
  for_each                       = local.kitsap
  function_name                  = "wsf-prod-ingest-kitsap-${each.key}"
  role                           = aws_iam_role.kitsap.arn
  runtime                        = "python3.12"
  architectures                  = ["arm64"]
  handler                        = "wsf_ingest.kitsap.${each.value.module}.lambda_handler"
  filename                       = var.lambda_zip_path
  source_code_hash               = filebase64sha256(var.lambda_zip_path)
  memory_size                    = 512
  timeout                        = each.value.timeout
  reserved_concurrent_executions = 1
  environment {
    variables = { DATA_BUCKET = var.data_bucket_name }
  }
  depends_on = [aws_cloudwatch_log_group.kitsap, aws_iam_role_policy.kitsap, aws_iam_role_policy_attachment.kitsap_logs]
}

resource "aws_lambda_function_event_invoke_config" "kitsap" {
  for_each                     = local.kitsap
  function_name                = aws_lambda_function.kitsap[each.key].function_name
  maximum_retry_attempts       = 0
  maximum_event_age_in_seconds = 60
}

resource "aws_scheduler_schedule" "kitsap" {
  for_each            = local.kitsap
  name                = aws_lambda_function.kitsap[each.key].function_name
  schedule_expression = each.value.cadence
  flexible_time_window {
    mode = "OFF"
  }
  target {
    arn      = aws_lambda_function.kitsap[each.key].arn
    role_arn = aws_iam_role.scheduler.arn
    retry_policy {
      maximum_retry_attempts = 0
    }
  }
  depends_on = [aws_iam_role_policy.scheduler_invoke]
}

resource "aws_cloudwatch_metric_alarm" "kitsap" {
  for_each            = local.kitsap
  alarm_name          = "wsf-prod-kitsap-${each.key}-gap"
  alarm_description   = "No fresh Kitsap ${each.key} snapshot. Check /aws/lambda/wsf-prod-ingest-kitsap-${each.key} for feed or validation errors."
  namespace           = "WSF/Ingest"
  metric_name         = each.value.metric
  statistic           = "Sum"
  period              = each.value.period
  evaluation_periods  = each.value.evaluations
  threshold           = 1
  comparison_operator = "LessThanThreshold"
  treat_missing_data  = "breaching"
  alarm_actions       = [var.alarms_topic_arn]
  ok_actions          = [var.alarms_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "kitsap_expiry" {
  alarm_name          = "wsf-prod-kitsap-short-horizon"
  alarm_description   = "Kitsap GTFS has less than 14 days of coverage. Check feed_info and new seasonal timetable availability."
  namespace           = "WSF/Ingest"
  metric_name         = "KitsapShortHorizon"
  statistic           = "Maximum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [var.alarms_topic_arn]
  ok_actions          = [var.alarms_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "kitsap_fleet_gap" {
  alarm_name          = "wsf-prod-kitsap-fleet-gap"
  alarm_description   = "No Kitsap fleet publication in five minutes. Check the tracker and /aws/lambda/wsf-prod-ingest-kitsap-realtime."
  namespace           = "WSF/Ingest"
  metric_name         = "KitsapFleetOK"
  statistic           = "Sum"
  period              = 60
  evaluation_periods  = 5
  threshold           = 1
  comparison_operator = "LessThanThreshold"
  treat_missing_data  = "breaching"
  alarm_actions       = [var.alarms_topic_arn]
  ok_actions          = [var.alarms_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "kitsap_identity" {
  alarm_name          = "wsf-prod-kitsap-unresolved-identity"
  alarm_description   = "Unidentified Fast Ferry on an assigned route in 3 of 5 minutes. Check KitsapIdentity in /aws/lambda/wsf-prod-ingest-kitsap-realtime and verify the ID against the fleet before mapping it."
  namespace           = "WSF/Ingest"
  metric_name         = "KitsapUnresolvedIdentity"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 5
  datapoints_to_alarm = 3
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [var.alarms_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "kitsap_assignment_lookup" {
  alarm_name          = "wsf-prod-kitsap-assignment-lookup"
  alarm_description   = "Kitsap trip checks cannot read the timetable. GPS is still published. Check schedule freshness and S3 access in /aws/lambda/wsf-prod-ingest-kitsap-realtime."
  namespace           = "WSF/Ingest"
  metric_name         = "KitsapAssignmentLookupFailed"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 5
  datapoints_to_alarm = 3
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [var.alarms_topic_arn]
}
