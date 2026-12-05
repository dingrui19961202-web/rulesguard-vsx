"use strict";

const https = require("https");

const LICENSE_API = "https://tablesnap-license.tablesnap-studio.workers.dev/activate";
const ALL_ACCESS_URL = "https://tablesnap-license.tablesnap-studio.workers.dev/buy?src=rulesguard";
const STORAGE_KEY = "rulesguard.proLicense";

function postJson(urlStr, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const u = new URL(urlStr);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data)
        },
        timeout: 10000
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(body || "{}") });
          } catch {
            resolve({ status: res.statusCode, json: {} });
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("License validation timed out"));
    });
    req.write(data);
    req.end();
  });
}

async function isProActive(context) {
  const saved = context.globalState.get(STORAGE_KEY);
  return Boolean(saved && saved.valid === true);
}

async function activateLicense(context, key) {
  const cleanKey = String(key || "").trim();
  if (!cleanKey) return { valid: false, message: "Empty license key." };
  const res = await postJson(LICENSE_API, {
    key: cleanKey,
    instance_name: "rulesguard-vsx"
  });
  if (res.status === 200 && (res.json.valid || res.json.status === "active")) {
    await context.globalState.update(STORAGE_KEY, {
      valid: true,
      keyPrefix: cleanKey.slice(0, 8),
      activatedAt: new Date().toISOString()
    });
    return { valid: true, message: "TableSnap Studio Pro activated!" };
  }
  return { valid: false, message: res.json.error || "Invalid or inactive license key." };
}

module.exports = { isProActive, activateLicense, ALL_ACCESS_URL };
