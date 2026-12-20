package terraform.governance
import rego.v1

# 1) mandatory tags on created buckets
deny contains msg if {
  some r in input.resource_changes
  r.type == "aws_s3_bucket"
  "create" in r.change.actions
  not r.change.after.tags.owner
  msg := sprintf("%s: owner tag missing", [r.address])
}

# 2) SSH open to the world
deny contains msg if {
  some r in input.resource_changes
  r.type == "aws_security_group"
  some rule in r.change.after.ingress
  rule.from_port <= 22
  rule.to_port >= 22
  "0.0.0.0/0" in rule.cidr_blocks
  msg := sprintf("%s: port 22 open to 0.0.0.0/0", [r.address])
}
opa eval --format pretty -i plan.json -d policies/ "data.terraform.governance.deny"
# or: conftest test plan.json -p policies/
