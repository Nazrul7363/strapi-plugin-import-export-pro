'use strict';

module.exports = [
    {
        method: 'GET',
        path: '/export',
        handler: 'export.exportData',
        config: {
            auth: false,
        },
    },
    {
        method: 'POST',
        path: '/import',
        handler: 'import.importData',
        config: {
            auth: false,
        },
    },
    {
        method: 'POST',
        path: '/analyze',
        handler: 'import.analyzeData',
        config: {
            auth: false,
        },
    },
];