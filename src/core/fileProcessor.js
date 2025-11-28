const { generateUuid, isValidUuid } = require('../utils/uuid');

/**
 * Normalizes a class string and appends a UUID if one doesn't exist.
 * @param {string} classStr 
 * @returns {string}
 */
function ensureUuidOnClassString(classStr) {
  const parts = classStr.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return classStr;

  const lastToken = parts[parts.length - 1];
  if (isValidUuid(lastToken)) return classStr;

  parts.push(generateUuid());
  return parts.join(' ');
}

/**
 * Scans text up from a specific line to find the enclosing function/class.
 * @param {vscode.TextDocument} document 
 * @param {number} lineNumber 
 * @returns {string}
 */
function getEnclosingFunctionPath(document, lineNumber) {
  for (let l = lineNumber; l >= 0; l--) {
    const line = document.lineAt(l).text.trim();
    
    // Heuristics for function detection
    const patterns = [
      { regex: /^function\s+([A-Za-z0-9_$]+)\s*\(/, type: 'function' },
      { regex: /^(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\(|function|\w)/, type: 'var' },
      { regex: /^class\s+([A-Za-z0-9_$]+)/, type: 'class' },
      { regex: /^([A-Za-z0-9_$]+)\s*\(/, type: 'method' }, // Object method shorthand
      { regex: /^<([A-Za-z0-9_$.]+)/, type: 'jsx' } // JSX Tag
    ];

    for (const { regex, type } of patterns) {
      const match = line.match(regex);
      if (match) return `${match[1]} (${type})`;
    }
  }
  return '(root)';
}

/**
 * Processes file text to inject UUIDs into class attributes.
 * @param {string} text 
 * @returns {{ text: string, changed: boolean }}
 */
function processFileText(text) {
  let changed = false;

  const replaceHandler = (_, namePart, inner) => {
    const newInner = ensureUuidOnClassString(inner);
    if (newInner !== inner) changed = true;
    return _; // Placeholder, logic continues below
  };

  // Helper to run replacement and capture change status
  const replace = (regex, wrapperFn) => {
    text = text.replace(regex, (m, namePart, inner) => {
      const newInner = ensureUuidOnClassString(inner);
      if (newInner !== inner) changed = true;
      return wrapperFn(namePart || '', newInner);
    });
  };

  // 1. Double quoted: class="..."
  replace(/class(Name)?\s*=\s*"([^"]*)"/g, (n, i) => `class${n}="${i}"`);

  // 2. Single quoted: class='...'
  replace(/class(Name)?\s*=\s*'([^']*)'/g, (n, i) => `class${n}='${i}'`);

  // 3. Template literal: className={`...`}
  replace(/class(Name)?\s*=\s*{\s*`([^${}]*)`\s*}/g, (n, i) => `class${n}={\`${i}\`}`);

  // 4. JSX Expression string: className={"..."}
  replace(/class(Name)?\s*=\s*{\s*"([^"]*)"\s*}/g, (n, i) => `class${n}={\ "${i}\"}`);
  
  // 5. JSX Expression single: className={'...'}
  replace(/class(Name)?\s*=\s*{\s*'([^']*)'\s*}/g, (n, i) => `class${n}={'${i}'}`);

  return { text, changed };
}

module.exports = { processFileText, getEnclosingFunctionPath };