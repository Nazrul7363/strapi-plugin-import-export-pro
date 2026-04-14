'use strict';

module.exports = ({ strapi }) => ({
    async importData(ctx) {
        strapi.log.info('[ImportExportPro] Starting importData process');
        const { contentType } = ctx.query;
        const file = ctx.request.files?.file;

        if (!contentType) {
            strapi.log.error('[ImportExportPro] Import failed: Missing contentType');
            return ctx.badRequest('Missing contentType');
        }
        if (!file) {
            strapi.log.error('[ImportExportPro] Import failed: No file uploaded');
            return ctx.badRequest('No file uploaded');
        }

        strapi.log.info(`[ImportExportPro] File received for contentType: ${contentType}`);

        try {
            const parser = strapi.plugin('import-export-pro').service('parser');
            const importer = strapi.plugin('import-export-pro').service('importer');

            strapi.log.info('[ImportExportPro] Parsing file...');
            const rows = await parser.parseFile(file);
            strapi.log.info(`[ImportExportPro] File parsed successfully. Found ${rows.length} rows.`);

            strapi.log.info('[ImportExportPro] Processing rows...');
            const result = await importer.process(rows, contentType);

            strapi.log.info(`[ImportExportPro] Import completed. Created: ${result.created}, Updated: ${result.updated}, Failed: ${result.failed.length}`);
            ctx.body = result;
        } catch (error) {
            strapi.log.error(`[ImportExportPro] Import failed with error: ${error.message}`);
            strapi.log.error(error.stack);
            return ctx.internalServerError('An error occurred during import');
        }
    },
});