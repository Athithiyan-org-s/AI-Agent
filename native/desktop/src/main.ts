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
