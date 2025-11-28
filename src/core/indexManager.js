const vscode = require('vscode');
const { UUID_KEY, GLOB_PATTERNS } = require('../constants');
const { getEnclosingFunctionPath } = require('./fileProcessor');

class IndexManager {
  /**
   * @param {vscode.ExtensionContext} context 
   */
  constructor(context) {
    this.storage = context.globalState;
  }

  async read() {
    return this.storage.get(UUID_KEY, []);
  }

  async write(data) {
    await this.storage.update(UUID_KEY, data);
  }

  /**
   * Merges new entries into the existing index.
   * @param {Array} newEntries 
   */
  async upsertEntries(newEntries) {
    const currentDb = await this.read();
    
    // Create a Map based on unique location (UUID + URI + Line)
    const uniqueKey = (e) => `${e.uuid}::${e.uri}::${e.line}`;
    const entryMap = new Map(currentDb.map(e => [uniqueKey(e), e]));
    
    for (const entry of newEntries) {
      entryMap.set(uniqueKey(entry), entry);
    }

    const merged = Array.from(entryMap.values());
    await this.write(merged);
    return merged;
  }

  /**
   * Scans the workspace and fully rebuilds the index.
   */
  async rebuildFromWorkspace() {
    const files = await vscode.workspace.findFiles(GLOB_PATTERNS.SRC_FILES, GLOB_PATTERNS.IGNORE);
    const results = [];
    const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/ig;

    for (const uri of files) {
      try {
        const doc = await vscode.workspace.openTextDocument(uri);
        const text = doc.getText();
        let match;

        while ((match = uuidRegex.exec(text)) !== null) {
          const pos = doc.positionAt(match.index);
          results.push({
            uuid: match[0],
            uri: uri.toString(),
            line: pos.line,
            functionPath: getEnclosingFunctionPath(doc, pos.line)
          });
        }
      } catch (err) {
        console.error(`[IndexManager] Error scanning ${uri.fsPath}`, err);
      }
    }

    await this.write(results);
    return results;
  }
}

module.exports = IndexManager;