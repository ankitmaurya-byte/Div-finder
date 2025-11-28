const vscode = require('vscode');
const { COMMANDS } = require('./constants');
const IndexManager = require('./core/indexManager');
const { addUuidsToProjectSrc } = require('./commands/addUuids');
const { findUuidAndOpen } = require('./commands/findUuid');
const { createUuidWebviewPanel } = require('./ui/dashboard');

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  console.log('Div Finder: Active');

  // Initialize Core Services
  const indexManager = new IndexManager(context);

  // 1. Command: Add UUIDs
  context.subscriptions.push(vscode.commands.registerCommand(COMMANDS.ADD_UUIDS, async () => {
    const confirm = await vscode.window.showQuickPick(['Yes', 'Cancel'], { 
      placeHolder: 'Add UUIDs to class attributes in src/?' 
    });
    if (confirm === 'Yes') {
      await addUuidsToProjectSrc(indexManager);
    }
  }));

  // 2. Command: Find UUID
  context.subscriptions.push(vscode.commands.registerCommand(COMMANDS.FIND_UUID, async () => {
    await findUuidAndOpen(indexManager);
  }));

  // 3. Command: Open Panel
  context.subscriptions.push(vscode.commands.registerCommand(COMMANDS.OPEN_PANEL, () => {
    createUuidWebviewPanel(context, indexManager);
  }));

  // 4. Command: Rebuild DB
  context.subscriptions.push(vscode.commands.registerCommand(COMMANDS.REBUILD_DB, async () => {
    const items = await indexManager.rebuildFromWorkspace();
    vscode.window.showInformationMessage(`Rebuilt DB — ${items.length} UUIDs found.`);
  }));

  // 5. Command: Export DB
  context.subscriptions.push(vscode.commands.registerCommand(COMMANDS.EXPORT_DB, async () => {
    const db = await indexManager.read();
    const uri = await vscode.window.showSaveDialog({ 
      filters: { 'JSON': ['json'] }, 
      defaultUri: vscode.Uri.file('uuid-db.json') 
    });
    
    if (uri) {
      await vscode.workspace.fs.writeFile(uri, Buffer.from(JSON.stringify(db, null, 2), 'utf8'));
      vscode.window.showInformationMessage(`Exported to ${uri.fsPath}`);
    }
  }));
}

function deactivate() {}

module.exports = { activate, deactivate };