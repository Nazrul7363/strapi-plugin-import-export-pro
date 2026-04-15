'use strict';

const axios = require('axios');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Concurrency limiter for uploads (max 5)
const uploadLimit = (() => {
    let activeCount = 0;
    const queue = [];
    const max = 5;

    const next = () => {
        if (activeCount < max && queue.length > 0) {
            activeCount++;
            const { resolve } = queue.shift();
            resolve();
        }
    };

    return async (fn) => {
        if (activeCount >= max) {
            await new Promise(resolve => queue.push({ resolve }));
        } else {
            activeCount++;
        }
        try {
            return await fn();
        } finally {
            activeCount--;
            next();
        }
    };
})();

module.exports = ({ strapi }) => ({
    async process(rows, contentType, mapping) {
        strapi.log.info(`[ImportExportPro Importer] Processing ${rows.length} rows for ${contentType} ...`);
        const results = { created: 0, updated: 0, failed: [] };
        const uploadCache = new Map();

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            try {
                let skuVal = row.sku;
                if (mapping) {
                    const skuColumn = Object.keys(mapping).find(key => mapping[key] === 'sku');
                    if (skuColumn && row[skuColumn]) skuVal = row[skuColumn];
                }

                if (!skuVal) {
                    strapi.log.warn(`[ImportExportPro Importer] Skipping row ${i + 1}: Missing SKU`);
                    throw new Error('Missing SKU');
                }

                const existing = await strapi.documents(contentType).findMany({
                    filters: { sku: { $eq: skuVal } },
                    limit: 1,
                });

                const data = {};

                for (const key in row) {
                    let finalKey = key;
                    if (mapping) {
                        if (mapping[key]) {
                            finalKey = mapping[key];
                        } else {
                            continue; // Skip columns that are not mapped
                        }
                    }
                    data[finalKey] = this.safeParse(row[key]);
                }

                // --------- Handle Images Logic ----------
                if (data.Images !== undefined) {
                    let rawImages = data.Images;
                    let imageIds = [];

                    if (!rawImages || rawImages === 'null') {
                        data.Images = [];
                    } else {
                        // Case A: Existing Export (JSON) handling - parsed into array by safeParse
                        if (Array.isArray(rawImages)) {
                            imageIds = rawImages
                                .filter(img => img && typeof img === 'object' && img.id !== undefined)
                                .map(img => img.id);
                        }
                        // Case B & C: Strings (Single URL, multiple comma-separated URLs or JSON string)
                        else if (typeof rawImages === 'string') {
                            rawImages = rawImages.trim();

                            if (rawImages.length > 0) {
                                let isJson = false;
                                try {
                                    const parsed = JSON.parse(rawImages);
                                    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id !== undefined) {
                                        imageIds = parsed.map(img => img.id);
                                        isJson = true;
                                    } else if (!isJson && typeof parsed === 'object' && parsed !== null && parsed?.id) {
                                        imageIds = [parsed.id];
                                        isJson = true;
                                    }
                                } catch (err) {
                                    // Not JSON -> handle as URL(s)
                                }

                                if (!isJson) {
                                    const urls = [...new Set(rawImages.split(',').map(u => u.trim()).filter(Boolean))];

                                    const uploadPromises = urls.map(url => {
                                        return uploadLimit(async () => {
                                            if (uploadCache.has(url)) {
                                                return uploadCache.get(url);
                                            }

                                            try {
                                                new URL(url);
                                            } catch {
                                                strapi.log.warn(`[ImportExportPro] Invalid URL skipped: ${url}`);
                                                return null;
                                            }

                                            strapi.log.info(`[ImportExportPro] Uploading image: ${url}`);
                                            const id = await this.uploadImageFromUrl(url, strapi);
                                            if (id) {
                                                uploadCache.set(url, id);
                                                return id;
                                            }
                                            strapi.log.warn(`[ImportExportPro] Image upload failed for URL: ${url}`);
                                            return null;
                                        });
                                    });

                                    const ids = await Promise.all(uploadPromises);
                                    imageIds = ids.filter(id => id !== null);
                                }
                            }
                        }

                        // Assign strictly the IDs array format
                        data.Images = imageIds;
                        strapi.log.info(`[Image Import] Final Image IDs for row: ${JSON.stringify(imageIds)}`);
                        if (!imageIds.length) {
                            strapi.log.warn(`[Image Import] No images attached for this row`);
                        }
                    }
                }
                // ----------------------------------------

                if (existing.length) {
                    strapi.log.info(`[ImportExportPro Importer] Updating document with SKU: ${skuVal}`);
                    await strapi.documents(contentType).update({
                        documentId: existing[0].documentId,
                        data,
                    });
                    results.updated++;
                } else {
                    strapi.log.info(`[ImportExportPro Importer] Creating new document with SKU: ${skuVal}`);
                    await strapi.documents(contentType).create({ data });
                    results.created++;
                }
            } catch (err) {
                let skuVal = row.sku || 'UNKNOWN';
                if (mapping) {
                    const skuColumn = Object.keys(mapping).find(key => mapping[key] === 'sku');
                    if (skuColumn && row[skuColumn]) skuVal = row[skuColumn];
                }
                strapi.log.error(`[ImportExportPro Importer] Failed on row ${i + 1} (SKU: ${skuVal}): ${err.message}`);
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

    async uploadImageFromUrl(url, strapi, retryCount = 0) {
        strapi.log.info(`[Image Import] Processing URL: ${url}`);
        const encodedUrl = encodeURI(url);
        strapi.log.info(`[Image Import] Encoded URL: ${encodedUrl}`);

        try {
            strapi.log.info(`[Image Import] Downloading image...`);
            const response = await axios.get(encodedUrl, { responseType: 'arraybuffer' });
            const buffer = Buffer.from(response.data, 'binary');
            strapi.log.info(`[Image Import] Download success. Size: ${buffer.length}`);

            let filename = url.substring(url.lastIndexOf('/') + 1);
            filename = filename.split('?')[0] || `image_${Date.now()}`;

            const mimeType = response.headers['content-type'] || 'application/octet-stream';
            strapi.log.info(`[Image Import] Content-Type: ${mimeType}`);

            if (!mimeType.startsWith('image/')) {
                strapi.log.warn(`[Image Import] Skipped - Not an image: ${url}`);
                return null;
            }

            strapi.log.info(`[Image Import] Uploading to Strapi...`);

            const tempFilePath = path.join(os.tmpdir(), `${Date.now()}-${filename}`);
            fs.writeFileSync(tempFilePath, buffer);

            let uploadedFiles;
            try {
                const uploadFile = {
                    filepath: tempFilePath,
                    path: tempFilePath,
                    originalFilename: filename,
                    name: filename,
                    mimetype: mimeType,
                    type: mimeType,
                    size: buffer.length,
                };

                uploadedFiles = await strapi.plugin('upload').service('upload').upload({
                    data: {
                        fileInfo: {
                            name: filename,
                            alternativeText: filename,
                            caption: filename,
                        },
                    },
                    files: uploadFile,
                });
            } finally {
                if (fs.existsSync(tempFilePath)) {
                    fs.unlinkSync(tempFilePath);
                }
            }

            if (uploadedFiles && uploadedFiles.length > 0) {
                strapi.log.info(`[Image Import] Upload success. File ID: ${uploadedFiles[0].id}`);
                return uploadedFiles[0].id;
            }

            strapi.log.error(`[Image Import] Upload failed - no files returned`);
            return null;
        } catch (error) {
            strapi.log.error(`[Image Import] FAILED for URL: ${url}`);
            strapi.log.error(`[Image Import] Encoded URL: ${encodeURI(url)}`);
            strapi.log.error(`[Image Import] Error Message: ${error.message}`);

            if (error.response) {
                strapi.log.error(`[Image Import] Status: ${error.response.status}`);
                strapi.log.error(`[Image Import] Response: ${JSON.stringify(error.response.data)}`);
            }

            if (retryCount < 2) {
                strapi.log.warn(`[Image Import] Retrying (${retryCount + 1}/2)...`);
                return this.uploadImageFromUrl(url, strapi, retryCount + 1);
            }

            return null;
        }
    }
});
