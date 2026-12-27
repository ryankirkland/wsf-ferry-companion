# Independent sender so a broken public path cannot report its own success.
# No access to visitor data or permission to invoke the collector directly.
resource "aws_iam_role" "events_probe" {
  name               = "wsf-prod-analytics-events-probe"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "events_probe_logs" {
  role       = aws_iam_role.events_probe.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_cloudwatch_log_group" "events_probe" {
  name              = "/aws/lambda/wsf-prod-analytics-events-probe"
  retention_in_days = 30
}

resource "aws_lambda_function" "events_probe" {
  function_name    = "wsf-prod-analytics-events-probe"
  role             = aws_iam_role.events_probe.arn
  runtime          = "python3.12"
  architectures    = ["arm64"]
  handler          = "wsf_analytics.events_probe.lambda_handler"
  s3_bucket        = var.raw_bucket_name
  s3_key           = var.lambda_zip_s3_key
  source_code_hash = filebase64sha256(var.lambda_zip_path)
  memory_size      = 128
  timeout          = 25

  environment {
    variables = { SITE_DOMAIN = var.domain_name }
  }

  depends_on = [aws_cloudwatch_log_group.events_probe, aws_iam_role_policy_attachment.events_probe_logs]
}

resource "aws_scheduler_schedule" "events_probe" {
  name                = "wsf-prod-analytics-events-probe"
  schedule_expression = "cron(5/10 * * * ? *)"

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.events_probe.arn
    role_arn = aws_iam_role.scheduler.arn

    retry_policy {
      maximum_retry_attempts = 0
    }
  }

  depends_on = [aws_iam_role_policy.scheduler, aws_lambda_function.events]
}
