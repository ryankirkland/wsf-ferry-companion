# Public MCP reads the same CloudFront snapshots as the website. It has no
# access to the account API, private buckets, WSDOT credentials or databases.
variable "mcp_zip_path" {
  type = string
}

resource "aws_cloudwatch_log_group" "mcp" {
  name              = "/aws/lambda/wsf-prod-mcp"
  retention_in_days = 14
}

resource "aws_iam_role" "mcp" {
  name = "wsf-prod-mcp"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "mcp" {
  role = aws_iam_role.mcp.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["ssm:GetParameter"]
      Resource = aws_ssm_parameter.network_key.arn
      }, {
      Effect   = "Allow"
      Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
      Resource = "${aws_cloudwatch_log_group.mcp.arn}:*"
    }]
  })
}

resource "aws_lambda_function" "mcp" {
  function_name                  = "wsf-prod-mcp"
  role                           = aws_iam_role.mcp.arn
  runtime                        = "python3.12"
  architectures                  = ["arm64"]
  handler                        = "gateway.handler"
  filename                       = var.mcp_zip_path
  source_code_hash               = filebase64sha256(var.mcp_zip_path)
  timeout                        = 24
  memory_size                    = 512
  reserved_concurrent_executions = 4
  depends_on                     = [aws_iam_role_policy.mcp]

  environment {
    variables = { NETWORK_KEY = aws_ssm_parameter.network_key.name }
  }
}

resource "aws_apigatewayv2_integration" "mcp" {
  api_id                 = aws_apigatewayv2_api.api.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.mcp.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "mcp" {
  for_each  = toset(["POST /mcp", "GET /mcp", "DELETE /mcp", "GET /mcp/server-card"])
  api_id    = aws_apigatewayv2_api.api.id
  route_key = each.value
  target    = "integrations/${aws_apigatewayv2_integration.mcp.id}"
}

resource "aws_lambda_permission" "mcp" {
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.mcp.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.api.execution_arn}/*/*/mcp*"
}
