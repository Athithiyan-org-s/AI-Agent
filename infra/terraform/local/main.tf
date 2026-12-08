locals {
  public_env = {
    SUPABASE_URL        = var.supabase_origin
    SUPABASE_PUBLIC_KEY = var.supabase_public_key
  }
  metrics_env = var.metrics_token_file == "" ? {} : {
    THINKFRAME_METRICS_ENABLED    = "true"
    THINKFRAME_METRICS_TOKEN_FILE = "/run/secrets/metrics-token"
  }
  metrics_mount = var.metrics_token_file == "" ? [] : [{
    source = var.metrics_token_file
    target = "/run/secrets/metrics-token"
    ro     = true
  }]
  core_mounts = concat(local.metrics_mount,
    var.enable_coordination ? [{ source = var.redis_socket_dir, target = "/run/thinkframe/redis", ro = true }] : [],
    var.enable_tools ? [{ source = var.tool_socket_dir, target = "/run/thinkframe/tools", ro = true }] : []
  )
  base_services = {
    core = {
      network = "host"
      command = ["python", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000", "--no-access-log", "--no-proxy-headers"]
      env = merge(local.public_env, local.metrics_env, {
        PYTHON_OFFLINE_EXECUTION_ENABLED      = "false"
        PYTHON_GEMINI_BYOK_ENABLED            = "false"
        PYTHON_GEMINI_LIVE_EXECUTION_ENABLED  = "false"
        PYTHON_VAULT_RUNTIME_ENABLED         = "false"
        PYTHON_CORE_WRITES_ENABLED           = "false"
        THINKFRAME_REDIS_ENABLED             = tostring(var.enable_coordination)
        THINKFRAME_REDIS_NAMESPACE           = var.environment
        THINKFRAME_RUST_TOOLS_ENABLED        = tostring(var.enable_tools)
      })
      mounts = local.core_mounts
      memory = 512
    }
    web = {
      network = "host"
      command = ["python", "-m", "uvicorn", "python_web:app", "--host", "127.0.0.1", "--port", "8010", "--no-access-log", "--no-proxy-headers"]
      env = merge(local.public_env, {
        PYTHON_WEB_ORIGIN                = "http://127.0.0.1:8010"
        PYTHON_WEB_CORE_URL              = "http://127.0.0.1:8000"
        PYTHON_OFFLINE_EXECUTION_ENABLED = "false"
        PYTHON_GEMINI_BYOK_ENABLED       = "false"
      })
      mounts = []
      memory = 512
    }
    gateway = {
      network = "host"
      command = []
      env = merge(local.metrics_env, {
        THINKFRAME_GATEWAY_LISTEN          = "127.0.0.1:8080"
        THINKFRAME_GATEWAY_UPSTREAM        = "http://127.0.0.1:8000"
        THINKFRAME_GATEWAY_TRANSPORT       = "http"
        THINKFRAME_GATEWAY_WRITES_ENABLED  = "false"
        THINKFRAME_GATEWAY_STREAMS_ENABLED = "false"
      })
      mounts = local.metrics_mount
      memory = 128
    }
  }
  optional_services = {
    for name, service in {
      redis = {
        network = "none"
        command = ["redis-server", "--port", "0", "--unixsocket", "/run/thinkframe/redis/redis.sock", "--unixsocketperm", "600", "--save", "", "--appendonly", "no", "--maxmemory", "16mb", "--maxmemory-policy", "allkeys-lru"]
        env     = {}
        mounts  = [{ source = var.redis_socket_dir, target = "/run/thinkframe/redis", ro = false }]
        memory  = 64
      }
      tools = {
        network = "none"
        command = []
        env     = {}
        mounts  = [{ source = var.tool_socket_dir, target = "/run/thinkframe/tools", ro = false }]
        memory  = 64
      }
    } : name => service if (name == "redis" && var.enable_coordination) || (name == "tools" && var.enable_tools)
  }
  services = merge(local.base_services, local.optional_services)
}

resource "docker_image" "service" {
  for_each     = local.services
  name         = var.images[each.key]
  keep_locally = true
}

resource "docker_container" "service" {
  for_each     = local.services
  name         = "thinkframe-${var.environment}-${each.key}"
  image        = docker_image.service[each.key].image_id
  network_mode = each.value.network
  user         = "65532:65532"
  command      = length(each.value.command) == 0 ? null : each.value.command
  env          = [for name, value in each.value.env : "${name}=${value}"]
  read_only    = true
  privileged   = false
  security_opts = ["no-new-privileges:true"]
  memory        = each.value.memory
  pids_limit    = 128
  tmpfs         = each.key == "redis" ? { "/tmp" = "rw,noexec,nosuid,size=16m", "/data" = "rw,noexec,nosuid,size=16m" } : { "/tmp" = "rw,noexec,nosuid,size=16m" }
  restart       = "no"
  start         = var.start_services
  must_run      = var.start_services
  remove_volumes = false

  capabilities { drop = ["ALL"] }

  labels {
    label = "com.thinkframe.environment"
    value = var.environment
  }

  dynamic "mounts" {
    for_each = each.value.mounts
    content {
      type      = "bind"
      source    = mounts.value.source
      target    = mounts.value.target
      read_only = mounts.value.ro
    }
  }

  lifecycle {
    precondition {
      condition     = terraform.workspace == var.environment
      error_message = "Select a dedicated Terraform workspace matching the environment."
    }
    precondition {
      condition = (!var.enable_coordination || startswith(var.redis_socket_dir, "/")) &&
                  (!var.enable_tools || startswith(var.tool_socket_dir, "/")) &&
                  (var.metrics_token_file == "" || startswith(var.metrics_token_file, "/"))
      error_message = "Socket and secret references must be operator-provisioned absolute paths."
    }
  }
}

output "preview" {
  value = {
    environment = var.environment
    web         = "http://127.0.0.1:8010"
    gateway     = "http://127.0.0.1:8080"
    started     = var.start_services
  }
}
