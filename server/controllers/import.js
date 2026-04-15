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

            const mappingStr = ctx.request.body.mapping;
            let mapping = null;
            if (mappingStr) {
                try {
                    mapping = JSON.parse(mappingStr);
                    strapi.log.info(`[ImportExportPro] Mapping provided: ${mappingStr}`);
                } catch (e) {
                    strapi.log.error('[ImportExportPro] Invalid mapping JSON string provided.');
                }
            }

            strapi.log.info('[ImportExportPro] Parsing file...');
            const rows = await parser.parseFile(file);
            strapi.log.info(`[ImportExportPro] File parsed successfully. Found ${rows.length} rows.`);

            strapi.log.info('[ImportExportPro] Processing rows...');
            const result = await importer.process(rows, contentType, mapping);

            strapi.log.info(`[ImportExportPro] Import completed. Created: ${result.created}, Updated: ${result.updated}, Failed: ${result.failed.length}`);
            ctx.body = result;
        } catch (error) {
            strapi.log.error(`[ImportExportPro] Import failed with error: ${error.message}`);
            strapi.log.error(error.stack);
            return ctx.internalServerError('An error occurred during import');
        }
    },

    async analyzeData(ctx) {
        strapi.log.info('[ImportExportPro] Analyzing file for mapping...');
        const { contentType } = ctx.query;
        const file = ctx.request.files?.file;

        if (!contentType || !file) {
            return ctx.badRequest('Missing contentType or file');
        }

        try {
            const parser = strapi.plugin('import-export-pro').service('parser');
            const rows = await parser.parseFile(file);
            const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

            // Fetch schema attributes from Strapi content-types
            const contentTypeObj = strapi.contentTypes[contentType];
            const attributes = contentTypeObj ? Object.keys(contentTypeObj.attributes) : [];

            ctx.body = { fileHeaders: headers, strapiAttributes: attributes };
        } catch (error) {
            strapi.log.error(`[ImportExportPro] Analyze failed: ${error.message}`);
            return ctx.internalServerError('An error occurred during file analysis');
        }
    },
});