package com.thinkframe.mobile

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import java.net.URI
import java.net.URL
import java.util.UUID
import javax.net.ssl.HttpsURLConnection

data class Workspace(val id: String, val name: String, val role: String)

class NativeApi(context: Context) {
    private val store = SecureSession(context.applicationContext)
    private val mutex = Mutex()
    private var session: Session? = null

    private fun endpoint(origin: String, path: String, query: String? = null): URL {
        val uri = URI(origin)
        require(uri.scheme == "https" && uri.host != null && uri.userInfo == null &&
            (uri.path.isNullOrEmpty() || uri.path == "/") && uri.query == null && uri.fragment == null)
        return URI("https", null, uri.host, uri.port, path, query, null).toURL()
    }
    private fun publicKey(): String = BuildConfig.SUPABASE_PUBLIC_KEY.also {
        require(it.startsWith("sb_publishable_") && it.length in 16..512)
    }
    private fun request(url: URL, method: String = "GET", bearer: String? = null,
                        key: String? = null, body: JSONObject? = null): String {
        val connection = url.openConnection() as HttpsURLConnection
        try {
            connection.requestMethod = method
            connection.instanceFollowRedirects = false
            connection.connectTimeout = 5000
            connection.readTimeout = 75000
            connection.useCaches = false
            connection.setRequestProperty("Accept", "application/json")
            bearer?.let { connection.setRequestProperty("Authorization", "Bearer $it") }
            key?.let { connection.setRequestProperty("apikey", it) }
            if (body != null) {
                connection.doOutput = true
                val bytes = body.toString().encodeToByteArray()
                connection.setRequestProperty("Content-Type", "application/json")
                connection.setFixedLengthStreamingMode(bytes.size)
                connection.outputStream.use { it.write(bytes) }
            }
            require(connection.responseCode in 200..299)
            return connection.inputStream.use { input ->
                val output = java.io.ByteArrayOutputStream()
                val buffer = ByteArray(8192)
                while (true) {
                    val n = input.read(buffer)
                    if (n < 0) break
                    require(output.size() + n <= 2 * 1024 * 1024)
                    output.write(buffer, 0, n)
                }
                output.toByteArray().decodeToString()
            }
        } finally { connection.disconnect() }
    }
    private fun token(grant: String, body: JSONObject) {
        val result = JSONObject(request(endpoint(BuildConfig.SUPABASE_ORIGIN, "/auth/v1/token",
            "grant_type=$grant"), "POST", key = publicKey(), body = body))
        val access = result.getString("access_token")
        val refresh = result.getString("refresh_token")
        val seconds = result.getInt("expires_in")
        require(seconds in 1..86400 && listOf(access, refresh).all {
            it.length in 1..16384 && it.all { ch -> ch.code in 33..126 }
        })
        val next = Session(access, refresh, System.currentTimeMillis() + seconds * 1000L)
        store.save(next)
        session = next
    }
    private fun access(): String {
        val old = checkNotNull(session)
        if (old.expiresAt - System.currentTimeMillis() <= 60000) {
            try { token("refresh_token", JSONObject().put("refresh_token", old.refresh)) }
            catch (error: Exception) { session = null; store.clear(); throw error }
        }
        return checkNotNull(session).access
    }
    suspend fun restore(): Boolean = withContext(Dispatchers.IO) {
        mutex.withLock { session = store.load(); session != null }
    }
    suspend fun signIn(email: String, password: String) = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(email.length in 1..320 && password.length in 1..1024)
            token("password", JSONObject().put("email", email).put("password", password))
        }
    }
    suspend fun workspaces(): List<Workspace> = withContext(Dispatchers.IO) {
        mutex.withLock {
            val rows = JSONObject(request(endpoint(BuildConfig.API_ORIGIN, "/v1/workspaces"),
                bearer = access())).getJSONArray("workspaces")
            require(rows.length() <= 1000)
            val seen = mutableSetOf<String>()
            (0 until rows.length()).map { index ->
                val row = rows.getJSONObject(index)
                val id = UUID.fromString(row.getString("workspace_id")).toString()
                require(seen.add(id) && row.getString("status") == "active")
                val workspace = row.optJSONObject("workspaces")
                require(workspace == null || UUID.fromString(workspace.getString("id")).toString() == id)
                Workspace(id, workspace?.getString("name") ?: "Workspace", row.getString("role"))
            }
        }
    }
    suspend fun localChat(workspace: String, prompt: String): String = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(prompt.isNotBlank() && prompt.encodeToByteArray().size <= 4096)
            val body = JSONObject().put("workspace_id", UUID.fromString(workspace).toString())
                .put("max_output_tokens", 256).put("messages", JSONArray().put(
                    JSONObject().put("role", "user").put("content", prompt)))
            val reply = JSONObject(request(endpoint(BuildConfig.API_ORIGIN, "/v1/local/chat"),
                "POST", access(), body = body))
            require(reply.getString("cost_status") == "local_no_provider_charge")
            reply.getString("text").also { require(it.encodeToByteArray().size <= 32768) }
        }
    }
    suspend fun signOut() = withContext(Dispatchers.IO) {
        mutex.withLock {
            val old = session
            session = null
            store.clear()
            if (old != null) runCatching {
                request(endpoint(BuildConfig.SUPABASE_ORIGIN, "/auth/v1/logout", "scope=local"),
                    "POST", old.access, publicKey())
            }
            Unit
        }
    }
}
