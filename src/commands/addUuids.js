const vscode = require('vscode');
const { processFileText, getEnclosingFunctionPath } = require('../core/fileProcessor');
const { GLOB_PATTERNS } = require('../constants');

/**
 * Scans src files, injects UUIDs, and updates the index.
 * @param {IndexManager} indexManager 
 */
async function addUuidsToProjectSrc(indexManager) {
  if (!vscode.workspace.workspaceFolders?.length) {
    vscode.window.showErrorMessage('Open a workspace first.');
    return;
  }

  const files = await vscode.workspace.findFiles(GLOB_PATTERNS.SRC_FILES, GLOB_PATTERNS.IGNORE);
  if (!files.length) {
    vscode.window.showInformationMessage('No source files found.');
    return;
  }

  let modifiedCount = 0;
  const collectedEntries = [];
  const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/ig;

  for (const uri of files) {
    try {
      const doc = await vscode.workspace.openTextDocument(uri);
      const originalText = doc.getText();
      
      // 1. Process and Modify
      const { text: newText, changed } = processFileText(originalText);
      
      if (changed && newText !== originalText) {
        const edit = new vscode.WorkspaceEdit();
        const fullRange = new vscode.Range(
          doc.positionAt(0), 
          doc.positionAt(originalText.length)
        );
        edit.replace(uri, fullRange, newText);
        
        const applied = await vscode.workspace.applyEdit(edit);
        if (applied) {
          await doc.save();
          modifiedCount++;
        }
      }

      // 2. Re-read for Indexing (to get accurate lines after modification)
      const docRefreshed = await vscode.workspace.openTextDocument(uri);
      const textRefreshed = docRefreshed.getText();
      
      let match;
      while ((match = uuidRegex.exec(textRefreshed)) !== null) {
        const pos = docRefreshed.positionAt(match.index);
        collectedEntries.push({
          uuid: match[0],
          uri: uri.toString(),
          line: pos.line,
          functionPath: getEnclosingFunctionPath(docRefreshed, pos.line)
        });
      }

    } catch (err) {
      console.error(`Error processing ${uri.fsPath}`, err);
    }
  }

  const merged = await indexManager.upsertEntries(collectedEntries);
  vscode.window.showInformationMessage(
    `Scanned ${files.length} files — modified ${modifiedCount} — indexed ${collectedEntries.length} UUIDs.`
  );
}

module.exports = { addUuidsToProjectSrc };