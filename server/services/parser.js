'use strict';

const fs = require('fs');
const csv = require('csv-parser');
const XLSX = require('xlsx');

module.exports = ({ strapi }) => ({
    async parseFile(file) {
        strapi.log.info(`[ImportExportPro Parser] Received file parsing request: ${file.name}`);
        const ext = file.name.split('.').pop().toLowerCase();

        if (ext === 'json') {
            strapi.log.info('[ImportExportPro Parser] Parsing as JSON...');
            return JSON.parse(fs.readFileSync(file.path, 'utf-8'));
        }

        if (ext === 'csv') {
            strapi.log.info('[ImportExportPro Parser] Parsing as CSV...');
            const results = [];
            return new Promise((resolve, reject) => {
                fs.createReadStream(file.path)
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
            const wb = XLSX.readFile(file.path);
            const sheet = wb.Sheets[wb.SheetNames[0]];
            return XLSX.utils.sheet_to_json(sheet);
        }

        strapi.log.error(`[ImportExportPro Parser] Unsupported file type: ${ext}`);
        throw new Error(`Unsupported file type: ${ext}`);
    },
});