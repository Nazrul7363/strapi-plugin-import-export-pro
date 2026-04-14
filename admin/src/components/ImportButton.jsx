import React, { useRef } from 'react';
import axios from 'axios';
import { Button } from '@strapi/design-system';

const ImportButton = ({ slug }) => {
    const fileRef = useRef();

    const handleUpload = async (e) => {
        const file = e.target.files[0];
        console.log('[ImportButton] Upload triggered for slug:', slug, 'File selected:', file?.name);
        if (!file) {
             console.warn('[ImportButton] No file selected.');
             return;
        }

        const form = new FormData();
        form.append('file', file);

        try {
            console.log('[ImportButton] Sending POST request to /api/import-export-pro/import...');
            const response = await axios.post(
                `/api/import-export-pro/import?contentType=${slug}`,
                form
            );
            console.log('[ImportButton] Import completed response:', response.data);
            alert(`Import completed! Created: ${response.data.created}, Updated: ${response.data.updated}, Failed: ${response.data.failed.length}`);
        } catch (err) {
            console.error('[ImportButton] Import request failed!', err);
            alert('Import failed. Check the console for details.');
        }
    };

    return (
        <>
            <input
                type="file"
                ref={fileRef}
                hidden
                onChange={handleUpload}
            />

            <Button
                variant="secondary"
                onClick={() => {
                   console.log('[ImportButton] Button clicked, firing file input click');
                   fileRef.current.click();
                }}
            >
                Import
            </Button>
        </>
    );
};

export default ImportButton;