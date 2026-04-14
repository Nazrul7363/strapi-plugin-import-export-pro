# 📊 Strapi Plugin Import/Export Pro - Project Graph Map

## 🏗️ Architecture Overview

```
strapi-plugin-import-export-pro/
│
├── 📄 Entry Points
│   ├── strapi-server.js ──────────────────► server/index.js
│   └── strapi-admin.js ───────────────────► admin/src/index.js
│
├── 🖥️ Server (Backend)
│   ├── index.js ──────────────────────────► Plugin Registration
│   ├── routes/
│   │   └── index.js ──────────────────────► API Routes (GET /export, POST /import)
│   ├── controllers/
│   │   ├── import.js ─────────────────────► Import Controller
│   │   └── export.js ─────────────────────► Export Controller
│   └── services/
│       ├── parser.js ─────────────────────► File Parsing (CSV, JSON, XLSX)
│       └── importer.js ───────────────────► Data Processing & Upsert Logic
│
└── 🎨 Admin (Frontend)
    ├── src/
    │   ├── index.js ──────────────────────► Plugin Registration & Component Injection
    │   ├── pluginId.js ───────────────────► 'import-export-pro'
    │   ├── components/
    │   │   ├── ImportButton.jsx ──────────► File Upload & Import Trigger
    │   │   └── ExportButton.jsx ──────────► Export Data Download
    │   └── extensions/
    │       └── content-manager/
    │           └── index.js ──────────────► ListView Actions Injection
    │
    └── Dependencies: @strapi/design-system, @strapi/icons, axios
```

---

## 🔄 Data Flow Diagrams

### Import Flow
```
User (Admin UI)
    │
    ├─► [ImportButton.jsx]
    │       │
    │       ├─► File Selection (CSV/JSON/XLSX)
    │       │
    │       └─► POST /api/import-export-pro/import?contentType={slug}
    │               │
    │               ▼
    │       [import.js Controller]
    │               │
    │               ├─► Validate: contentType & file
    │               │
    │               ▼
    │       [parser.js Service]
    │               │
    │               ├─► Detect file type (ext)
    │               ├─► Parse: JSON / CSV / XLSX
    │               │
    │               ▼
    │       [importer.js Service]
    │               │
    │               ├─► For each row:
    │               │       │
    │               │       ├─► Validate SKU (required)
    │               │       │
    │               │       ├─► Find existing by SKU
    │               │       │
    │               │       ├─► UPDATE (if exists)
    │               │       │   OR
    │               │       └─► CREATE (if new)
    │               │
    │               └─► Return: { created, updated, failed[] }
    │
    └─► Alert: "Import completed"
```

### Export Flow
```
User (Admin UI)
    │
    ├─► [ExportButton.jsx]
    │       │
    │       └─► GET /api/import-export-pro/export?contentType={slug}&format=csv
    │               │
    │               ▼
    │       [export.js Controller]
    │               │
    │               ├─► Validate: contentType
    │               │
    │               ├─► Query: strapi.documents(contentType).findMany()
    │               │       └─► populate: '*', limit: 10000
    │               │
    │               ├─► Transform: Objects → Strings (for CSV compatibility)
    │               │
    │               ├─► Format: JSON / CSV (via json2csv)
    │               │
    │               └─► Response: ctx.body (downloadable file)
    │
    └─► Browser Download
```

---

## 🔗 Component Relationships

### Server-Side Dependencies
```
server/index.js
    │
    ├─► routes/index.js
    │       │
    │       ├─► GET /export ──► exportController.exportData
    │       └─► POST /import ─► importController.importData
    │
    ├─► controllers/import.js
    │       │
    │       ├─► parser.parseFile(file)
    │       └─► importer.process(rows, contentType)
    │
    ├─► controllers/export.js
    │       │
    │       └─► strapi.documents(contentType).findMany()
    │
    ├─► services/parser.js
    │       │
    │       ├─► csv-parser (npm)
    │       ├─► xlsx (npm)
    │       └─► fs (native)
    │
    └─► services/importer.js
            │
            └─► strapi.documents(contentType).create/update()
```

### Admin-Side Dependencies
```
admin/src/index.js
    │
    ├─► app.registerPlugin()
    │
    └─► app.injectContentManagerComponent()
            │
            └─► 'listView' → 'actions'
                    │
                    └─► extensions/content-manager/index.js
                            │
                            ├─► ExportButton.jsx
                            │       │
                            │       └─► @strapi/design-system/Button
                            │
                            └─► ImportButton.jsx
                                    │
                                    ├─► @strapi/design-system/Button
                                    └─► axios (HTTP client)
```

---

## 📦 External Dependencies

### Runtime Dependencies
```
package.json
    │
    ├─► axios ^1.15.0 ───────────────────► HTTP requests (admin)
    ├─► csv-parser ^3.2.0 ───────────────► CSV file parsing
    ├─► json2csv ^6.0.0-alpha.2 ─────────► JSON → CSV conversion
    ├─► p-queue ^9.1.2 ──────────────────► (Unused - potential enhancement)
    ├─► uuid ^13.0.0 ────────────────────► (Unused - potential enhancement)
    └─► xlsx ^0.18.5 ────────────────────► Excel file parsing
```

### Peer Dependencies
```
    ├─► @strapi/strapi ^5.0.0 ───────────► Strapi v5 core
    ├─► @strapi/design-system ^2.0.0 ────► Admin UI components
    └─► @strapi/icons ^2.0.0 ────────────► Admin UI icons
```

---

## 🗺️ API Endpoints

| Method | Path | Handler | Description |
|--------|------|---------|-------------|
| `GET` | `/api/import-export-pro/export` | `export.exportData` | Export content type data |
| `POST` | `/api/import-export-pro/import` | `import.importData` | Import data from file |

### Query Parameters
- **Export**: `contentType` (required), `format` (optional: json/csv, default: json)
- **Import**: `contentType` (required), `file` (multipart form data)

---

## 🔍 Key Features & Logic

### Parser Service (`parser.js`)
- **Supported Formats**: JSON, CSV, XLSX
- **Auto-detection**: Based on file extension
- **Output**: Array of row objects

### Importer Service (`importer.js`)
- **Upsert Logic**: Update if SKU exists, Create if new
- **Validation**: SKU is required field
- **Error Handling**: Tracks failed rows with error messages
- **Safe Parsing**: Attempts JSON.parse on string values

### Export Controller (`export.js`)
- **Population**: `populate: '*'` (all relations)
- **Limit**: 10,000 records max
- **Transformation**: Objects → JSON strings (CSV compatibility)
- **Formats**: JSON (native), CSV (via json2csv)

---

## ⚠️ Identified Issues & Opportunities

### Unused Dependencies
- `p-queue` - Could be used for batch processing
- `uuid` - Could be used for job tracking
- `@strapi/icons` - Not imported in admin components

### Missing Features
- ❌ No authentication/authorization checks on endpoints
- ❌ No rate limiting or pagination for large exports
- ❌ No progress tracking for imports
- ❌ No file validation (size, type verification)
- ❌ No export format selection UI (hardcoded to CSV)
- ❌ No relation handling in imports
- ❌ No rollback mechanism for failed imports

### Potential Improvements
- 🚀 Use `p-queue` for concurrent import processing
- 🚀 Add transaction support for atomic imports
- 🚀 Implement background jobs for large files
- 🚀 Add import/export templates
- 🚀 Support for media uploads
- 🚀 Add filtering/query options for exports

---

## 📊 File Size Analysis

| File | Size | Purpose |
|------|------|---------|
| package-lock.json | 740 KB | Dependency lock file |
| server/services/importer.js | 1.4 KB | Core import logic |
| server/services/parser.js | 0.9 KB | File parsing |
| server/controllers/export.js | 1.0 KB | Export endpoint |
| admin/src/components/ImportButton.jsx | 0.97 KB | Import UI |
| server/controllers/import.js | 0.62 KB | Import endpoint |
| server/index.js | 0.57 KB | Plugin registration |
| admin/src/extensions/content-manager/index.js | 0.55 KB | UI injection |

---

## 🎯 Plugin Integration Points

### Strapi Server Integration
```javascript
strapi.plugin('import-export-pro').service('parser')
strapi.plugin('import-export-pro').service('importer')
strapi.documents(contentType).findMany/create/update
```

### Strapi Admin Integration
```javascript
app.injectContentManagerComponent('listView', 'actions', {...})
```

---

## 📈 Complexity Metrics

- **Total Files**: 13 (excluding node_modules & build artifacts)
- **Server Files**: 7
- **Admin Files**: 5
- **Entry Points**: 2
- **Services**: 2
- **Controllers**: 2
- **Routes**: 2 (1 file)
- **Components**: 2
- **Lines of Code (approx)**: ~400 LOC

---

*Generated: 2026-04-14*
*Plugin Version: 1.0.0*
*Strapi Version: v5*
