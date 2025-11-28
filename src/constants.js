module.exports = {
  UUID_KEY: 'divFinder.uuidIndex',
  COMMANDS: {
    ADD_UUIDS: 'div-finder.addUuids',
    FIND_UUID: 'div-finder.findUuid',
    OPEN_PANEL: 'div-finder.openUuidPanel',
    REBUILD_DB: 'div-finder.rebuildDb',
    EXPORT_DB: 'div-finder.exportDb',
  },
  VIEWS: {
    DASHBOARD: 'divFinderUuidDb',
  },
  GLOB_PATTERNS: {
    SRC_FILES: '**/src/**/*.{js,jsx,ts,tsx}',
    IGNORE: '**/node_modules/**',
  },
};