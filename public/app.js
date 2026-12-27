const $ = id => document.getElementById(id);
const messagesEl = $("messages"), promptEl = $("prompt"), welcomeEl = $("welcome");
let history = [];
let pendingImage = null;
let busy = false;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function addMessage(role, text, imageData) {
  const row = document.createElement("div");
  row.className = "message " + (role === "user" ? "user" : "assistant");
  const safe = escapeHtml(text);
  row.innerHTML = role === "user"
    ? '<div class="bubble">' + (imageData ? '<img src="' + imageData + '" alt="Uploaded image">' : '') + safe + '</div>'
    : '<div class="message-mark">N</div><div class="bubble">' + safe + '</div>';
  messagesEl.appendChild(row);
  row.scrollIntoView({ behavior: "smooth", block: "end" });
  welcomeEl.style.display = "none";
  return row;
}
function setBusy(value) {
  busy = value;
  $("sendBtn").disabled = value;
  $("sendBtn").textContent = value ? "…" : "↑";
}
function newChat() {
  history = [];
  messagesEl.innerHTML = "";
  welcomeEl.style.display = "";
  pendingImage = null;
  $("attachmentPreview").hidden = true;
  promptEl.value = "";
  promptEl.focus();
}
$("newChat").addEventListener("click", newChat);
$("clearBtn").addEventListener("click", newChat);
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.querySelectorAll(".suggestion").forEach(btn => btn.addEventListener("click", () => {
  promptEl.value = btn.dataset.prompt || "";
  promptEl.focus();
}));
promptEl.addEventListener("input", () => {
  promptEl.style.height = "auto";
  promptEl.style.height = Math.min(promptEl.scrollHeight, 150) + "px";
});
$("imageInput").addEventListener("change", async event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return alert("Please choose an image.");
  if (file.size > 7 * 1024 * 1024) return alert("Please choose an image under 7 MB.");
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  pendingImage = { mimeType: file.type, data: String(dataUrl).split(",")[1], preview: dataUrl };
  $("attachmentPreview").hidden = false;
  $("attachmentPreview").innerHTML = "Image ready: " + escapeHtml(file.name) + ' <button type="button" id="removeImage">Remove</button>';
  $("removeImage").addEventListener("click", () => {
    pendingImage = null;
    $("attachmentPreview").hidden = true;
    $("imageInput").value = "";
  });
});
$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();
  const text = promptEl.value.trim();
  if ((!text && !pendingImage) || busy) return;
  const image = pendingImage;
  const messageText = text || "Please describe this image.";
  addMessage("user", messageText, image && image.preview);
  history.push({ role: "user", text: messageText, ...(image ? { image: { mimeType: image.mimeType, data: image.data } } : {}) });
  promptEl.value = "";
  promptEl.style.height = "auto";
  pendingImage = null;
  $("attachmentPreview").hidden = true;
  $("imageInput").value = "";
  const thinking = addMessage("model", "Thinking…");
  thinking.querySelector(".bubble").classList.add("typing");
  setBusy(true);
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to get a response.");
    thinking.querySelector(".bubble").textContent = result.answer;
    thinking.querySelector(".bubble").classList.remove("typing");
    history.push({ role: "model", text: result.answer });
  } catch (error) {
    thinking.querySelector(".bubble").textContent = "Sorry — " + error.message;
    thinking.querySelector(".bubble").classList.remove("typing");
  } finally {
    setBusy(false);
    promptEl.focus();
  }
});
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  $("micBtn").addEventListener("click", () => {
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = false;
    recognition.onresult = event => {
      promptEl.value = (promptEl.value + " " + event.results[0][0].transcript).trim();
      promptEl.dispatchEvent(new Event("input"));
    };
    recognition.onerror = () => alert("Voice input wasn't available. Please try typing.");
    recognition.start();
  });
} else {
  $("micBtn").addEventListener("click", () => alert("Voice input is not supported in this browser. You can still type your message."));
}
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
