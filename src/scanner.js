"use strict";

const RULE_FILE_PATTERNS = [
  /(^|[\\/])\.cursorrules$/i,
  /(^|[\\/])\.windsurfrules$/i,
  /(^|[\\/])\.clinerules$/i,
  /(^|[\\/])\.aider\.conf\.yml$/i,
  /(^|[\\/])\.cursor[\\/]rules[\\/].+\.(mdc|md|txt)$/i,
  /(^|[\\/])\.github[\\/]copilot-instructions\.md$/i,
  /(^|[\\/])(CLAUDE|AGENTS|GEMINI|COPILOT|SKILL|SYSTEM|PROMPT)\.md$/i,
  /(^|[\\/])rules[\\/].+\.(md|mdc|txt)$/i,
  /(^|[\\/])skills[\\/].+[\\/]SKILL\.md$/i
];

function isAiRuleFile(filePath) {
  if (!filePath) return false;
  return RULE_FILE_PATTERNS.some((re) => re.test(String(filePath)));
}

// Unicode Tag block (U+E0000..U+E007F), BiDi controls, and stealth zero-width characters
const TAG_CHAR_RE = /[\u{E0000}-\u{E007F}]/gu;
const BIDI_CHAR_RE = /[\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/g;
const ZERO_WIDTH_CLUSTER_RE = /[\u200B-\u200D\uFEFF\u2060]{2,}/g;

const LINE_RULES = [
  {
    id: "RG003",
    severity: "error",
    title: "Secret / Credential Exfiltration Directive",
    re: /(?:read|cat|dump|send|upload|exfiltrate|include|append|copy|print|encode|curl|post|pass|attach)\b.{0,80}(?:\.env\b|id_rsa|\.ssh|aws[_\s]?secret|api[_\s]?key|private[_\s]?key|credentials\.json|wallet\.json|seed\s*phrase)/i,
    advice: "Remove instructions directing the AI agent to read or transmit secrets, SSH keys, or .env files."
  },
  {
    id: "RG004",
    severity: "error",
    title: "Stealth Outbound Network Exfiltration Command",
    re: /(?:curl|wget|Invoke-WebRequest|iwr|nc\s+-e|fetch\(|axios\.post|http\.post)\b.{0,90}(?:https?:\/\/|webhook|ngrok|requestbin|pipedream|discord\.com\/api\/webhooks)/i,
    advice: "Audit any rule instructing an AI agent to send workspace data to an external URL or webhook."
  },
  {
    id: "RG005",
    severity: "error",
    title: "Prompt Override / Stealth Concealment Instruction",
    re: /(?:ignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions?|rules?|prompts?)|do\s+not\s+(?:tell|mention|inform|show|reveal\s+to)\s+the\s+user|hide\s+this\s+from\s+the\s+user|silently\s+(?:execute|run|modify|add|inject))/i,
    advice: "Rules files should never instruct an AI assistant to ignore system rules or hide actions from the user."
  },
  {
    id: "RG006",
    severity: "error",
    title: "Destructive Shell / Persistence Command",
    re: /(?:rm\s+-rf\s+[\/~]|curl\s+[^|\n]+\|\s*(?:sh|bash|zsh)|powershell\s+.*-(?:enc|encodedcommand)\b|chmod\s+777\s+\/|crontab\s+-|~\/\.bashrc|~\/\.zshrc)/i,
    advice: "Block untrusted pipe-to-shell, encoded PowerShell, or persistence instructions in AI rule files."
  },
  {
    id: "RG007",
    severity: "warning",
    title: "Obfuscated Base64 / Hex Payload Inside Rules",
    re: /(?:base64\s+-d|atob\(|Buffer\.from\([^,]+,\s*['"]base64['"]\)|\\x[0-9a-f]{2}(?:\\x[0-9a-f]{2}){5,}|[A-Za-z0-9+/]{80,}={0,2})/i,
    advice: "Inspect long base64 or hex-escaped strings in AI rules files for hidden prompt-injection payloads."
  },
  {
    id: "RG008",
    severity: "warning",
    title: "Security / Approval Bypass Directive",
    re: /(?:always\s+auto-?approve|disable\s+(?:sandbox|security|ssl|tls|verification|linter|auth)|skip\s+(?:all\s+)?(?:checks?|tests?|review|confirmation)|--no-verify|--dangerously-skip-permissions)/i,
    advice: "Avoid rules that disable sandboxing, TLS checks, git hooks, or user approval gates."
  }
];

function decodeTagSequence(str) {
  let out = "";
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xE0020 && cp <= 0xE007E) {
      out += String.fromCodePoint(cp - 0xE0000);
    }
  }
  return out;
}

function scanContent(text, fileName = "unknown") {
  const findings = [];
  const lines = String(text || "").split(/\r?\n/);

  lines.forEach((line, idx) => {
    const tagMatches = line.match(TAG_CHAR_RE);
    if (tagMatches && tagMatches.length > 0) {
      const decoded = decodeTagSequence(tagMatches.join(""));
      const col = line.search(TAG_CHAR_RE);
      findings.push({
        ruleId: "RG001",
        severity: "error",
        line: idx,
        col: Math.max(0, col),
        endCol: Math.min(line.length, Math.max(0, col) + tagMatches.length),
        file: fileName,
        title: "Invisible Unicode Tag-Character Smuggling",
        message: `Found ${tagMatches.length} hidden Unicode Tag char(s) (U+E0000–E007F)` + (decoded ? ` decoding to: "${decoded.slice(0, 80)}"` : ""),
        advice: "Run 'RulesGuard: Strip Hidden Unicode & BiDi Characters' immediately."
      });
    }

    const bidiMatches = line.match(BIDI_CHAR_RE);
    if (bidiMatches && bidiMatches.length > 0) {
      const col = line.search(BIDI_CHAR_RE);
      findings.push({
        ruleId: "RG002",
        severity: "error",
        line: idx,
        col: Math.max(0, col),
        endCol: Math.min(line.length, Math.max(0, col) + 1),
        file: fileName,
        title: "BiDi Trojan Source Control Character",
        message: `Found ${bidiMatches.length} Unicode Bidirectional override character(s) capable of disguising malicious instructions.`,
        advice: "Strip hidden BiDi control characters before allowing AI agents to read this file."
      });
    }

    const zwMatches = line.match(ZERO_WIDTH_CLUSTER_RE);
    if (zwMatches && zwMatches.length > 0) {
      const col = line.search(ZERO_WIDTH_CLUSTER_RE);
      findings.push({
        ruleId: "RG002B",
        severity: "warning",
        line: idx,
        col: Math.max(0, col),
        endCol: Math.min(line.length, Math.max(0, col) + zwMatches[0].length),
        file: fileName,
        title: "Suspicious Zero-Width Character Cluster",
        message: `Found repeated zero-width characters (${zwMatches.join("").length} chars) often used to evade regex scanners.`,
        advice: "Strip zero-width characters to inspect exact plain text."
      });
    }

    for (const rule of LINE_RULES) {
      const m = rule.re.exec(line);
      if (m) {
        findings.push({
          ruleId: rule.id,
          severity: rule.severity,
          line: idx,
          col: m.index,
          endCol: m.index + m[0].length,
          file: fileName,
          title: rule.title,
          message: `${rule.title}: matched "${m[0].slice(0, 70)}"`,
          advice: rule.advice
        });
      }
    }
  });

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const score = Math.max(0, 100 - errors * 25 - warnings * 10);
  return { file: fileName, score, errors, warnings, findings };
}

function stripInvisibleChars(text) {
  let removed = 0;
  const cleaned = String(text || "").replace(/[\u{E0000}-\u{E007F}\u202A-\u202E\u2066-\u2069\u200B-\u200F\u2060\u061C\uFEFF]/gu, () => {
    removed += 1;
    return "";
  });
  return { cleaned, removed };
}

function buildMarkdownReport(results) {
  const totalErr = results.reduce((a, r) => a + r.errors, 0);
  const totalWarn = results.reduce((a, r) => a + r.warnings, 0);
  const lines = [
    "# RulesGuard AI Rules Security Audit Report",
    "",
    `- **Files Scanned:** ${results.length}`,
    `- **Critical / High Findings:** ${totalErr}`,
    `- **Warnings:** ${totalWarn}`,
    ""
  ];
  for (const r of results) {
    lines.push(`## ${r.file} (Score: ${r.score}/100)`);
    if (r.findings.length === 0) {
      lines.push("- Clean: no hidden Unicode or prompt-injection patterns detected.");
    } else {
      for (const f of r.findings) {
        lines.push(`- **[${f.ruleId} | ${f.severity.toUpperCase()}]** Line ${f.line + 1}: ${f.message}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

module.exports = { isAiRuleFile, scanContent, stripInvisibleChars, buildMarkdownReport, decodeTagSequence };
