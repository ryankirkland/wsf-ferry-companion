# Shared metadata, subscriptions and alert delivery state. PITR protects
# subscriptions. TTL cleans up deduplication and retired departure rows.
resource "aws_dynamodb_table" "hot" {
  name                        = "wsf-prod-hot"
  billing_mode                = "PAY_PER_REQUEST"
  hash_key                    = "PK"
  range_key                   = "SK"
  deletion_protection_enabled = true

  point_in_time_recovery {
    enabled = true
  }

  attribute {
    name = "PK"
    type = "S"
  }

  attribute {
    name = "SK"
    type = "S"
  }

  ttl {
    attribute_name = "expires_at"
    enabled        = true
  }
}
