# modules/logs-bucket/variables.tf
variable "name"      { type = string }
variable "retention" {
  type    = number
  default = 90
  validation {
    condition     = var.retention >= 1 && var.retention <= 3650
    error_message = "retention must be between 1 and 3650 days."
  }
}
variable "tags" {
  type = map(string)
  validation {
    condition     = contains(keys(var.tags), "owner") && contains(keys(var.tags), "env")
    error_message = "tags must include owner and env."
  }
}
