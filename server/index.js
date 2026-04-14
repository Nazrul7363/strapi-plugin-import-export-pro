'use strict';

const routes = require('./routes');
const importController = require('./controllers/import');
const exportController = require('./controllers/export');
const importerService = require('./services/importer');
const parserService = require('./services/parser');

module.exports = {
    routes: {
        'content-api': {
            type: 'content-api',
            routes,
        },
    },

    controllers: {
        import: importController,
        export: exportController,
    },

    services: {
        importer: importerService,
        parser: parserService,
    },
};