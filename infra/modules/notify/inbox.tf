# Raw messages never share a bucket with public snapshots. SES writes before
# invoking receive, so a failed forwarding attempt can be retried.
resource "aws_s3_bucket" "inbox" {
  bucket = "wsf-prod-inbox-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "inbox" {
  bucket                  = aws_s3_bucket.inbox.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "inbox" {
  bucket = aws_s3_bucket.inbox.id
  rule {
    id     = "expire-mail"
    status = "Enabled"
    filter {}
    expiration {
      days = 7
    }
  }
}

resource "aws_s3_bucket_policy" "inbox" {
  bucket = aws_s3_bucket.inbox.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ses.amazonaws.com" }
      Action    = "s3:PutObject"
      Resource  = "${aws_s3_bucket.inbox.arn}/*"
      Condition = { StringEquals = { "aws:SourceAccount" = data.aws_caller_identity.current.account_id } }
    }]
  })
  depends_on = [aws_s3_bucket_public_access_block.inbox]
}

resource "aws_iam_role" "inbox" {
  name               = "wsf-prod-inbox"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy" "inbox" {
  role = aws_iam_role.inbox.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = "s3:GetObject", Resource = "${aws_s3_bucket.inbox.arn}/*" },
      { Effect = "Allow", Action = "dynamodb:UpdateItem", Resource = var.table_arn,
      Condition = { "ForAllValues:StringLike" = { "dynamodb:LeadingKeys" = ["INBOUND#*"] } } },
      { Effect = "Allow", Action = "dynamodb:PutItem", Resource = var.table_arn,
      Condition = { "ForAllValues:StringLike" = { "dynamodb:LeadingKeys" = ["REPLY#*"] } } },
      { Effect = "Allow", Action = "ses:SendEmail", Resource = aws_sesv2_email_identity.primary_domain.arn,
        Condition = {
          StringEquals                = { "ses:FromAddress" = "hello@${var.domain_name}" }
          "ForAllValues:StringEquals" = { "ses:Recipients" = [var.support_inbox] }
      } },
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "${aws_cloudwatch_log_group.inbox.arn}:*" }
    ]
  })
}

resource "aws_cloudwatch_log_group" "inbox" {
  name              = "/aws/lambda/wsf-prod-inbox"
  retention_in_days = 14
}

resource "aws_lambda_function" "inbox" {
  function_name    = "wsf-prod-inbox"
  role             = aws_iam_role.inbox.arn
  runtime          = "python3.12"
  architectures    = ["arm64"]
  handler          = "wsf_notify.support.receive"
  filename         = var.lambda_zip_path
  source_code_hash = filebase64sha256(var.lambda_zip_path)
  memory_size      = 256
  timeout          = 30
  environment {
    variables = {
      MAIL_BUCKET   = aws_s3_bucket.inbox.id
      TABLE_NAME    = var.table_name
      SITE_ORIGIN   = "https://${var.domain_name}"
      SUPPORT_INBOX = var.support_inbox
    }
  }
  depends_on = [aws_iam_role_policy.inbox]
}

resource "aws_lambda_permission" "inbox" {
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.inbox.function_name
  principal      = "ses.amazonaws.com"
  source_account = data.aws_caller_identity.current.account_id
}

resource "aws_ses_receipt_rule_set" "inbox" {
  rule_set_name = "wsf-prod-support"
}

resource "aws_ses_receipt_rule" "inbox" {
  name          = "support"
  rule_set_name = aws_ses_receipt_rule_set.inbox.rule_set_name
  recipients    = ["hello@${var.domain_name}", "alerts@${var.domain_name}"]
  enabled       = true
  scan_enabled  = true
  s3_action {
    bucket_name = aws_s3_bucket.inbox.id
    position    = 1
  }
  lambda_action {
    function_arn    = aws_lambda_function.inbox.arn
    invocation_type = "Event"
    position        = 2
  }
  depends_on = [aws_s3_bucket_policy.inbox, aws_lambda_permission.inbox]
}

resource "aws_ses_active_receipt_rule_set" "inbox" {
  rule_set_name = aws_ses_receipt_rule_set.inbox.rule_set_name
  depends_on    = [aws_ses_receipt_rule.inbox]
}

resource "aws_route53_record" "inbox" {
  zone_id    = var.zone_id
  name       = var.domain_name
  type       = "MX"
  ttl        = 300
  records    = ["10 inbound-smtp.us-west-2.amazonaws.com"]
  depends_on = [aws_ses_active_receipt_rule_set.inbox]
}

resource "aws_cloudwatch_metric_alarm" "inbox" {
  alarm_name          = "wsf-prod-inbox-errors"
  alarm_actions       = [var.alarms_topic_arn]
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  statistic           = "Sum"
  dimensions          = { FunctionName = aws_lambda_function.inbox.function_name }
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  evaluation_periods  = 1
  period              = 300
  treat_missing_data  = "notBreaching"
}
