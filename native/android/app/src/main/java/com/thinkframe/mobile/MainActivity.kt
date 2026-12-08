package com.thinkframe.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.CancellationException

class MainActivity : ComponentActivity() {
    private var foreground by mutableStateOf(false)
    override fun onStart(){super.onStart();foreground=true}
    override fun onStop(){foreground=false;super.onStop()}
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val api = NativeApi(applicationContext)
        setContent { MaterialTheme { Surface(modifier = Modifier.fillMaxSize()) { ThinkFrame(api,foreground) } } }
    }
}

@Composable
fun ThinkFrame(api: NativeApi,foreground:Boolean) {
    val context=LocalContext.current
    val scope = rememberCoroutineScope()
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var signedIn by remember { mutableStateOf(false) }
    var workspaces by remember { mutableStateOf(emptyList<Workspace>()) }
    var selected by remember { mutableStateOf<Workspace?>(null) }
    var prompt by remember { mutableStateOf("") }
    var answer by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var savedRuns by remember { mutableStateOf(false) }
    var gemini by remember { mutableStateOf(false) }
    var approvals by remember { mutableStateOf(false) }
    var draftOpen by remember { mutableStateOf(false) }
    var liveID by remember { mutableStateOf<String?>(null) }
    var liveJob by remember { mutableStateOf<Job?>(null) }
    fun cancelLive(){liveID=null;liveJob?.cancel();liveJob=null;answer="";busy=false;message="Local stream cancelled. No automatic retry."}
    LaunchedEffect(foreground){if(!foreground&&liveID!=null)cancelLive()}

    suspend fun load() {
        busy = true
        try { workspaces = api.workspaces(); message = "" }
        catch (_: Exception) { workspaces = emptyList(); message = "Unable to load workspaces. Sign in again if the session expired." }
        finally { busy = false }
    }
    LaunchedEffect(Unit) {
        try { signedIn = api.restore(); if (signedIn) load() }
        catch (_: Exception) { message = "Unable to restore secure session." }
    }
    Column(Modifier.fillMaxSize().safeDrawingPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("ThinkFrame", style = MaterialTheme.typography.headlineMedium)
        if (busy) LinearProgressIndicator(Modifier.fillMaxWidth())
        if (message.isNotEmpty()) Text(message, style = MaterialTheme.typography.bodySmall)
        if (!signedIn) {
            OutlinedTextField(email, { email = it }, label = { Text("Email") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(password, { password = it }, label = { Text("Password") }, singleLine = true,
                visualTransformation = PasswordVisualTransformation(), modifier = Modifier.fillMaxWidth())
            Button(onClick = {
                scope.launch {
                    busy = true; message = ""
                    try { api.signIn(email, password); signedIn = true; load() }
                    catch (_: Exception) { message = "Sign-in unavailable. Check account and server configuration." }
                    finally { busy = false; password = "" }
                }
            }, enabled = !busy && email.isNotBlank() && password.isNotEmpty()) { Text("Sign in") }
        } else if (selected == null) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button({ scope.launch { load() } }, enabled = !busy) { Text("Refresh") }
                OutlinedButton({
                    scope.launch {
                        busy = true
                        RunNotifications.clear(context)
                        try { api.signOut(); signedIn = false; selected = null; workspaces = emptyList(); answer = ""; prompt = ""; message = "Signed out on this device." }
                        catch (_: Exception) { message = "Secure sign-out unavailable." }
                        finally { busy = false }
                    }
                }, enabled = !busy) { Text("Sign out") }
            }
            if (workspaces.isEmpty()) Text("No accessible workspaces.")
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(workspaces, key = { it.id }) { workspace ->
                    OutlinedButton({ selected = workspace; prompt = ""; answer = "" },
                        modifier = Modifier.fillMaxWidth(), enabled = !busy) { Text("${workspace.name} · ${workspace.role}") }
                }
            }
        } else if (draftOpen) {
            DraftPanel(api,checkNotNull(selected),{value->prompt=value;answer="";draftOpen=false}) { draftOpen=false }
        } else if (approvals) {
            ApprovalPanel(api,checkNotNull(selected)) { approvals=false }
        } else if (gemini) {
            GeminiPanel(api,checkNotNull(selected),foreground) { gemini=false }
        } else if (savedRuns) {
            LocalRunsPanel(api,checkNotNull(selected),foreground) { savedRuns = false }
        } else {
            val workspace = checkNotNull(selected)
            Text(workspace.name, style = MaterialTheme.typography.titleLarge)
            Text("Role: ${workspace.role}")
            OutlinedButton({ selected = null; prompt = ""; answer = "" }, enabled = !busy) { Text("Back to workspaces") }
            if (workspace.kind=="organization") OutlinedButton({ approvals=true },enabled=!busy){Text("Organization approvals")}
            OutlinedButton({ gemini = true }, enabled = !busy) { Text("Gemini connection and chat") }
            OutlinedButton({ savedRuns = true }, enabled = !busy) { Text("Saved local AI and team runs") }
            if(workspace.role!="viewer")OutlinedButton({draftOpen=true},enabled=!busy){Text("Private device draft")}
            Text("Local AI (optional). No hosted provider is used.")
            OutlinedTextField(prompt, { prompt = it }, label = { Text("Message") }, modifier = Modifier.fillMaxWidth(), minLines = 3, maxLines = 6,enabled=!busy)
            Button({
                scope.launch {
                    busy = true; answer = ""
                    try { answer = api.localChat(workspace.id, prompt) }
                    catch (_: Exception) { answer = "Local AI unavailable or access denied." }
                    finally { busy = false }
                }
            }, enabled = !busy && workspace.role != "viewer" && prompt.isNotBlank() && prompt.encodeToByteArray().size <= 4096) { Text("Send to local model") }
            Button({
                if(liveID==null&&!busy){
                    val id=java.util.UUID.randomUUID().toString()
                    val submitted=prompt
                    liveID=id;busy=true;answer="";message="Receiving live local text."
                    liveJob=scope.launch{
                        try{
                            val result=api.streamLocalChat(workspace.id,id,submitted){text->
                                if(liveID==id&&foreground)answer=text
                            }
                            if(liveID==id){
                                answer=result.text
                                message="Complete. "+result.outputTokens+" output tokens. No hosted provider charge."
                            }
                        }catch(e:CancellationException){throw e}
                        catch(_:Exception){
                            if(liveID==id){answer="";message="Local stream interrupted. No automatic retry."}
                        }finally{
                            if(liveID==id){liveID=null;liveJob=null;busy=false}
                        }
                    }
                }
            },enabled=foreground&&!busy&&workspace.role!="viewer"&&prompt.isNotBlank()&&prompt.encodeToByteArray().size<=4096){Text("Start live local response")}
            if(liveID!=null)OutlinedButton({cancelLive()}){Text("Cancel streaming")}
            if (answer.isNotEmpty()) LazyColumn { item { SelectionContainer { Text(answer) } } }
        }
    }
}

@Composable
fun LocalRunsPanel(api: NativeApi,workspace: Workspace,foreground:Boolean,onBack: () -> Unit) {
    val scope=rememberCoroutineScope()
    var history by remember(workspace.id) { mutableStateOf(emptyList<LocalRun>()) }
    var prompt by remember(workspace.id) { mutableStateOf("") }
    var team by remember(workspace.id) { mutableStateOf(false) }
    var parent by remember(workspace.id) { mutableStateOf<String?>(null) }
    var pendingId by remember(workspace.id) { mutableStateOf(java.util.UUID.randomUUID().toString()) }
    var available by remember(workspace.id) { mutableStateOf(false) }
    var busy by remember(workspace.id) { mutableStateOf(false) }
    var notice by remember(workspace.id) { mutableStateOf("") }
    var remove by remember(workspace.id) { mutableStateOf<LocalRun?>(null) }
    var streamNotice by remember(workspace.id){mutableStateOf("")}
    var runAlerts by remember(workspace.id){mutableStateOf(false)}
    val notificationContext=LocalContext.current

    suspend fun reload() {
        busy=true;streamNotice=""
        try { history=api.localRuns(workspace.id); available=true; notice="" }
        catch (e:kotlinx.coroutines.CancellationException) { throw e }
        catch (_:Exception) { history=emptyList(); available=false; notice="Saved local AI unavailable or access denied." }
        finally { busy=false }
    }

    LaunchedEffect(workspace.id) { reload() }
    val watched=if(foreground&&!busy)history.firstOrNull{it.active} else null
    LaunchedEffect(workspace.id,watched?.id){
        val initial=watched?:return@LaunchedEffect
        streamNotice="Following saved run updates."
        try{
            repeat(6){
                if(!foreground||busy||history.none{it.id==initial.id&&it.active})return@LaunchedEffect
                api.watchLocalRun(workspace.id,initial){row->
                    if(foreground&&!busy){
                        val wasActive=history.any{it.id==row.id&&it.active}
                        history=history.map{if(it.id==row.id)row else it}
                        if(!row.active){
                            streamNotice="Run state updated: "+row.state
                            if(wasActive&&runAlerts)RunNotifications.post(notificationContext)
                        }
                    }
                }
                delay(500)
            }
            streamNotice="Live update window ended. Refresh to follow again."
        }catch(e:CancellationException){throw e}
        catch(_:SecurityException){history=emptyList();available=false;streamNotice="Run access unavailable. Refresh."}
        catch(_:Exception){streamNotice="Live updates unavailable. Refresh runs."}
    }
    LazyColumn(verticalArrangement=Arrangement.spacedBy(8.dp),modifier=Modifier.fillMaxWidth()) {
        item {
            OutlinedButton(onBack,enabled=!busy) { Text("Back") }
            Text("Local chat and team runs",style=MaterialTheme.typography.titleLarge)
            Text("Requires local model and local database. No hosted model calls.")
            OutlinedButton({scope.launch { reload() }},enabled=!busy) { Text("Refresh runs") }
            if (busy) LinearProgressIndicator(Modifier.fillMaxWidth())
            if (notice.isNotEmpty()) Text(notice)
            if (streamNotice.isNotEmpty()) Text(streamNotice)
            RunNotificationControl(runAlerts){runAlerts=it}
            if (available && workspace.role!="viewer") {
                Row { Checkbox(team,{team=it;parent=null;pendingId=java.util.UUID.randomUUID().toString()},enabled=!busy); Text("Draft / review / finalize team") }
                if (parent!=null) {
                    Text("Continuing previous turn")
                    OutlinedButton({parent=null;pendingId=java.util.UUID.randomUUID().toString()},enabled=!busy) { Text("Start new chat") }
                }
                OutlinedTextField(prompt,{prompt=it;pendingId=java.util.UUID.randomUUID().toString()},label={Text("Message")},modifier=Modifier.fillMaxWidth(),enabled=!busy)
                Button({
                    scope.launch {
                        busy=true
                        try {
                            api.submitLocalRun(workspace.id,pendingId,prompt,if(team)"team" else "chat",parent)
                            prompt="";parent=null;pendingId=java.util.UUID.randomUUID().toString()
                            reload()
                        } catch(e:kotlinx.coroutines.CancellationException) { throw e }
                        catch(_:Exception) { notice="Run outcome unavailable. Refresh before retrying." }
                        finally { busy=false }
                    }
                },enabled=!busy&&prompt.isNotBlank()&&prompt.encodeToByteArray().size<=(if(team)2000 else 4000)) { Text("Queue local run") }
            }
        }
        items(history,key={it.id}) { run ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(6.dp)) {
                    Text(run.mode+" · "+run.state,style=MaterialTheme.typography.titleMedium)
                    Text(run.prompt)
                    run.answer?.let { SelectionContainer { Text(it) } }
                    run.error?.let { Text(it) }
                    if (run.active) {
                        OutlinedButton({
                            scope.launch {
                                busy=true
                                try { api.cancelLocalRun(workspace.id,run.id);reload() }
                                catch(e:kotlinx.coroutines.CancellationException) { throw e }
                                catch(_:Exception) { notice="Cancel outcome unavailable; refresh." }
                                finally {busy=false}
                            }
                        },enabled=!busy) { Text("Cancel run") }
                    } else {
                        if(run.mode=="chat"&&run.state=="succeeded") OutlinedButton({team=false;parent=run.id;pendingId=java.util.UUID.randomUUID().toString()},enabled=!busy) { Text("Continue from this turn") }
                        OutlinedButton({remove=run},enabled=!busy) { Text("Forget run") }
                    }
                }
            }
        }
    }
    remove?.let { run ->
        AlertDialog(onDismissRequest={remove=null},title={Text("Forget this local run?")},
            text={Text("Remove the saved prompt and result if no active run depends on it.")},
            dismissButton={TextButton({remove=null}){Text("Cancel")}},
            confirmButton={TextButton({
                remove=null
                scope.launch {
                    busy=true
                    try {api.forgetLocalRun(workspace.id,run.id);reload()}
                    catch(e:kotlinx.coroutines.CancellationException){throw e}
                    catch(_:Exception){notice="Forget outcome unavailable; refresh."}
                    finally{busy=false}
                }
            }){Text("Forget")}})
    }
}
