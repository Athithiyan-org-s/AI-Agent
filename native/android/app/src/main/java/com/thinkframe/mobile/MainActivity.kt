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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val api = NativeApi(applicationContext)
        setContent { MaterialTheme { Surface(modifier = Modifier.fillMaxSize()) { ThinkFrame(api) } } }
    }
}

@Composable
fun ThinkFrame(api: NativeApi) {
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
        } else {
            val workspace = checkNotNull(selected)
            Text(workspace.name, style = MaterialTheme.typography.titleLarge)
            Text("Role: ${workspace.role}")
            OutlinedButton({ selected = null; prompt = ""; answer = "" }, enabled = !busy) { Text("Back to workspaces") }
            Text("Local AI (optional). No hosted provider is used.")
            OutlinedTextField(prompt, { prompt = it }, label = { Text("Message") }, modifier = Modifier.fillMaxWidth(), minLines = 3, maxLines = 6)
            Button({
                scope.launch {
                    busy = true; answer = ""
                    try { answer = api.localChat(workspace.id, prompt) }
                    catch (_: Exception) { answer = "Local AI unavailable or access denied." }
                    finally { busy = false }
                }
            }, enabled = !busy && workspace.role != "viewer" && prompt.isNotBlank() && prompt.encodeToByteArray().size <= 4096) { Text("Send to local model") }
            if (answer.isNotEmpty()) LazyColumn { item { SelectionContainer { Text(answer) } } }
        }
    }
}
