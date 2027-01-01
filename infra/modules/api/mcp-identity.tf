# A write-only SecureString keeps key material out of plans, state and Lambda config.
ephemeral "random_password" "network_key" {
  length  = 48
  special = false
}

resource "aws_ssm_parameter" "network_key" {
  name             = "/wsf/prod/mcp/network-key"
  type             = "SecureString"
  value_wo         = ephemeral.random_password.network_key.result
  value_wo_version = 1
}
