import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ExportButton from '../../components/ExportButton.jsx';
import ImportButton from '../../components/ImportButton.jsx';

const ImportExportActions = (props) => {
    const location = useLocation();

    // In Strapi v5, injection zone props don't always pass the slug directly.
    // We can confidently extract it from the admin URL pathname if missing!
    let slug = props.slug || props.layout?.contentType?.uid;
    
    if (!slug) {
        // Look for typical Strapi UIDs in the URL like api::article.article or plugin::user.user
        const match = location.pathname.match(/([\w-]+::[\w-]+\.[\w-]+)/);
        if (match && match[1]) {
            slug = match[1];
        }
    }

    useEffect(() => {
        console.log('[ImportExportActions] Injected into list view. Detected slug:', slug);
        console.log('[ImportExportActions] Pathname fallback used:', location.pathname);
    }, [slug, location.pathname]);

    if (!slug) {
        console.warn('[ImportExportActions] Slug not found in props or URL. Buttons will not be rendered.');
        return null;
    }

    return (
        React.createElement(
            'div',
            { style: { display: 'flex', gap: '8px' } },
            React.createElement(ExportButton, { slug }),
            React.createElement(ImportButton, { slug })
        )
    );
};

export default ImportExportActions;