package com.thinkframe.mobile

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import java.io.ByteArrayOutputStream
import java.io.BufferedInputStream
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject
import java.net.URI
import java.net.URL
import java.util.UUID
import javax.net.ssl.HttpsURLConnection

data class Workspace(val id: String, val name: String, val role: String, val kind: String = "")
data class LocalCompletion(val text:String,val outputTokens:Int)

data class LocalRun(val id: String,val mode: String,val state: String,val prompt: String,val answer: String?,val error: String?,val actor: String) {
    val active: Boolean get() = state == "queued" || state == "running"
}

data class GeminiConnection(val state: String, val revision: Int, val model: String?)
data class GeminiRun(val id: String, val state: String, val prompt: String, val model: String,
    val maxOutput: Int, val answerState: String, val answer: String?, val outputTokens: Int?, val error: String?,val actor: String) {
    val active: Boolean get() = state == "queued" || state == "running"
}

class NativeApi(context: Context) {
    private val store = SecureSession(context.applicationContext)
    private val drafts=DeviceDraftStore(context.applicationContext)
    private var unlockedDraft:DraftScope?=null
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
            unlockedDraft=null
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
                Workspace(id, workspace?.getString("name") ?: "Workspace", row.getString("role"),workspace?.optString("kind") ?: "")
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
    private fun localRunRequest(workspace: String, body: JSONObject): String {
        body.put("workspace_id", UUID.fromString(workspace).toString())
        return request(endpoint(BuildConfig.API_ORIGIN,"/v1/local/runs"),"POST",access(),body=body)
    }
    private fun decodeLocalRun(row: JSONObject, workspace: String): LocalRun {
        val id=UUID.fromString(row.getString("id")).toString()
        require(row.getString("resource_id")==id && row.getString("workspace_id")==workspace && row.getString("kind")=="local_chat")
        val mode=row.getString("mode")
        val state=row.getString("state")
        val prompt=row.getString("prompt")
        require(mode in setOf("chat","team") && state in setOf("queued","running","succeeded","failed","cancelled","reconciliation_required"))
        require(prompt.encodeToByteArray().size<=4000)
        val result=row.optJSONObject("result")
        require((state=="succeeded")==(result!=null))
        val answer=result?.let {
            require(it.getString("cost_status")=="local_no_provider_charge")
            it.getString("text").also { text -> require(text.encodeToByteArray().size<=12000) }
        }
        return LocalRun(id,mode,state,prompt,answer,row.optString("error_code").takeUnless { it=="null" || it.isEmpty() },UUID.fromString(row.getString("actor_id")).toString())
    }
    suspend fun localRuns(workspace: String): List<LocalRun> = withContext(Dispatchers.IO) {
        mutex.withLock {
            val rows=JSONArray(localRunRequest(workspace,JSONObject().put("operation","list")))
            require(rows.length()<=10)
            val results=(0 until rows.length()).map { decodeLocalRun(rows.getJSONObject(it),workspace) }
            require(results.map { it.id }.toSet().size==results.size)
            results
        }
    }
    suspend fun submitLocalRun(workspace: String,id: String,prompt: String,mode: String,parent: String?): LocalRun = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(mode in setOf("chat","team") && prompt.isNotBlank() &&
                prompt.encodeToByteArray().size<=(if (mode=="team") 2000 else 4000) && (mode=="chat" || parent==null))
            val body=JSONObject().put("operation","submit").put("id",UUID.fromString(id).toString())
                .put("mode",mode).put("prompt",prompt).put("max_output",256)
            parent?.let { body.put("parent_id",UUID.fromString(it).toString()) }
            val row=JSONObject(localRunRequest(workspace,body))
            val value=decodeLocalRun(row,workspace)
            require(value.id==id && value.mode==mode && value.prompt==prompt &&
                (if (row.isNull("parent_id")) null else row.getString("parent_id"))==parent)
            value
        }
    }
    suspend fun cancelLocalRun(workspace: String,id: String) = withContext(Dispatchers.IO) {
        mutex.withLock {
            val data=JSONObject(localRunRequest(workspace,JSONObject().put("operation","cancel").put("id",UUID.fromString(id).toString())))
            require(data.getString("status") in setOf("CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"))
        }
    }
    suspend fun forgetLocalRun(workspace: String,id: String) = withContext(Dispatchers.IO) {
        mutex.withLock {
            val data=JSONObject(localRunRequest(workspace,JSONObject().put("operation","forget").put("id",UUID.fromString(id).toString())))
            require(data.getBoolean("removed"))
        }
    }
    private fun connectionRequest(workspace: String, method: String = "GET", body: JSONObject? = null): GeminiConnection {
        val path="/v1/workspaces/"+UUID.fromString(workspace).toString()+"/gemini-connection"
        val row=JSONObject(request(endpoint(BuildConfig.API_ORIGIN,path),method,access(),body=body))
        val state=row.getString("state")
        val revision=row.getInt("revision")
        val model=if(row.isNull("model_id")) null else row.getString("model_id")
        require(state in setOf("disconnected","pending_verification","credential_verified","verification_expired") && revision>=0 &&
            !row.getBoolean("inference_enabled") && (model==null || Regex("^models/[a-zA-Z0-9._-]{1,193}$").matches(model)))
        return GeminiConnection(state,revision,model)
    }
    suspend fun geminiConnection(workspace: String): GeminiConnection = withContext(Dispatchers.IO) {
        mutex.withLock { connectionRequest(workspace) }
    }
    suspend fun saveGeminiConnection(workspace: String,revision: Int,key: String): GeminiConnection = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(revision in 0 until Int.MAX_VALUE && key.length in 16..4096 && key.all { it.code in 33..126 })
            connectionRequest(workspace,"PUT",JSONObject().put("revision",revision).put("api_key",key)).also {
                require(it.revision==revision+1 && it.state=="pending_verification")
            }
        }
    }
    suspend fun disconnectGeminiConnection(workspace: String,revision: Int): GeminiConnection = withContext(Dispatchers.IO) {
        mutex.withLock { connectionRequest(workspace,"DELETE",JSONObject().put("revision",revision)).also { require(it.state=="disconnected") } }
    }
    private fun geminiRequest(workspace: String,body: JSONObject): String {
        body.put("workspace_id",UUID.fromString(workspace).toString())
        return request(endpoint(BuildConfig.API_ORIGIN,"/v1/gemini/chats"),"POST",access(),body=body)
    }
    private fun decodeGeminiRun(row: JSONObject,workspace: String): GeminiRun {
        val id=UUID.fromString(row.getString("id")).toString()
        val state=row.getString("state")
        val answerState=row.getString("answer_state")
        val prompt=row.getString("prompt")
        val model=row.getString("model_id")
        val maxOutput=row.getInt("max_output")
        require(row.getString("workspace_id")==workspace && row.getString("kind")=="gemini_chat" &&
            state in setOf("queued","running","succeeded","failed","cancelled","reconciliation_required") &&
            answerState in setOf("not_available","accounting_pending","available") &&
            prompt.encodeToByteArray().size in 1..4000 && maxOutput in 1..512 &&
            Regex("^models/[a-zA-Z0-9._-]{1,193}$").matches(model))
        val answer=if(row.isNull("answer")) null else row.getString("answer")
        val usage=row.optJSONObject("usage")
        val tokens=if(answerState=="available") {
            require(state=="succeeded" && answer!=null && answer.isNotBlank() && answer.encodeToByteArray().size<=12000 && usage!=null)
            val i=usage.getInt("input_tokens"); val o=usage.getInt("output_tokens"); val t=usage.getInt("total_tokens")
            require(usage.getString("cost_status")=="zero_verified" && i in 0..1000000 && o in 1..maxOutput && t in 1..1000000 && t>=i+o)
            o
        } else {
            require(answer==null && usage==null && ((state=="succeeded")== (answerState=="accounting_pending")))
            null
        }
        return GeminiRun(id,state,prompt,model,maxOutput,answerState,answer,tokens,row.optString("error_code").takeUnless { it.isEmpty() || it=="null" },UUID.fromString(row.getString("actor_id")).toString())
    }
    suspend fun geminiRuns(workspace: String): List<GeminiRun> = withContext(Dispatchers.IO) {
        mutex.withLock {
            val rows=JSONArray(geminiRequest(workspace,JSONObject().put("operation","list")))
            require(rows.length()<=10)
            (0 until rows.length()).map { decodeGeminiRun(rows.getJSONObject(it),workspace) }.also { require(it.map { row->row.id }.toSet().size==it.size) }
        }
    }
    suspend fun readGeminiRun(workspace: String,id: String): GeminiRun = withContext(Dispatchers.IO) {
        mutex.withLock {
            decodeGeminiRun(JSONObject(geminiRequest(workspace,JSONObject().put("operation","read").put("id",UUID.fromString(id).toString()))),workspace)
                .also { require(it.id==id) }
        }
    }
    suspend fun submitGeminiRun(workspace: String,id: String,prompt: String,consent: Boolean): GeminiRun = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(consent && prompt.isNotBlank() && prompt.encodeToByteArray().size in 1..4000)
            val body=JSONObject().put("operation","submit").put("id",UUID.fromString(id).toString())
                .put("prompt",prompt).put("max_output",256).put("consent",true)
            decodeGeminiRun(JSONObject(geminiRequest(workspace,body)),workspace)
                .also { require(it.id==id && it.prompt==prompt && it.maxOutput==256) }
        }
    }
    suspend fun cancelGeminiRun(workspace: String,id: String) = withContext(Dispatchers.IO) {
        mutex.withLock {
            val row=JSONObject(geminiRequest(workspace,JSONObject().put("operation","cancel").put("id",UUID.fromString(id).toString())))
            require(row.getString("status") in setOf("CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"))
        }
    }
    suspend fun forgetGeminiRun(workspace: String,id: String) = withContext(Dispatchers.IO) {
        mutex.withLock {
            val row=JSONObject(geminiRequest(workspace,JSONObject().put("operation","forget").put("id",UUID.fromString(id).toString())))
            require(row.getBoolean("removed"))
        }
    }
    // Read-only snapshots over the existing private HTTPS ingress. The
    // session lock protects token refresh, not the long-lived connection.
    private suspend fun runEvents(path:String,workspace:String,snapshot:suspend(JSONObject)->Boolean) {
        val canonical=UUID.fromString(workspace).toString()
        val bearer=mutex.withLock{access()}
        val connection=endpoint(BuildConfig.API_ORIGIN,path,"workspace_id=$canonical").openConnection() as HttpsURLConnection
        try {
            connection.requestMethod="GET"
            connection.instanceFollowRedirects=false
            connection.connectTimeout=5000
            connection.readTimeout=12000
            connection.useCaches=false
            connection.setRequestProperty("Accept","text/event-stream")
            connection.setRequestProperty("Accept-Encoding","identity")
            connection.setRequestProperty("Authorization","Bearer $bearer")
            val status=connection.responseCode
            if(status==401||status==403)throw SecurityException("Run access denied")
            require(status==200 && connection.contentType?.substringBefore(';')?.trim()?.lowercase()=="text/event-stream" &&
                (connection.contentEncoding?:"identity").lowercase()=="identity")
            var total=0
            var count=0
            var seen=false
            var data:String?=null
            var event:String?=null
            val line=ByteArrayOutputStream()
            val deadline=System.nanoTime()+35_000_000_000L
            BufferedInputStream(connection.inputStream).use{ input->
                while(true){
                    currentCoroutineContext().ensureActive()
                    val byte=input.read()
                    if(byte<0)break
                    total++
                    require(total<=4*1024*1024 && System.nanoTime()<deadline)
                    if(byte!=10){
                        require(line.size()<256*1024)
                        line.write(byte)
                        continue
                    }
                    val value=line.toByteArray().decodeToString(throwOnInvalidSequence=true).removeSuffix("\r")
                    line.reset()
                    when {
                        value.isEmpty()->{
                            val payload=data
                            if(payload!=null){
                                require(++count<=64)
                                when(event){
                                    null->{seen=true;if(snapshot(JSONObject(payload)))return}
                                    "reconnect"->{require(seen&&payload=="{}");return}
                                    "unavailable"->throw SecurityException("Run access unavailable")
                                    else->error("Invalid run event")
                                }
                            }else require(event==null)
                            data=null;event=null
                        }
                        value.startsWith("data: ")->{require(data==null);data=value.substring(6)}
                        value.startsWith("event: ")->{
                            require(event==null)
                            event=value.substring(7)
                            require(event=="reconnect"||event=="unavailable")
                        }
                        value==": heartbeat"->Unit
                        else->error("Invalid run event")
                    }
                }
            }
            require(seen && line.size()==0 && data==null && event==null)
        }finally{connection.disconnect()}
    }
    suspend fun watchLocalRun(workspace:String,run:LocalRun,onSnapshot:(LocalRun)->Unit)=withContext(Dispatchers.IO){
        runEvents("/v1/local/runs/"+UUID.fromString(run.id).toString()+"/events",workspace){raw->
            val row=decodeLocalRun(raw,workspace)
            require(row.id==run.id&&row.actor==run.actor&&row.prompt==run.prompt&&row.mode==run.mode)
            withContext(Dispatchers.Main.immediate){onSnapshot(row)}
            !row.active
        }
    }
    suspend fun watchGeminiRun(workspace:String,run:GeminiRun,onSnapshot:(GeminiRun)->Unit)=withContext(Dispatchers.IO){
        runEvents("/v1/gemini/chats/"+UUID.fromString(run.id).toString()+"/events",workspace){raw->
            val row=decodeGeminiRun(raw,workspace)
            require(row.id==run.id&&row.actor==run.actor&&row.prompt==run.prompt&&row.model==run.model&&row.maxOutput==run.maxOutput)
            withContext(Dispatchers.Main.immediate){onSnapshot(row)}
            !row.active&&row.answerState!="accounting_pending"
        }
    }
    suspend fun streamLocalChat(workspace:String,requestId:String,prompt:String,onText:(String)->Unit):LocalCompletion=coroutineScope {
        val canonical=UUID.fromString(workspace).toString()
        val id=UUID.fromString(requestId).toString()
        require(prompt.isNotBlank()&&prompt.encodeToByteArray().size<=4096)
        val bearer=withContext(Dispatchers.IO){mutex.withLock{access()}}
        val url=endpoint(BuildConfig.API_ORIGIN,"/v1/local/chat-stream")
        val connection=url.openConnection() as HttpsURLConnection
        val requestBody=JSONObject().put("workspace_id",canonical).put("request_id",id)
            .put("messages",JSONArray().put(JSONObject().put("role","user").put("content",prompt)))
            .put("max_output_tokens",256).toString().encodeToByteArray()
        suspendCancellableCoroutine<LocalCompletion>{ continuation->
            val job=launch(Dispatchers.IO){
                try {
                    connection.requestMethod="POST"
                    connection.instanceFollowRedirects=false
                    connection.connectTimeout=5000
                    connection.readTimeout=75000
                    connection.useCaches=false
                    connection.setRequestProperty("Authorization","Bearer $bearer")
                    connection.setRequestProperty("Content-Type","application/json")
                    connection.setRequestProperty("Accept","text/event-stream")
                    connection.setRequestProperty("Accept-Encoding","identity")
                    connection.doOutput=true
                    connection.setFixedLengthStreamingMode(requestBody.size)
                    connection.outputStream.use{it.write(requestBody)}
                    require(connection.responseCode==200&&
                        connection.contentType?.substringBefore(';')?.trim()?.lowercase()=="text/event-stream"&&
                        (connection.contentEncoding?:"identity").lowercase()=="identity")
                    var total=0;var sequence=0;var size=0
                    var event:String?=null;var data:String?=null
                    val line=ByteArrayOutputStream()
                    val text=StringBuilder()
                    val deadline=System.nanoTime()+78_000_000_000L
                    val result=BufferedInputStream(connection.inputStream).use{input->
                        var finished:LocalCompletion?=null
                        while(finished==null){
                            currentCoroutineContext().ensureActive()
                            val byte=input.read()
                            require(byte>=0&&++total<=1024*1024&&System.nanoTime()<deadline)
                            if(byte!=10){require(line.size()<256*1024);line.write(byte);continue}
                            val value=line.toByteArray().decodeToString(throwOnInvalidSequence=true).removeSuffix("\r")
                            line.reset()
                            when{
                                value.isEmpty()->{
                                    val row=JSONObject(checkNotNull(data))
                                    require(row.getString("workspace_id")==canonical&&row.getString("request_id")==id&&
                                        row.getInt("sequence")==++sequence&&sequence<=2049)
                                    when(event){
                                        "delta"->{
                                            val delta=row.getString("text")
                                            require(delta.isNotEmpty())
                                            size+=delta.encodeToByteArray().size;require(size<=32768)
                                            text.append(delta)
                                            withContext(Dispatchers.Main.immediate){onText(text.toString())}
                                        }
                                        "complete"->{
                                            val result=row.getJSONObject("result")
                                            val output=result.getInt("completion_tokens")
                                            val tokens=result.getInt("prompt_tokens")
                                            require(result.getString("model")=="thinkframe-local"&&
                                                result.getString("cost_status")=="local_no_provider_charge"&&
                                                result.getString("finish_reason") in setOf("stop","length")&&
                                                result.getString("text")==text.toString()&&text.isNotBlank()&&
                                                output in 1..256&&tokens in 1..4096&&tokens+output<=4096)
                                            finished=LocalCompletion(text.toString(),output)
                                        }
                                        else->error("Local stream interrupted")
                                    }
                                    event=null;data=null
                                }
                                value.startsWith("event: ")->{
                                    require(event==null);event=value.substring(7)
                                    require(event in setOf("delta","complete","unavailable"))
                                }
                                value.startsWith("data: ")->{require(data==null);data=value.substring(6)}
                                else->error("Invalid local stream")
                            }
                        }
                        checkNotNull(finished)
                    }
                    continuation.resumeWith(Result.success(result))
                }catch(e:CancellationException){continuation.cancel(e)}
                catch(_:Exception){continuation.resumeWith(Result.failure(IllegalStateException("Local stream unavailable")))}
                finally{connection.disconnect()}
            }
            continuation.invokeOnCancellation { job.cancel();connection.disconnect() }
        }
    }
    private fun approvalRequest(workspace: String,body: JSONObject): String {
        body.put("workspace_id",UUID.fromString(workspace).toString())
        return request(endpoint(BuildConfig.API_ORIGIN,"/v1/approvals"),"POST",access(),body=body)
    }
    private fun decodeApproval(row: JSONObject,workspace: String): ShareApproval {
        require(row.getString("workspace_id")==workspace && row.getString("action")=="share_document")
        val revision=row.getString("revision")
        val digest=row.getString("content_digest")
        val state=row.getString("state")
        val title=row.getString("title")
        require(Regex("^[0-9a-f]{64}$").matches(revision) && Regex("^[0-9a-f]{64}$").matches(digest) &&
            state in setOf("pending","approved","rejected","revoked","executed","expired") && title.length<=160)
        return ShareApproval(UUID.fromString(row.getString("id")).toString(),
            UUID.fromString(row.getString("requester_id")).toString(),UUID.fromString(row.getString("document_id")).toString(),
            title,revision,digest,state,if(row.isNull("reviewer_id")) null else UUID.fromString(row.getString("reviewer_id")).toString(),
            row.getString("expires_at"))
    }
    suspend fun approvalIdentity(): String = withContext(Dispatchers.IO) {
        mutex.withLock {
            UUID.fromString(JSONObject(request(endpoint(BuildConfig.SUPABASE_ORIGIN,"/auth/v1/user"),
                bearer=access(),key=publicKey())).getString("id")).toString()
        }
    }
    suspend fun approvals(workspace: String): List<ShareApproval> = withContext(Dispatchers.IO) {
        mutex.withLock {
            val rows=JSONArray(approvalRequest(workspace,JSONObject().put("operation","list")))
            require(rows.length()<=50)
            (0 until rows.length()).map{decodeApproval(rows.getJSONObject(it),workspace)}.also{require(it.map{row->row.id}.toSet().size==it.size)}
        }
    }
    suspend fun requestShare(workspace:String,id:String,document:String,actor:String): ShareApproval = withContext(Dispatchers.IO) {
        mutex.withLock {
            decodeApproval(JSONObject(approvalRequest(workspace,JSONObject().put("operation","request").put("id",UUID.fromString(id).toString())
                .put("document_id",UUID.fromString(document).toString()))),workspace).also{
                require(it.id==id && it.document==document && it.requester==actor)
            }
        }
    }
    suspend fun changeShare(workspace:String,item:ShareApproval,action:String,actor:String): ShareApproval = withContext(Dispatchers.IO) {
        mutex.withLock {
            require(action in setOf("approve","reject","revoke","execute"))
            decodeApproval(JSONObject(approvalRequest(workspace,JSONObject().put("operation",action).put("id",item.id)
                .put("content_digest",item.digest))),workspace).also{
                require(it.id==item.id && it.digest==item.digest && it.document==item.document && it.requester==item.requester &&
                    (if(action in setOf("approve","reject")) it.reviewer==actor && it.requester!=actor else it.requester==actor))
            }
        }
    }
    suspend fun unlockDraft(workspace:String):String?=withContext(Dispatchers.IO){
        mutex.withLock{
            unlockedDraft=null
            val id=UUID.fromString(workspace).toString()
            val bearer=access()
            val identityURL=endpoint(BuildConfig.SUPABASE_ORIGIN,"/auth/v1/user")
            val apiURL=endpoint(BuildConfig.API_ORIGIN,"/v1/workspaces")
            val actor=UUID.fromString(JSONObject(request(identityURL,bearer=bearer,key=publicKey())).getString("id")).toString()
            val rows=JSONObject(request(apiURL,bearer=bearer)).getJSONArray("workspaces")
            require(rows.length()<=1000)
            val matching=(0 until rows.length()).map{rows.getJSONObject(it)}.filter{it.getString("workspace_id")==id}
            require(matching.size==1)
            val member=matching.single()
            require(member.getString("status")=="active"&&member.getString("role") in setOf("owner","admin","manager","member")&&
                (member.optJSONObject("workspaces")?.getString("id")?:id)==id)
            val scope=DraftScope(actor,id,apiURL.toExternalForm(),identityURL.toExternalForm())
            val text=drafts.load(scope)
            unlockedDraft=scope
            text
        }
    }
    suspend fun saveDraft(workspace:String,text:String)=withContext(Dispatchers.IO){
        mutex.withLock{
            val scope=checkNotNull(unlockedDraft)
            require(session!=null&&scope.workspace==UUID.fromString(workspace).toString())
            drafts.save(scope,text)
        }
    }
    suspend fun clearDraft(workspace:String)=withContext(Dispatchers.IO){
        mutex.withLock{
            val scope=checkNotNull(unlockedDraft)
            require(session!=null&&scope.workspace==UUID.fromString(workspace).toString())
            drafts.clear(scope)
        }
    }
    suspend fun signOut() = withContext(Dispatchers.IO) {
        mutex.withLock {
            val old = session
            session = null
            unlockedDraft=null
            store.clear()
            drafts.clearAll()
            if (old != null) runCatching {
                request(endpoint(BuildConfig.SUPABASE_ORIGIN, "/auth/v1/logout", "scope=local"),
                    "POST", old.access, publicKey())
            }
            Unit
        }
    }
}
