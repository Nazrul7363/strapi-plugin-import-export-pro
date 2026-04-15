import React, { useState } from 'react';
import { Button } from '@strapi/design-system';

const ExportButton = ({ slug }) => {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button variant="secondary" onClick={() => setOpen(true)}>
                Export
            </Button>

            {open && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                    backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{
                        background: '#fff', borderRadius: '8px', padding: '24px',
                        width: '400px', maxWidth: '90%', boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                        color: '#32324d', fontFamily: 'system-ui, sans-serif'
                    }}>
                        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px' }}>Export Data Config</h2>
                        <p style={{ marginBottom: '16px' }}>What format would you like to export your documents to?</p>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <Button variant="secondary" onClick={() => { window.open(`/api/import-export-pro/export?contentType=${slug}&format=csv`); setOpen(false); }}>Download as CSV</Button>
                            <Button variant="secondary" onClick={() => { window.open(`/api/import-export-pro/export?contentType=${slug}&format=xlsx`); setOpen(false); }}>Download as Excel (XLSX)</Button>
                            <Button variant="secondary" onClick={() => { window.open(`/api/import-export-pro/export?contentType=${slug}&format=json`); setOpen(false); }}>Download as JSON</Button>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                            <Button variant="tertiary" onClick={() => setOpen(false)}>Cancel</Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ExportButton;