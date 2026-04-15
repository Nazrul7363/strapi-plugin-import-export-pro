'use strict';

const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');

module.exports = ({ strapi }) => ({
        async parseFile(file) {
        const fileName = file.name || file.originalFilename;
        const filePath = file.path || file.filepath;

        strapi.log.info(`[ImportExportPro Parser] Received file parsing request: ${fileName}`);
        
        // Validate file exists and has path
        if (!filePath) {
            strapi.log.error('[ImportExportPro Parser] File path is missing');
            throw new Error('File path is missing. Ensure file upload is configured correctly.');
        }
        
        const ext = fileName.split('.').pop().toLowerCase();
        strapi.log.info(`[ImportExportPro Parser] File extension: ${ext}`);

        if (ext === 'json') {
            strapi.log.info('[ImportExportPro Parser] Parsing as JSON...');
            return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        }

        if (ext === 'csv') {
            strapi.log.info('[ImportExportPro Parser] Parsing as CSV...');
            const results = [];
            return new Promise((resolve, reject) => {
                fs.createReadStream(filePath)
                    .pipe(csv())
                    .on('data', (data) => results.push(data))
                    .on('end', () => {
                        strapi.log.info(`[ImportExportPro Parser] CSV parsing finished.`);
                        resolve(results);
                    })
                    .on('error', (err) => {
                        strapi.log.error(`[ImportExportPro Parser] CSV parsing error: ${err.message}`);
                        reject(err);
                    });
            });
        }

        if (ext === 'xlsx') {
            strapi.log.info('[ImportExportPro Parser] Parsing as XLSX...');
            const wb = XLSX.readFile(filePath);
            const sheet = wb.Sheets[wb.SheetNames[0]];
            return XLSX.utils.sheet_to_json(sheet);
        }

                strapi.log.error(`[ImportExportPro Parser] Unsupported file type: ${ext}`);
        throw new Error(`Unsupported file type: ${ext}. Only CSV, JSON, and XLSX files are supported.`);
    },
});