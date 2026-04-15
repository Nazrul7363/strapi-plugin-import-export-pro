import React, { useRef, useState } from 'react';
import axios from 'axios';
import { Button } from '@strapi/design-system';

const ImportButton = ({ slug }) => {
    const fileRef = useRef();
    const [file, setFile] = useState(null);
    const [step, setStep] = useState('idle'); // idle, analyze, map, importing, done
    const [headers, setHeaders] = useState([]);
    const [attributes, setAttributes] = useState([]);
    const [mapping, setMapping] = useState({});
    const [result, setResult] = useState(null);

    const handleUpload = async (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;

        setFile(selectedFile);
        setStep('analyze');

        const form = new FormData();
        form.append('file', selectedFile);

        try {
            const response = await axios.post(
                `/api/import-export-pro/analyze?contentType=${slug}`,
                form
            );
            setHeaders(response.data.fileHeaders || []);
            setAttributes(response.data.strapiAttributes || []);
            
            // Auto mapping
            const initialMapping = {};
            (response.data.fileHeaders || []).forEach(h => {
                const matchedAttr = (response.data.strapiAttributes || []).find(a => a.toLowerCase() === h.toLowerCase());
                if (matchedAttr) initialMapping[h] = matchedAttr;
            });
            setMapping(initialMapping);
            
            setStep('map');
        } catch (err) {
            console.error('[ImportButton] Analysis failed', err);
            alert('Failed to analyze file. Ensure it is CSV, JSON, or XLSX.');
            setStep('idle');
            setFile(null);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const handleImport = async () => {
        setStep('importing');
        const form = new FormData();
        form.append('file', file);
        form.append('mapping', JSON.stringify(mapping));

        try {
            const response = await axios.post(
                `/api/import-export-pro/import?contentType=${slug}`,
                form
            );
            setResult(response.data);
            setStep('done');
        } catch (err) {
            console.error('[ImportButton] Import request failed!', err);
            alert('Import failed. Check the console for details.');
            setStep('idle');
            setFile(null);
            if (fileRef.current) fileRef.current.value = '';
        }
    };

    const reset = () => {
        setStep('idle');
        setFile(null);
        setMapping({});
        if (fileRef.current) fileRef.current.value = '';
    }

    return (
        <>
            <input
                type="file"
                ref={fileRef}
                hidden
                accept=".csv,.json,.xlsx"
                onChange={handleUpload}
            />

            <Button
                variant="secondary"
                onClick={() => fileRef.current.click()}
            >
                Import
            </Button>

            {step !== 'idle' && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                    backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{
                        background: '#fff', borderRadius: '8px', padding: '24px',
                        width: '600px', maxWidth: '90%', boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                        color: '#32324d', fontFamily: 'system-ui, sans-serif'
                    }}>
                        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px' }}>Import Data Configuration</h2>
                        
                        {step === 'analyze' && <p>Analyzing file schema...</p>}
                        
                        {step === 'importing' && <p>Importing data, please wait...</p>}
                        
                        {step === 'done' && result && (
                            <div>
                                <p style={{ color: 'green', fontWeight: 'bold' }}>Import completed successfully!</p>
                                <ul style={{ marginTop: '10px', marginBottom: '20px' }}>
                                    <li>Created: {result.created}</li>
                                    <li>Updated: {result.updated}</li>
                                    <li>Failed: {result.failed?.length || 0}</li>
                                </ul>
                                <Button onClick={reset}>Close</Button>
                            </div>
                        )}

                        {step === 'map' && (
                            <div>
                                <p style={{ marginBottom: '16px' }}>Map columns from your file ({file?.name}) to Strapi fields.</p>
                                
                                <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #eaeaef', borderRadius: '4px', padding: '12px' }}>
                                    {headers.map(header => (
                                        <div key={header} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <span style={{ fontWeight: '500', width: '45%', overflow: 'hidden', textOverflow: 'ellipsis' }} title={header}>{header}</span>
                                            <span style={{ margin: '0 10px' }}>&rarr;</span>
                                            <select 
                                                value={mapping[header] || ''} 
                                                onChange={(e) => setMapping({...mapping, [header]: e.target.value})}
                                                style={{ width: '45%', padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
                                            >
                                                <option value="">-- Ignore --</option>
                                                {attributes.map(attr => (
                                                    <option key={attr} value={attr}>{attr}</option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
                                    <Button variant="tertiary" onClick={reset}>Cancel</Button>
                                    <Button variant="default" onClick={handleImport}>Confirm Import</Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default ImportButton;