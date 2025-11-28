const vscode = require('vscode');
const { VIEWS } = require('../constants');
const { openLocation } = require('../commands/findUuid');

/**
 * Creates or reveals the WebView Panel.
 * @param {vscode.ExtensionContext} context 
 * @param {IndexManager} indexManager 
 */
function createUuidWebviewPanel(context, indexManager) {
  const panel = vscode.window.createWebviewPanel(
    VIEWS.DASHBOARD, 
    'Div Finder — UUID DB', 
    vscode.ViewColumn.One, 
    { enableScripts: true, retainContextWhenHidden: true }
  );

  panel.webview.html = getHtml(context.extensionUri);

  // Message Handler
  panel.webview.onDidReceiveMessage(async (msg) => {
    switch (msg.command) {
      case 'refresh':
        const db = await indexManager.read();
        panel.webview.postMessage({ command: 'db', payload: db });
        break;
        
      case 'open':
        await openLocation(msg.payload.uri, msg.payload.line);
        break;
        
      case 'rebuild':
        const items = await indexManager.rebuildFromWorkspace();
        panel.webview.postMessage({ command: 'db', payload: items });
        vscode.window.showInformationMessage(`Rebuilt DB — ${items.length} UUIDs found.`);
        break;
        
      case 'export':
        vscode.commands.executeCommand('div-finder.exportDb');
        break;
    }
  });

  // Init
  indexManager.read().then(db => {
    panel.webview.postMessage({ command: 'db', payload: db });
  });

  return panel;
}

function getHtml() {
  return `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      body { font-family: system-ui, sans-serif; padding: 12px; }
      .controls { display:flex; gap:8px; margin-bottom:8px; }
      input { flex:1; padding:6px; }
      .item { padding:8px; border-bottom:1px solid #eee; cursor:pointer; }
      .item:hover { background:#f3f3f3; color: #333; }
      .badge { background:#eee; color:#000; padding:2px 6px; border-radius:4px; font-size:11px; margin-left:6px; }
      .meta { font-size:11px; color:#666; margin-top:2px; }
    </style>
  </head>
  <body>
    <div class="controls">
      <input id="q" type="text" placeholder="Search UUID, file, function..." />
      <button id="refresh">Refresh</button>
      <button id="rebuild">Rebuild</button>
      <button id="export">Export</button>
    </div>
    <div id="count" style="margin-bottom:10px; font-size:0.9em; color:#888;"></div>
    <div id="list"></div>
  
    <script>
      const vscode = acquireVsCodeApi();
      let db = [];
  
      const escapeHtml = (s) => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  
      function render(filter = '') {
        const f = filter.toLowerCase();
        const filtered = db.filter(d => 
          (d.uuid && d.uuid.toLowerCase().includes(f)) ||
          (d.uri && d.uri.toLowerCase().includes(f)) ||
          (d.functionPath && d.functionPath.toLowerCase().includes(f))
        );
        
        document.getElementById('count').innerText = filtered.length + ' items';
        const list = document.getElementById('list');
        list.innerHTML = filtered.map(item => \`
          <div class="item" onclick="openFile('\${item.uri}', \${item.line})">
            <div>
              <strong>\${escapeHtml(item.uuid)}</strong>
              <span class="badge">\${escapeHtml(item.functionPath)}</span>
            </div>
            <div class="meta">\${escapeHtml(item.uri)} : \${item.line}</div>
          </div>
        \`).join('');
      }
  
      function openFile(uri, line) {
        vscode.postMessage({ command: 'open', payload: { uri, line } });
      }
  
      window.addEventListener('message', e => {
        if (e.data.command === 'db') {
          db = e.data.payload || [];
          render(document.getElementById('q').value);
        }
      });
  
      document.getElementById('q').addEventListener('input', e => render(e.target.value));
      document.getElementById('refresh').addEventListener('click', () => vscode.postMessage({ command: 'refresh' }));
      document.getElementById('rebuild').addEventListener('click', () => vscode.postMessage({ command: 'rebuild' }));
      document.getElementById('export').addEventListener('click', () => vscode.postMessage({ command: 'export' }));
      
      // Init
      vscode.postMessage({ command: 'refresh' });
    </script>
  </body>
  </html>`;
}

module.exports = { createUuidWebviewPanel };