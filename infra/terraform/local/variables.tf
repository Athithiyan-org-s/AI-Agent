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

# Explicit opt-in local features. No hosted inference or production resources.
variable "enable_workspace_writes" {
  type    = bool
  default = false
}
variable "enable_invitations" {
  type        = bool
  default     = false
  description = "Loopback manual invitation preview; never sends email. Requires enable_workspace_writes."
}
variable "enable_approvals" {
  type    = bool
  default = false
}
variable "enable_workflows" {
  type    = bool
  default = false
}
variable "enable_workflow_schedules" {
  type    = bool
  default = false
}
variable "local_model" {
  type = object({
    backend = string
    artifact = string
    manifest = optional(string, "")
    sha256 = string
    token_file = string
    durable = optional(bool, false)
    langgraph = optional(bool, false)
  })
  default = null
  validation {
    condition = var.local_model == null ? true : (
      contains(["gguf", "torch"], var.local_model.backend) &&
      startswith(var.local_model.artifact, "/") &&
      startswith(var.local_model.token_file, "/") &&
      can(regex("^[a-f0-9]{64}$", var.local_model.sha256)) &&
      (var.local_model.backend == "gguf" || startswith(var.local_model.manifest, "/")) &&
      (!var.local_model.langgraph || var.local_model.durable)
    )
    error_message = "Supply explicit local model type, absolute mounted paths and approved SHA-256."
  }
}
variable "semantic_model" {
  type = object({
    directory = string
    revision  = string
  })
  default = null
  validation {
    condition = var.semantic_model == null ? true : (
      startswith(var.semantic_model.directory, "/") && can(regex("^[0-9a-f]{40}$", var.semantic_model.revision))
    )
    error_message = "Supply the approved local embedding snapshot directory and exact revision."
  }
}
variable "worker_secret_files" {
  type        = map(string)
  description = "Absolute mounted service-role token file references; secret contents never enter Terraform."
  default     = {}
  validation {
    condition = alltrue([for key, path in var.worker_secret_files :
      contains(["workflow-worker", "local-worker", "knowledge-worker", "dispatch-worker"], key) && startswith(path, "/")
    ])
    error_message = "Only designated worker secret file paths are accepted."
  }
}
variable "grpc_tls" {
  type = object({
    ca          = string
    client_cert = string
    client_key  = string
    server_cert = string
    server_key  = string
  })
  default = null
  validation {
    condition = var.grpc_tls == null ? true : alltrue([
      for path in values(var.grpc_tls) : startswith(path, "/")
    ])
    error_message = "Supply absolute operator-provisioned mTLS file paths."
  }
}

variable "enable_dispatch" {
  type = bool
  default = false
  description = "Enable the local transactional outbox relay after the generated schema migration is installed."
}

variable "redis_cache_revision" {
  type = string
  default = ""
  description = "Optional SHA-256 deployment generation for five-second display health cache."
  validation {
    condition = var.redis_cache_revision == "" || can(regex("^[a-f0-9]{64}$",var.redis_cache_revision))
    error_message = "Use an approved deployment generation or leave caching disabled."
  }
}
