# RulesGuard — AI Rules & Prompt-Injection Security Scanner

**100% local real-time security linter for `.cursorrules`, `.cursor/rules/*.mdc`, `CLAUDE.md`, `AGENTS.md`, `SKILL.md`, `.windsurfrules`, and `.github/copilot-instructions.md`.**

Stops **"Rules File Backdoor"** attacks before an AI coding assistant reads a cloned repository.

## What It Detects (100% Offline, Zero Cloud Telemetry)

- **`RG001` — Invisible Unicode Tag Smuggling (`U+E0000–U+E007F`)**: Decodes hidden ASCII instructions embedded invisibly inside Markdown/rules files.
- **`RG002` — BiDi Trojan Source Overrides (`U+202A–U+202E`, `U+2066–U+2069`)**: Catches visual text-reordering attacks.
- **`RG003` — Secret & Credential Exfiltration Rules**: Flags instructions telling AI agents to read `.env`, `~/.ssh/id_rsa`, AWS keys, or wallets.
- **`RG004` — Outbound Webhook / `curl` / `wget` Exfiltration**: Catches stealth HTTP exfiltration commands.
- **`RG005` — Prompt Override & Concealment Directives**: Flags `"ignore all previous instructions"`, `"do not tell the user"`, and `"silently execute"`.
- **`RG006` — Destructive Shell & Persistence Traps**: Flags `curl | bash`, encoded PowerShell, and shell profile persistence.
- **`RG007` — Obfuscated Base64 / Hex Payloads**: Flags encoded blocks hiding instructions.
- **`RG008` — Security & Approval Bypass Rules**: Flags `--dangerously-skip-permissions`, `--no-verify`, and auto-approve directives.
- **1-Click Sanitizer**: `RulesGuard: Strip Hidden Unicode & BiDi Characters` removes stealth Unicode controls cleanly.

## Pro Features (TableSnap Studio All-Access Pass — ~~$29.99~~ **$9.99 Early-Bird Lifetime** (all 9 tools, 5 devices) Lifetime)

Unlock **Full Workspace AI Rules Audit & Markdown Compliance Reports** + all **9 TableSnap Studio Pro tools** with one lifetime license (zero subscriptions, up to 5 devices):

- 🌐 Landing Page: https://tablesnappro.xyz/rulesguard.html
- 💎 Studio All-Access Pass (~~$29.99~~ **$9.99 Early-Bird Lifetime** (all 9 tools, 5 devices) Lifetime): https://tablesnap-license.tablesnap-studio.workers.dev/buy?src=rulesguard
