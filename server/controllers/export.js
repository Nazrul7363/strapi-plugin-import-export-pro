'use strict';

module.exports = ({ strapi }) => ({
    async exportData(ctx) {
        strapi.log.info('[ImportExportPro] Starting exportData process');
        const { contentType, format = 'json' } = ctx.query;

        if (!contentType) {
            strapi.log.error('[ImportExportPro] Export failed: Missing contentType');
            return ctx.badRequest('Missing contentType');
        }

        strapi.log.info(`[ImportExportPro] Export requested for contentType: ${contentType}, format: ${format}`);

        try {
            strapi.log.info(`[ImportExportPro] Fetching documents from ${contentType}...`);
            const data = await strapi.documents(contentType).findMany({
                populate: '*',
                limit: 10000,
            });
            strapi.log.info(`[ImportExportPro] Successfully fetched ${data.length} documents.`);

            strapi.log.info('[ImportExportPro] Transforming data...');
            const transformed = data.map((entry) => {
                const obj = {};

                for (const key in entry) {
                    const val = entry[key];

                    if (typeof val === 'object' && val !== null) {
                        obj[key] = JSON.stringify(val);
                    } else {
                        obj[key] = val;
                    }
                }

                return obj;
            });

            if (format === 'json') {
                strapi.log.info('[ImportExportPro] Exporting as JSON...');
                ctx.body = transformed;
                return;
            }

            strapi.log.info('[ImportExportPro] Exporting as CSV...');
            const { parse } = require('json2csv');
            ctx.body = parse(transformed);
            strapi.log.info('[ImportExportPro] Export completed successfully.');
        } catch (error) {
            strapi.log.error(`[ImportExportPro] Export failed with error: ${error.message}`);
            strapi.log.error(error.stack);
            return ctx.internalServerError('An error occurred during export');
        }
    },
});