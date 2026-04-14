import React from 'react';
import { Button } from '@strapi/design-system';

const ExportButton = ({ slug }) => {
    return (
        <Button
            variant="secondary"
            onClick={() => {
                console.log('[ExportButton] Export triggered for slug:', slug);
                window.open(
                    `/api/import-export-pro/export?contentType=${slug}&format=csv`
                );
            }}
        >
            Export
        </Button>
    );
};

export default ExportButton;