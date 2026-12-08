import { invoke } from "@tauri-apps/api/core";
import "./style.css";

const status = document.querySelector<HTMLParagraphElement>("#status")!;
const open = document.querySelector<HTMLButtonElement>("#open")!;
async function start() {
  try {
    const origin = await invoke<string>("workspace_origin");
    status.textContent = "Connected workspace: " + origin;
    open.disabled = false;
  } catch {
    status.textContent = "Configure an approved ThinkFrame web origin before opening the workspace.";
  }
}
open.addEventListener("click", async () => {
  open.disabled = true;
  try {
    await invoke("open_workspace");
    status.textContent = "Workspace opened.";
  } catch {
    status.textContent = "Unable to open the configured workspace.";
  } finally {
    open.disabled = false;
  }
});
void start();


// The bundled launcher uses the OS-backed WebView file chooser. No path is
// passed to Rust, no filesystem IPC grant is needed, and no remote webview
// receives draft data. The selected bytes exist only in this view's memory.
const file = document.querySelector<HTMLInputElement>("#file")!;
const fileStatus = document.querySelector<HTMLParagraphElement>("#file-status")!;
const draft = document.querySelector<HTMLTextAreaElement>("#draft")!;
const selectDraft = document.querySelector<HTMLButtonElement>("#select-draft")!;
const clearDraft = document.querySelector<HTMLButtonElement>("#clear-draft")!;
const maxBytes = 32768;
let revision = 0;
function updateSelection() {
  selectDraft.disabled = !draft.value;
}
function clear() {
  revision++;
  file.value = "";
  draft.value = "";
  fileStatus.textContent = "Local draft cleared.";
  updateSelection();
}
file.addEventListener("change", async () => {
  const selected = file.files?.[0];
  const current = ++revision;
  if (!selected) return;
  // Do not overwrite an existing draft until a newly selected file is valid.
  file.value = "";
  if (selected.size < 1 || selected.size > maxBytes ||
      !/\.(txt|md|markdown|csv)$/i.test(selected.name)) {
    fileStatus.textContent = "Choose a supported UTF-8 text file no larger than 32 KiB.";
    return;
  }
  try {
    const bytes = await selected.arrayBuffer();
    if (current !== revision) return;
    if (bytes.byteLength !== selected.size || bytes.byteLength > maxBytes) throw Error();
    const content = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    if (content.includes("\0") || /[\u0001-\u0008\u000B\u000C\u000E-\u001F]/.test(content)) throw Error();
    draft.value = content;
    fileStatus.textContent = "Local file loaded (" + bytes.byteLength + " bytes). No upload performed.";
    updateSelection();
  } catch {
    if (current === revision) fileStatus.textContent = "The file is not supported UTF-8 text.";
  }
});
draft.addEventListener("input", () => {
  revision++;
  const bytes = new TextEncoder().encode(draft.value);
  if (bytes.length > maxBytes) {
    let end = maxBytes;
    while (end > 0 && (bytes[end] & 0xc0) === 0x80) end--;
    draft.value = new TextDecoder().decode(bytes.subarray(0,end));
    fileStatus.textContent = "Draft limited to 32 KiB.";
  }
  updateSelection();
});
selectDraft.addEventListener("click", () => {draft.focus();draft.select();});
clearDraft.addEventListener("click", clear);
window.addEventListener("pagehide", clear);
