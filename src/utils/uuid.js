const crypto = require('crypto');

/**
 * Generates a v4 UUID.
 * @returns {string}
 */
function generateUuid() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  
  // Polyfill for older Node environments
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (crypto.randomBytes(1)[0] % 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Validates if a string looks like a v4 UUID.
 * @param {string} token 
 * @returns {boolean}
 */
function isValidUuid(token) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token);
}

module.exports = { generateUuid, isValidUuid };