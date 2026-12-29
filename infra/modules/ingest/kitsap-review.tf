# One bounded review period. Share deployment, invocation and delivery with
# ingest, but never give the minute poller permission to send mail.
locals {
  review_name = "wsf-prod-ingest-kitsap-review"
  review_last = "2027-01-05"
}

resource "aws_cloudwatch_log_group" "kitsap_review" {
  name              = "/aws/lambda/${local.review_name}"
  retention_in_days = 30
}

resource "aws_iam_role" "kitsap_review" {
  name               = local.review_name
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy" "kitsap_review" {
  role = aws_iam_role.kitsap_review.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
      Resource = "${aws_cloudwatch_log_group.kitsap_review.arn}:*"
      }, {
      Effect   = "Allow"
      Action   = "logs:FilterLogEvents"
      Resource = "${aws_cloudwatch_log_group.kitsap["realtime"].arn}:*"
      }, {
      Effect   = "Allow"
      Action   = "sns:Publish"
      Resource = var.alarms_topic_arn
    }]
  })
}

resource "aws_lambda_function" "kitsap_review" {
  function_name    = local.review_name
  role             = aws_iam_role.kitsap_review.arn
  runtime          = "python3.12"
  architectures    = ["arm64"]
  handler          = "wsf_ingest.kitsap.review.lambda_handler"
  filename         = var.lambda_zip_path
  source_code_hash = filebase64sha256(var.lambda_zip_path)
  memory_size      = 512
  timeout          = 300
  environment {
    variables = {
      REALTIME_LOG = aws_cloudwatch_log_group.kitsap["realtime"].name
      TOPIC        = var.alarms_topic_arn
      LAST_DAY     = local.review_last
    }
  }
  depends_on = [aws_iam_role_policy.kitsap_review]
}

resource "aws_lambda_function_event_invoke_config" "kitsap_review" {
  function_name                = aws_lambda_function.kitsap_review.function_name
  maximum_retry_attempts       = 2
  maximum_event_age_in_seconds = 3600
  destination_config {
    on_failure {
      destination = var.alarms_topic_arn
    }
  }
}

resource "aws_scheduler_schedule" "kitsap_review" {
  name = local.review_name
  # Give the 09:00 cutoff five minutes for log delivery.
  schedule_expression          = "cron(5 9 * * ? *)"
  schedule_expression_timezone = "America/Los_Angeles"
  start_date                   = "2026-12-30T17:00:00Z"
  end_date                     = "${local.review_last}T18:00:00Z"
  flexible_time_window {
    mode = "OFF"
  }
  target {
    arn      = aws_lambda_function.kitsap_review.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = <<-JSON
      {"scheduled":"<aws.scheduler.scheduled-time>"}
    JSON
    retry_policy {
      maximum_event_age_in_seconds = 3600
      maximum_retry_attempts       = 3
    }
  }
  depends_on = [aws_iam_role_policy.scheduler_invoke, aws_lambda_function_event_invoke_config.kitsap_review]
}
