const vscode = require('vscode');
const { isValidUuid } = require('../utils/uuid');

/**
 * Prompts user for UUID, looks up in DB, and opens editor.
 * @param {IndexManager} indexManager 
 */
async function findUuidAndOpen(indexManager) {
  const input = await vscode.window.showInputBox({
    prompt: 'Paste or type the UUID to find.',
    ignoreFocusOut: true,
    placeHolder: 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
  });

  if (!input) return;
  const uuid = input.trim();

  if (!isValidUuid(uuid)) {
    vscode.window.showErrorMessage('Invalid UUID format.');
    return;
  }

  const db = await indexManager.read();
  const matches = db.filter(d => d.uuid.toLowerCase() === uuid.toLowerCase());

  if (matches.length === 0) {
    vscode.window.showInformationMessage('UUID not found in database. Try rebuilding the index.');
    return;
  }

  let target = matches[0];

  // If multiple matches, let user pick
  if (matches.length > 1) {
    const selection = await vscode.window.showQuickPick(
      matches.map(m => ({
        label: m.functionPath,
        detail: `${vscode.Uri.parse(m.uri).fsPath}:${m.line}`,
        data: m
      })), 
      { placeHolder: 'Multiple matches found — pick one' }
    );
    if (!selection) return;
    target = selection.data;
  }

  await openLocation(target.uri, target.line);
}

async function openLocation(uriStr, line) {
  try {
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(uriStr));
    const editor = await vscode.window.showTextDocument(doc, { preview: false });
    const range = new vscode.Range(new vscode.Position(line, 0), new vscode.Position(line, 0));
    
    editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
    editor.selection = new vscode.Selection(range.start, range.start);
  } catch (err) {
    vscode.window.showErrorMessage(`Unable to open file: ${err.message}`);
  }
}

module.exports = { findUuidAndOpen, openLocation };