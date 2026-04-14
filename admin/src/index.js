import pluginId from './pluginId';
import ImportExportActions from './extensions/content-manager';

export default {
    register(app) {
        app.registerPlugin({
            id: pluginId,
            name: 'Import Export Pro',
        });
    },

    bootstrap(app) {
        const contentManager = app.getPlugin('content-manager');

        if (!contentManager) {
            console.error('Content Manager plugin not found');
            return;
        }

        contentManager.injectComponent('listView', 'actions', {
            name: 'import-export-buttons',
            Component: ImportExportActions, // ✅ NOT async
        });
    },
};