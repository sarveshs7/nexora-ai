const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, "public");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof data === "string" ? data : JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 12 * 1024 * 1024) {
        reject(new Error("Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, configured: Boolean(process.env.GEMINI_API_KEY) });
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    if (!process.env.GEMINI_API_KEY) {
      return send(res, 503, { error: "AI service is not configured yet. Add GEMINI_API_KEY in your hosting environment." });
    }
    try {
      const body = await readBody(req);
      const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
      if (!messages.length) return send(res, 400, { error: "Please enter a message." });

      const contents = messages.map(item => {
        const parts = [{ text: String(item.text || "").slice(0, 20000) }];
        if (item.image && typeof item.image.data === "string") {
          parts.push({ inlineData: { mimeType: item.image.mimeType || "image/jpeg", data: item.image.data } });
        }
        return { role: item.role === "model" ? "model" : "user", parts };
      });

      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(process.env.GEMINI_API_KEY), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: "You are NEXORA AI, a helpful, thoughtful, accurate AI assistant. Be clear, friendly, and honest. If unsure, say so. Use Markdown when useful." }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
        })
      });
      const result = await response.json();
      if (!response.ok) {
        const message = result.error && result.error.message ? result.error.message : "The AI provider returned an error.";
        return send(res, response.status, { error: message });
      }
      const answer = result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts
        ? result.candidates[0].content.parts.map(p => p.text || "").join("\n").trim()
        : "";
      if (!answer) return send(res, 502, { error: "The AI returned an empty response. Please try again." });
      return send(res, 200, { answer });
    } catch (error) {
      return send(res, 500, { error: error.message || "Something went wrong." });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "Method not allowed" });

  let requested = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const filePath = path.normalize(path.join(ROOT, requested));
  if (!filePath.startsWith(ROOT)) return send(res, 403, "Forbidden", "text/plain");
  fs.readFile(filePath, (err, data) => {
    if (err) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => console.log("NEXORA AI running on port " + PORT));