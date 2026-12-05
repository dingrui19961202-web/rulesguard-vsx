"use strict";

const vscode = require("vscode");
const path = require("path");
const { isAiRuleFile, scanContent, stripInvisibleChars, buildMarkdownReport } = require("./scanner");
const { isProActive, activateLicense, ALL_ACCESS_URL } = require("./license");

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection("rulesguard");
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 94);
  statusBar.command = "rulesguard.scanFile";
  context.subscriptions.push(diagnostics, statusBar);

  function evaluateDoc(doc, force = false) {
    if (!doc || doc.uri.scheme !== "file") return null;
    if (!force && !isAiRuleFile(doc.fileName)) {
      statusBar.hide();
      return null;
    }
    const res = scanContent(doc.getText(), path.basename(doc.fileName));
    const items = res.findings.map((f) => {
      const range = new vscode.Range(f.line, f.col, f.line, Math.max(f.col + 1, f.endCol));
      const sev = f.severity === "error" ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning;
      const diag = new vscode.Diagnostic(range, `[${f.ruleId}] ${f.message} — ${f.advice}`, sev);
      diag.source = "RulesGuard";
      return diag;
    });
    diagnostics.set(doc.uri, items);
    if (res.errors > 0) {
      statusBar.text = `$(shield) RulesGuard: ${res.errors} Risk${res.errors > 1 ? "s" : ""}`;
      statusBar.backgroundColor = new vscode.ThemeColor("statusBarItem.errorBackground");
    } else if (res.warnings > 0) {
      statusBar.text = `$(shield) RulesGuard: ${res.warnings} Warn`;
      statusBar.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
    } else {
      statusBar.text = `$(shield) RulesGuard: Clean (100)`;
      statusBar.backgroundColor = undefined;
    }
    statusBar.tooltip = "RulesGuard AI Rules Security Scanner (100% Local)";
    statusBar.show();
    return res;
  }

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => evaluateDoc(doc)),
    vscode.workspace.onDidSaveTextDocument((doc) => evaluateDoc(doc)),
    vscode.workspace.onDidChangeTextDocument((e) => evaluateDoc(e.document)),
    vscode.window.onDidChangeActiveTextEditor((ed) => {
      if (ed) evaluateDoc(ed.document);
      else statusBar.hide();
    })
  );

  if (vscode.window.activeTextEditor) {
    evaluateDoc(vscode.window.activeTextEditor.document);
  }

  context.subscriptions.push(
    vscode.commands.registerCommand("rulesguard.scanFile", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return vscode.window.showInformationMessage("RulesGuard: Open an AI rules/prompt file first.");
      const res = evaluateDoc(ed.document, true);
      const pro = await isProActive(context);
      if (!pro && (res.errors > 0 || res.warnings > 0)) {
        const pick = await vscode.window.showWarningMessage(
          `RulesGuard (${res.file}): Score ${res.score}/100 — ${res.errors} critical, ${res.warnings} warning(s).`,
          "Audit Full Repo AI Rules ($9.99 Pro)"
        );
        if (pick) vscode.env.openExternal(vscode.Uri.parse(ALL_ACCESS_URL));
      } else {
        vscode.window.showInformationMessage(
          `RulesGuard (${res.file}): Score ${res.score}/100 — ${res.errors} critical, ${res.warnings} warning(s).`
        );
      }
    }),

    vscode.commands.registerCommand("rulesguard.stripInvisible", async () => {
      const ed = vscode.window.activeTextEditor;
      if (!ed) return vscode.window.showInformationMessage("RulesGuard: Open a file first.");
      const raw = ed.document.getText();
      const { cleaned, removed } = stripInvisibleChars(raw);
      if (removed === 0) {
        return vscode.window.showInformationMessage("RulesGuard: No invisible Unicode or BiDi control characters found.");
      }
      const fullRange = new vscode.Range(
        ed.document.positionAt(0),
        ed.document.positionAt(raw.length)
      );
      await ed.edit((eb) => eb.replace(fullRange, cleaned));
      evaluateDoc(ed.document, true);
      vscode.window.showInformationMessage(`RulesGuard: Stripped ${removed} hidden Unicode/BiDi character(s).`);
    }),

    vscode.commands.registerCommand("rulesguard.auditWorkspace", async () => {
      const pro = await isProActive(context);
      if (!pro) {
        const choice = await vscode.window.showInformationMessage(
          "Full Workspace AI Rules Audit & Compliance Report — Early-bird $9.99 lifetime (67% off $29.99, includes all 9 TableSnap Studio tools on 5 devices).",
          "Unlock All 9 Tools ($9.99)",
          "Enter License Key"
        );
        if (choice === "Unlock All 9 Tools ($9.99)") {
          vscode.env.openExternal(vscode.Uri.parse(ALL_ACCESS_URL));
        } else if (choice === "Enter License Key") {
          vscode.commands.executeCommand("rulesguard.activatePro");
        }
        return;
      }
      const uris = await vscode.workspace.findFiles(
        "**/{.cursorrules,.windsurfrules,.clinerules,CLAUDE.md,AGENTS.md,GEMINI.md,SKILL.md,copilot-instructions.md,*.mdc}",
        "**/node_modules/**",
        200
      );
      const results = [];
      for (const uri of uris) {
        const doc = await vscode.workspace.openTextDocument(uri);
        results.push(scanContent(doc.getText(), vscode.workspace.asRelativePath(uri)));
      }
      const md = buildMarkdownReport(results);
      const doc = await vscode.workspace.openTextDocument({ content: md, language: "markdown" });
      await vscode.window.showTextDocument(doc);
    }),

    vscode.commands.registerCommand("rulesguard.activatePro", async () => {
      const key = await vscode.window.showInputBox({
        prompt: "Enter your TableSnap Studio All-Access Pro license key",
        placeHolder: "CREEM-XXXX-XXXX-XXXX",
        ignoreFocusOut: true
      });
      if (!key) return;
      try {
        const res = await activateLicense(context, key);
        if (res.valid) vscode.window.showInformationMessage(res.message);
        else vscode.window.showErrorMessage(res.message);
      } catch (err) {
        vscode.window.showErrorMessage(`Activation failed: ${err.message}`);
      }
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
