'use strict';

module.exports = ({ strapi }) => ({
    async process(rows, contentType) {
        strapi.log.info(`[ImportExportPro Importer] Processing ${rows.length} rows for ${contentType} ...`);
        const results = { created: 0, updated: 0, failed: [] };

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            try {
                if (!row.sku) {
                    strapi.log.warn(`[ImportExportPro Importer] Skipping row ${i+1}: Missing SKU`);
                    throw new Error('Missing SKU');
                }

                const existing = await strapi.documents(contentType).findMany({
                    filters: { sku: { $eq: row.sku } },
                    limit: 1,
                });

                const data = {};

                for (const key in row) {
                    data[key] = this.safeParse(row[key]);
                }

                if (existing.length) {
                    strapi.log.info(`[ImportExportPro Importer] Updating document with SKU: ${row.sku}`);
                    await strapi.documents(contentType).update({
                        documentId: existing[0].documentId,
                        data,
                    });
                    results.updated++;
                } else {
                    strapi.log.info(`[ImportExportPro Importer] Creating new document with SKU: ${row.sku}`);
                    await strapi.documents(contentType).create({ data });
                    results.created++;
                }
            } catch (err) {
                strapi.log.error(`[ImportExportPro Importer] Failed on row ${i+1} (SKU: ${row.sku || 'UNKNOWN'}): ${err.message}`);
                results.failed.push({
                    row,
                    error: err.message,
                });
            }
        }

        strapi.log.info(`[ImportExportPro Importer] Processing complete. Result: ${JSON.stringify({ created: results.created, updated: results.updated, failedCount: results.failed.length })}`);
        return results;
    },

    safeParse(val) {
        try {
            return typeof val === 'string' ? JSON.parse(val) : val;
        } catch {
            return val;
        }
    },
});