variable "environment" {
  type = string
  validation {
    condition     = contains(["development", "staging"], var.environment)
    error_message = "Production hosting requires a separate owner-approved module."
  }
}
variable "docker_host" {
  type        = string
  description = "Dedicated local Linux Docker Unix socket; no remote TCP daemon."
  default     = "unix:///var/run/docker.sock"
  validation {
    condition     = can(regex("^unix:///[^\\r\\n]+$", var.docker_host))
    error_message = "Use the approved local Unix socket."
  }
}
variable "images" {
  description = "Approved immutable image references, never mutable tags."
  type        = map(string)
  validation {
    condition = alltrue([
      for image in values(var.images) : can(regex("@sha256:[0-9a-f]{64}$", image))
    ]) && alltrue([for k in ["core", "web", "gateway"] : contains(keys(var.images), k)])
    error_message = "Supply immutable core, web and gateway image references."
  }
}
variable "supabase_origin" {
  type    = string
  default = "http://127.0.0.1:55433"
  validation {
    condition     = can(regex("^http://(127\\.0\\.0\\.1|localhost):[0-9]{1,5}$", var.supabase_origin))
    error_message = "The local preview uses a separately provisioned loopback Supabase project."
  }
}
variable "supabase_public_key" {
  type        = string
  description = "Public publishable key only, not a service-role or provider secret."
  validation {
    condition     = startswith(var.supabase_public_key, "sb_publishable_")
    error_message = "Use a modern Supabase publishable key."
  }
}
variable "start_services" {
  type        = bool
  default     = false
  description = "False creates stopped containers only. Any apply/start requires approval."
}
variable "enable_coordination" {
  type    = bool
  default = false
}
variable "enable_tools" {
  type    = bool
  default = false
}
variable "redis_socket_dir" {
  type    = string
  default = ""
}
variable "tool_socket_dir" {
  type    = string
  default = ""
}
variable "metrics_token_file" {
  type        = string
  default     = ""
  description = "Absolute path to an operator-owned secret file. Its contents never enter state."
}
