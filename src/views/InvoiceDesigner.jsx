import Icon from '../components/Icon';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function InvoiceDesigner({ invoiceSettings, setInvoiceSettings, userProfile }) {
    // --- STATE INITIALIZATION ---
    const defaultTableStyle = { borderWidth: 1, fontSize: 'var(--text-xs)', padding: 4 };
    const initialSettings = {
        ...invoiceSettings,
        paperSize: invoiceSettings?.paperSize || '80mm',
        fontFamily: invoiceSettings?.fontFamily || 'monospace',
        fontColor: invoiceSettings?.fontColor || '#000000',
        logo: invoiceSettings?.logo || null,
        logoHeight: invoiceSettings?.logoHeight || 50,
        logoAlign: invoiceSettings?.logoAlign || 'center',
        headerMessage: invoiceSettings?.headerMessage || 'Dealer Under Composition Scheme',
        footerMessage: invoiceSettings?.footerMessage || 'Thank you for shopping!',
        columns: invoiceSettings?.columns || { sno: true, item: true, variants: true, rate: true, qty: true, amount: true },
        tableStyle: invoiceSettings?.tableStyle || defaultTableStyle,
        customFields: invoiceSettings?.customFields || []
    };

    const [settings, setSettings] = useState(initialSettings);
    const [activeTab, setActiveTab] = useState('layout'); // layout, header, table, fields, footer, templates
    
    const [templateHistory, setTemplateHistory] = useState(() => {
        const saved = localStorage.getItem('mobile1xpos_TemplateHistory');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem('mobile1xpos_TemplateHistory', JSON.stringify(templateHistory));
    }, [templateHistory]);

    // --- HANDLERS ---
    const handleSaveDefault = () => {
        setInvoiceSettings(settings);
        alert('✨ Grand Invoice format saved! This is now your default bill.');
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setSettings(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = event => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 300;
                const scaleSize = img.width > MAX_WIDTH ? (MAX_WIDTH / img.width) : 1;
                canvas.width = img.width * scaleSize;
                canvas.height = img.height * scaleSize;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                setSettings(prev => ({ ...prev, logo: canvas.toDataURL('image/png') }));
            };
        };
    };

    const handleColumnToggle = (name) => {
        setSettings(prev => ({ ...prev, columns: { ...prev.columns, [name]: !prev.columns[name] } }));
    };

    const handleStyleChange = (e) => {
        const { name, value } = e.target;
        setSettings(prev => ({ ...prev, tableStyle: { ...prev.tableStyle, [name]: Number(value) } }));
    };

    // --- CUSTOM FIELDS ---
    const addCustomField = () => {
        setSettings(prev => ({
            ...prev,
            customFields: [...prev.customFields, { id: Date.now(), label: 'New Field', value: 'Value' }]
        }));
    };

    const updateCustomField = (id, key, value) => {
        setSettings(prev => ({
            ...prev,
            customFields: prev.customFields.map(f => f.id === id ? { ...f, [key]: value } : f)
        }));
    };

    const removeCustomField = (id) => {
        setSettings(prev => ({ ...prev, customFields: prev.customFields.filter(f => f.id !== id) }));
    };

    // --- TEMPLATES ---
    const saveAsNewTemplate = () => {
        const name = prompt("Enter a memorable name for this template (e.g., 'Festive Layout', 'A4 Standard'):");
        if (!name) return;
        const newTemplate = { id: Date.now(), name, config: settings, date: new Date().toLocaleDateString() };
        setTemplateHistory(prev => [newTemplate, ...prev]);
    };

    const loadTemplate = (template) => {
        if (window.confirm(`Load template "${template.name}"? Unsaved changes will be lost.`)) {
            setSettings(template.config);
        }
    };

    const deleteTemplate = (id) => {
        if (window.confirm("Delete this saved template forever?")) {
            setTemplateHistory(prev => prev.filter(t => t.id !== id));
        }
    };

    // --- RENDER HELPERS ---
    const tabList = [
        { id: 'layout', icon: 'aspect_ratio', label: 'Layout' },
        { id: 'header', icon: 'title', label: 'Header' },
        { id: 'table', icon: 'table_chart', label: 'Table & Columns' },
        { id: 'fields', icon: 'post_add', label: 'Custom Fields' },
        { id: 'footer', icon: 'horizontal_rule', label: 'Footer' },
        { id: 'templates', icon: 'auto_awesome_mosaic', label: 'Templates' }
    ];

    const tableBorderStyle = `${settings.tableStyle.borderWidth}px solid ${settings.fontColor || '#000000'}`;
    const tablePaddingStyle = `${settings.tableStyle.padding}px 3px`;

    return (
        <div style={{ display: 'flex', height: 'calc(100vh - 140px)', gap: 'var(--spacing-24)' }}>
            
            {/* LEFT PANE: Grand Inspector Panel */}
            <div className="card" style={{ width: '400px', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', flexShrink: 0 }}>
                
                {/* Header of Inspector */}
                <div style={{ padding: 'var(--spacing-20)', borderBottom: '1px solid var(--outline-variant)', backgroundColor: 'var(--surface-container-low)' }}>
                    <h2 style={{ margin: 0, fontSize: 'var(--text-xl)', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                        <Icon name="brush" className="material-icons"/> Designer
                    </h2>
                    <p style={{ margin: 'var(--spacing-4) 0 0 0', fontSize: 'var(--text-sm)' }}>Select a category to edit properties.</p>
                </div>

                <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                    
                    {/* Vertical Category Tabs */}
                    <div style={{ width: '60px', backgroundColor: 'var(--surface-container-high)', borderRight: '1px solid var(--outline-variant)', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 'var(--spacing-12)', gap: 'var(--spacing-12)' }}>
                        {tabList.map(tab => (
                            <div 
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                title={tab.label}
                                style={{
                                    width: '40px', height: '40px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s',
                                    backgroundColor: activeTab === tab.id ? 'var(--primary)' : 'transparent',
                                    color: activeTab === tab.id ? 'white' : 'var(--on-surface-variant)'
                                }}
                            >
                                <Icon name={tab.icon} className="material-icons" style={{ fontSize: 'var(--text-xl)', margin: 0 }}/>
                            </div>
                        ))}
                    </div>

                    {/* Properties Panel (Dynamic Content) */}
                    <div style={{ flex: 1, padding: 'var(--spacing-20)', overflowY: 'auto', backgroundColor: 'var(--surface-container-lowest)' }}>
                        <AnimatePresence mode="wait">
                            <motion.div 
                                key={activeTab} 
                                initial={{ opacity: 0, x: 10 }} 
                                animate={{ opacity: 1, x: 0 }} 
                                exit={{ opacity: 0, x: -10 }} 
                                transition={{ duration: 0.15 }}
                            >
                                {/* 1. LAYOUT PROPERTIES */}
                                {activeTab === 'layout' && (
                                    <div>
                                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', display: 'inline-block' }}>Page Layout</h3>
                                        <div className="form-group" style={{ marginTop: 'var(--spacing-16)' }}>
                                            <label>Paper Size</label>
                                            <select name="paperSize" value={settings.paperSize} onChange={handleChange}>
                                                <option value="80mm">Thermal 80mm (Standard POS)</option>
                                                <option value="58mm">Thermal 58mm (Small POS)</option>
                                                <option value="100mm">Thermal 100mm (Wide POS/Labels)</option>
                                                <option value="A5">A5 Size (Medium Book Invoice)</option>
                                                <option value="A4">A4 Size (Standard Wholesale)</option>
                                                <option value="Letter">Letter Size (US Standard)</option>
                                                <option value="Legal">Legal Size (Tall Document)</option>
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label>Global Font Style</label>
                                            <select name="fontFamily" value={settings.fontFamily} onChange={handleChange}>
                                                <option value="'Courier New', Courier, monospace">Monospace (Classic Receipt)</option>
                                                <option value="Arial, sans-serif">Sans-Serif (Modern Clean)</option>
                                                <option value="'Times New Roman', serif">Serif (Traditional)</option>
                                                <option value="'Inter', sans-serif">Inter (Modern Premium UI)</option>
                                                <option value="'Manrope', sans-serif">Manrope (Clean Display)</option>
                                                <option value="'Outfit', sans-serif">Outfit (Geometric Elegance)</option>
                                                <option value="'Poppins', sans-serif">Poppins (Friendly Rounded)</option>
                                                <option value="'Montserrat', sans-serif">Montserrat (Sleek Geometric)</option>
                                                <option value="'Open Sans', sans-serif">Open Sans (Highly Legible)</option>
                                                <option value="'Roboto Mono', monospace">Roboto Mono (Modern Monospace)</option>
                                                <option value="'Playfair Display', serif">Playfair Display (Premium Editorial)</option>
                                                <option value="'Lora', serif">Lora (Classic Elegant Serif)</option>
                                                <option value="'Ubuntu', sans-serif">Ubuntu (Distinct Modern)</option>
                                                <option value="'Georgia', serif">Georgia (Editorial Serif)</option>
                                                <option value="'Trebuchet MS', sans-serif">Trebuchet MS (Geometric)</option>
                                                <option value="Verdana, sans-serif">Verdana (Wide Sans-Serif)</option>
                                                <option value="Garamond, serif">Garamond (Elegant Classical)</option>
                                            </select>
                                        </div>

                                        <div className="form-group">
                                            <label>Invoice Font Color</label>
                                            <div style={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center' }}>
                                                <input 
                                                    type="color" 
                                                    name="fontColor" 
                                                    value={settings.fontColor || '#000000'} 
                                                    onChange={handleChange} 
                                                    style={{ width: '50px', height: '40px', padding: '2px', border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }} 
                                                />
                                                <input 
                                                    type="text" 
                                                    name="fontColor" 
                                                    value={settings.fontColor || '#000000'} 
                                                    onChange={handleChange} 
                                                    placeholder="#000000" 
                                                    style={{ flex: 1, fontFamily: 'var(--font-mono)' }} 
                                                />
                                            </div>
                                            
                                            {/* Color Presets */}
                                            <div style={{ display: 'flex', gap: 'var(--spacing-8)', marginTop: 'var(--spacing-8)', flexWrap: 'wrap' }}>
                                                {[
                                                    { name: 'Classic Black', hex: '#000000' },
                                                    { name: 'Stone Grey', hex: '#27272a' },
                                                    { name: 'Slate Blue', hex: '#334155' },
                                                    { name: 'Navy Blue', hex: '#1e3a8a' },
                                                    { name: 'Deep Blue', hex: '#0f172a' },
                                                    { name: 'Teal Blue', hex: '#0369a1' },
                                                    { name: 'Dark Teal', hex: '#0f766e' },
                                                    { name: 'Burgundy Red', hex: '#5c1800' },
                                                    { name: 'Crimson Red', hex: '#991b1b' },
                                                    { name: 'Earthy Rust', hex: '#b45309' },
                                                    { name: 'Dark Purple', hex: '#581c87' },
                                                    { name: 'Forest Green', hex: '#14532d' },
                                                    { name: 'Classic Olive', hex: '#3f6212' },
                                                    { name: 'Sage Green', hex: '#15803d' }
                                                ].map(preset => (
                                                    <button
                                                        key={preset.hex}
                                                        type="button"
                                                        onClick={() => setSettings(prev => ({ ...prev, fontColor: preset.hex }))}
                                                        style={{
                                                            width: '24px', height: '24px', borderRadius: '50%', backgroundColor: preset.hex, border: settings.fontColor === preset.hex ? '2px solid var(--primary)' : '1px solid var(--outline-variant)', cursor: 'pointer', outlineOffset: '2px'
                                                        }}
                                                        title={preset.name}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* 2. HEADER PROPERTIES */}
                                {activeTab === 'header' && (
                                    <div>
                                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', display: 'inline-block' }}>Header Elements</h3>
                                        <div className="form-group" style={{ marginTop: 'var(--spacing-16)' }}>
                                            <label>Top Tagline / Subtitle</label>
                                            <input type="text" name="headerMessage" value={settings.headerMessage} onChange={handleChange} placeholder="e.g. Dealer Under Composition Scheme" />
                                        </div>

                                        <h4 style={{ marginTop: 'var(--spacing-24)', marginBottom: 'var(--spacing-12)' }}>Store Logo</h4>
                                        <div className="form-group" style={{ border: '1px dashed var(--outline-variant)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', textAlign: 'center' }}>
                                            {settings.logo ? (
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-12)' }}>
                                                    <div style={{ padding: 'var(--spacing-8)', backgroundColor: 'white', borderRadius: 'var(--radius-sm)', border: '1px solid var(--outline-variant)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                        <img src={settings.logo} alt="Store Logo Preview" style={{ height: '60px', maxWidth: '200px', objectFit: 'contain' }} />
                                                    </div>
                                                    <button type="button" className="btn-sm btn-delete" onClick={() => setSettings(prev => ({ ...prev, logo: null }))} style={{ margin: 0, padding: 'var(--spacing-8) var(--spacing-12)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                                                        <Icon name="delete" className="material-icons" style={{ fontSize: 'var(--text-base)' }}/> Remove Logo
                                                    </button>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                                                    <Icon name="image" className="material-icons" style={{ fontSize: 'var(--text-3xl)', color: 'var(--on-surface-variant)', opacity: 0.5 }}/>
                                                    <label className="btn-sm" style={{ backgroundColor: 'var(--primary)', color: 'white', cursor: 'pointer', margin: 0, padding: 'var(--spacing-8) var(--spacing-16)', display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                                                        <Icon name="cloud_upload" className="material-icons" style={{ fontSize: 'var(--text-lg)' }}/> Choose Logo...
                                                        <input 
                                                            type="file" 
                                                            accept="image/*" 
                                                            onChange={handleLogoUpload} 
                                                            style={{ display: 'none' }} 
                                                        />
                                                    </label>
                                                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)' }}>Supports PNG, JPG, WEBP, SVG</span>
                                                </div>
                                            )}
                                        </div>

                                        {settings.logo && (
                                            <>
                                                <div className="form-group" style={{ marginTop: 'var(--spacing-16)' }}>
                                                    <label style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>Logo Size (Height) <span>{settings.logoHeight || 50}px</span></label>
                                                    <input 
                                                        type="range" 
                                                        min="20" 
                                                        max="120" 
                                                        value={settings.logoHeight || 50} 
                                                        onChange={(e) => setSettings(prev => ({ ...prev, logoHeight: Number(e.target.value) }))} 
                                                        style={{ width: '100%', cursor: 'pointer' }} 
                                                    />
                                                </div>
                                                <div className="form-group">
                                                    <label style={{ fontWeight: '600' }}>Logo Alignment</label>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--spacing-8)', marginTop: 'var(--spacing-4)' }}>
                                                        {['left', 'center', 'right'].map(align => (
                                                            <button
                                                                key={align}
                                                                type="button"
                                                                onClick={() => setSettings(prev => ({ ...prev, logoAlign: align }))}
                                                                style={{
                                                                    padding: 'var(--spacing-8)',
                                                                    borderRadius: 'var(--radius-md)',
                                                                    border: '1px solid var(--outline-variant)',
                                                                    backgroundColor: (settings.logoAlign || 'center') === align ? 'var(--primary)' : 'var(--surface-container-high)',
                                                                    color: (settings.logoAlign || 'center') === align ? 'white' : 'var(--on-surface)',
                                                                    cursor: 'pointer',
                                                                    fontWeight: '500',
                                                                    textTransform: 'capitalize'
                                                                }}
                                                            >
                                                                {align}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </>
                                        )}

                                        <div style={{ padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-high)', borderRadius: 'var(--radius-md)', fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)', marginTop: 'var(--spacing-20)' }}>
                                            <Icon name="info" className="material-icons" style={{ fontSize: 'var(--text-base)', verticalAlign: 'middle', marginRight: 'var(--spacing-4)' }}/>
                                            Store Name, Address, Phone, and GSTIN are automatically pulled from your User Profile settings.
                                        </div>
                                    </div>
                                )}

                                {/* 3. TABLE PROPERTIES */}
                                {activeTab === 'table' && (
                                    <div>
                                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', display: 'inline-block' }}>Table Formatting</h3>
                                        
                                        <div className="form-group" style={{ marginTop: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', padding: 'var(--spacing-12)', borderRadius: 'var(--radius-md)' }}>
                                            <label style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>Border Thickness <span>{settings.tableStyle.borderWidth}px</span></label>
                                            <input type="range" name="borderWidth" min="0" max="4" value={settings.tableStyle.borderWidth} onChange={handleStyleChange} style={{ width: '100%', cursor: 'pointer' }} />
                                        </div>
                                        <div className="form-group" style={{ backgroundColor: 'var(--surface-container-low)', padding: 'var(--spacing-12)', borderRadius: 'var(--radius-md)' }}>
                                            <label style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>Font Size <span>{settings.tableStyle.fontSize}px</span></label>
                                            <input type="range" name="fontSize" min="8" max="18" value={settings.tableStyle.fontSize} onChange={handleStyleChange} style={{ width: '100%', cursor: 'pointer' }} />
                                        </div>
                                        <div className="form-group" style={{ backgroundColor: 'var(--surface-container-low)', padding: 'var(--spacing-12)', borderRadius: 'var(--radius-md)' }}>
                                            <label style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600' }}>Cell Padding <span>{settings.tableStyle.padding}px</span></label>
                                            <input type="range" name="padding" min="0" max="12" value={settings.tableStyle.padding} onChange={handleStyleChange} style={{ width: '100%', cursor: 'pointer' }} />
                                        </div>

                                        <h4 style={{ marginTop: 'var(--spacing-24)', marginBottom: 'var(--spacing-12)' }}>Enable/Disable Columns</h4>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
                                            {['sno', 'item', 'variants', 'qty', 'rate', 'amount'].map(col => {
                                                const labels = { sno: 'Serial Number (#)', item: 'Item Name', variants: 'Item Variants (Color/Size)', qty: 'Quantity', rate: 'Rate (Price)', amount: 'Total Amount' };
                                                const isMandatory = col === 'item' || col === 'amount';
                                                return (
                                                    <div key={col} onClick={() => !isMandatory && handleColumnToggle(col)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--spacing-12) var(--spacing-12)', backgroundColor: settings.columns[col] ? 'var(--primary-container)' : 'var(--surface-container-high)', color: settings.columns[col] ? 'var(--on-primary-container)' : 'var(--on-surface)', borderRadius: 'var(--radius-md)', cursor: isMandatory ? 'not-allowed' : 'pointer', opacity: isMandatory ? 0.7 : 1, transition: 'all 0.2s' }}>
                                                        <span style={{ fontWeight: '500', fontSize: 'var(--text-sm)' }}>{labels[col]} {isMandatory && '(Required)'}</span>
                                                        <div style={{ width: '40px', height: '20px', backgroundColor: settings.columns[col] ? 'var(--success)' : '#ccc', borderRadius: '20px', position: 'relative', transition: 'all 0.3s' }}>
                                                            <div style={{ width: '16px', height: '16px', backgroundColor: 'white', borderRadius: '50%', position: 'absolute', top: '2px', left: settings.columns[col] ? '22px' : '2px', transition: 'all 0.3s', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* 4. CUSTOM FIELDS */}
                                {activeTab === 'fields' && (
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', marginBottom: 'var(--spacing-16)' }}>
                                            <h3 style={{ margin: 0 }}>Custom Fields</h3>
                                            <button type="button" onClick={addCustomField} className="btn-sm" style={{ backgroundColor: 'var(--primary)', color: 'white', padding: 'var(--spacing-4) var(--spacing-12)', margin: 0 }}>+ Add Field</button>
                                        </div>
                                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' }}>Add dynamic rows above the table (e.g., "Payment Mode: Cash", "Salesperson: John").</p>
                                        
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                                            {settings.customFields.length === 0 && <div style={{ textAlign: 'center', padding: 'var(--spacing-20)', backgroundColor: 'var(--surface-container-high)', borderRadius: 'var(--radius-md)', color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>No custom fields added yet.</div>}
                                            {settings.customFields.map((field, idx) => (
                                                <div key={field.id} style={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center', backgroundColor: 'var(--surface-container-lowest)', padding: 'var(--spacing-12)', borderRadius: 'var(--radius-md)', border: '1px solid var(--outline-variant)', boxShadow: 'var(--shadow-sm)' }}>
                                                    <span style={{ fontWeight: 'bold', color: 'var(--outline-variant)' }}>{idx + 1}.</span>
                                                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
                                                        <input type="text" value={field.label} onChange={(e) => updateCustomField(field.id, 'label', e.target.value)} placeholder="Field Label (e.g., Paid Via)" style={{ padding: 'var(--spacing-8)', fontSize: 'var(--text-sm)' }} />
                                                        <input type="text" value={field.value} onChange={(e) => updateCustomField(field.id, 'value', e.target.value)} placeholder="Default Value (e.g., Cash)" style={{ padding: 'var(--spacing-8)', fontSize: 'var(--text-sm)' }} />
                                                    </div>
                                                    <button type="button" onClick={() => removeCustomField(field.id)} className="btn-sm btn-delete" style={{ padding: 'var(--spacing-8)', height: '100%' }}><Icon name="delete_outline" className="material-icons"/></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* 5. FOOTER */}
                                {activeTab === 'footer' && (
                                    <div>
                                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', display: 'inline-block' }}>Footer Elements</h3>
                                        <div className="form-group" style={{ marginTop: 'var(--spacing-16)' }}>
                                            <label>Bottom Message (Terms/Greetings)</label>
                                            <textarea name="footerMessage" value={settings.footerMessage} onChange={handleChange} rows="6" placeholder="Thank you for shopping! \n No Exchange, No Refund." style={{ resize: 'vertical' }}></textarea>
                                        </div>
                                    </div>
                                )}

                                {/* 6. TEMPLATES */}
                                {activeTab === 'templates' && (
                                    <div>
                                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--primary)', paddingBottom: 'var(--spacing-8)', display: 'inline-block' }}>Template Manager</h3>
                                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' }}>Save your current configuration to quickly swap between different receipt designs later.</p>
                                        
                                        <button type="button" onClick={saveAsNewTemplate} className="action-btn" style={{ backgroundColor: 'var(--primary)', color: 'white', marginTop: 'var(--spacing-12)', marginBottom: 'var(--spacing-24)' }}>
                                            <Icon name="save" className="material-icons"/> Save Current as Template
                                        </button>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                                            {templateHistory.map(template => (
                                                <div key={template.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--surface-container-highest)', padding: 'var(--spacing-16)', borderRadius: 'var(--radius-md)', border: '1px solid var(--outline-variant)' }}>
                                                    <div>
                                                        <div style={{ fontWeight: '600', fontSize: 'var(--text-base)', color: 'var(--primary)' }}>{template.name}</div>
                                                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--on-surface-variant)', marginTop: 'var(--spacing-4)' }}>Saved: {template.date} | Size: {template.config.paperSize}</div>
                                                    </div>
                                                    <div style={{ display: 'flex', gap: 'var(--spacing-8)' }}>
                                                        <button type="button" onClick={() => loadTemplate(template)} className="btn-sm btn-edit" title="Load Layout" style={{ padding: 'var(--spacing-8)' }}><Icon name="file_upload" className="material-icons"/></button>
                                                        <button type="button" onClick={() => deleteTemplate(template.id)} className="btn-sm btn-delete" title="Delete" style={{ padding: 'var(--spacing-8)' }}><Icon name="delete" className="material-icons"/></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>

                {/* Bottom Action Bar */}
                <div style={{ padding: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', borderTop: '1px solid var(--outline-variant)' }}>
                    <button type="button" onClick={handleSaveDefault} className="action-btn" style={{ backgroundColor: 'var(--success)', color: 'white', margin: 0, padding: 'var(--spacing-12)', fontSize: 'var(--text-lg)' }}>
                        <Icon name="check_circle" className="material-icons" style={{ marginRight: 'var(--spacing-8)' }}/> Apply as Default Bill
                    </button>
                </div>
            </div>

            {/* RIGHT PANE: Grand Live Canvas Preview */}
            <div className="card" style={{ flex: 1, backgroundColor: '#cbd5e1', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ backgroundColor: '#94a3b8', padding: 'var(--spacing-12) var(--spacing-20)', color: 'white', fontWeight: '600', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Live Print Preview</span>
                    <span style={{ fontSize: 'var(--text-sm)', backgroundColor: 'rgba(0,0,0,0.2)', padding: 'var(--spacing-4) var(--spacing-8)', borderRadius: '4px' }}>{settings.paperSize} Format</span>
                </div>
                
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: 'var(--spacing-40) var(--spacing-20)' }}>
                    
                    {/* The "Paper" */}
                    <motion.div 
                        layout
                        style={{ 
                            backgroundColor: '#fff', 
                            width: 
                                ['A4', 'A5', 'Letter', 'Legal'].includes(settings.paperSize) ? '100%' : 
                                settings.paperSize === '58mm' ? '220px' : 
                                settings.paperSize === '100mm' ? '400px' : '320px',
                            maxWidth: 
                                settings.paperSize === 'A4' ? '700px' : 
                                settings.paperSize === 'A5' ? '480px' : 
                                ['Letter', 'Legal'].includes(settings.paperSize) ? '720px' : 'none',
                            padding: ['A4', 'A5', 'Letter', 'Legal'].includes(settings.paperSize) ? '40px' : '20px', 
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2), 0 5px 10px rgba(0,0,0,0.1)',
                            fontFamily: settings.fontFamily,
                            color: settings.fontColor || '#000000',
                            height: 'fit-content',
                            transition: 'width 0.4s cubic-bezier(0.25, 1, 0.5, 1)',
                            borderRadius: '2px'
                        }}
                    >
                        <div style={{ textAlign: 'center', borderBottom: `1px dashed ${settings.fontColor || '#000000'}`, paddingBottom: 'var(--spacing-12)', marginBottom: 'var(--spacing-16)' }}>
                            {settings.logo && (
                                <div style={{ textAlign: settings.logoAlign || 'center', marginBottom: 'var(--spacing-12)' }}>
                                    <img src={settings.logo} alt="Store Logo" style={{ height: `${settings.logoHeight || 50}px`, objectFit: 'contain' }} />
                                </div>
                            )}
                            {userProfile.gstNumber && <div style={{ fontSize: 'var(--text-xs)', textAlign: 'left' }}>GSTIN: {userProfile.gstNumber}</div>}
                            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'bold' }}>{settings.headerMessage || ' '}</div>
                            <h2 style={{ margin: 'var(--spacing-8) 0', fontSize: 'var(--text-2xl)' }}>{userProfile.name || 'STORE NAME'}</h2>
                            <div style={{ fontSize: 'var(--text-xs)' }}>{userProfile.address || 'Store Address line 1, City'}</div>
                            <div style={{ fontSize: 'var(--text-xs)' }}>Ph: {userProfile.phone || '9999999999'}</div>
                        </div>

                        {/* Render Custom Fields */}
                        {settings.customFields.length > 0 && (
                            <div style={{ marginBottom: 'var(--spacing-16)', borderBottom: `1px dashed ${settings.fontColor || '#000000'}`, paddingBottom: 'var(--spacing-12)' }}>
                                {settings.customFields.map(field => (
                                    <div key={field.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: `${settings.tableStyle.fontSize}px`, margin: 'var(--spacing-4) 0' }}>
                                        <span>{field.label || 'Label'}:</span>
                                        <span style={{ fontWeight: 'bold' }}>{field.value || 'Value'}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <table style={{ width: '100%', fontSize: `${settings.tableStyle.fontSize}px`, borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr>
                                    {settings.columns.sno && <th style={{ borderTop: tableBorderStyle, borderBottom: tableBorderStyle, padding: tablePaddingStyle, textAlign: 'center', width: '20px' }}>#</th>}
                                    <th style={{ borderTop: tableBorderStyle, borderBottom: tableBorderStyle, padding: tablePaddingStyle }}>Item</th>
                                    {settings.columns.qty && <th style={{ borderTop: tableBorderStyle, borderBottom: tableBorderStyle, padding: tablePaddingStyle, textAlign: 'center' }}>Qty</th>}
                                    {settings.columns.rate && <th style={{ borderTop: tableBorderStyle, borderBottom: tableBorderStyle, padding: tablePaddingStyle, textAlign: 'right' }}>Rate</th>}
                                    {settings.columns.amount && <th style={{ borderTop: tableBorderStyle, borderBottom: tableBorderStyle, padding: tablePaddingStyle, textAlign: 'right' }}>Amount</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {/* Mock Data Rows */}
                                <tr>
                                    {settings.columns.sno && <td style={{ padding: tablePaddingStyle, textAlign: 'center', borderBottom: tableBorderStyle }}>1</td>}
                                    <td style={{ padding: tablePaddingStyle, borderBottom: tableBorderStyle }}>
                                        [GizmoPro] Premium Shirt <span style={{ fontSize: 'var(--text-sm)', opacity: 0.8 }}>[HSN: 6205]</span>
                                        {settings.columns.variants && <><br/><span style={{ fontSize: 'var(--text-sm)', opacity: 0.7 }}>Navy Blue / XL</span></>}
                                    </td>
                                    {settings.columns.qty && <td style={{ padding: tablePaddingStyle, textAlign: 'center', borderBottom: tableBorderStyle }}>2</td>}
                                    {settings.columns.rate && <td style={{ padding: tablePaddingStyle, textAlign: 'right', borderBottom: tableBorderStyle }}>₹800</td>}
                                    {settings.columns.amount && <td style={{ padding: tablePaddingStyle, textAlign: 'right', fontWeight: 'bold', borderBottom: tableBorderStyle }}>₹1600</td>}
                                </tr>
                                <tr>
                                    {settings.columns.sno && <td style={{ padding: tablePaddingStyle, textAlign: 'center', borderBottom: tableBorderStyle }}>2</td>}
                                    <td style={{ padding: tablePaddingStyle, borderBottom: tableBorderStyle }}>
                                        [Mobile1x Apparel] Denim Jeans <span style={{ fontSize: 'var(--text-sm)', opacity: 0.8 }}>[HSN: 6203]</span>
                                        {settings.columns.variants && <><br/><span style={{ fontSize: 'var(--text-sm)', opacity: 0.7 }}>Black / 32</span></>}
                                    </td>
                                    {settings.columns.qty && <td style={{ padding: tablePaddingStyle, textAlign: 'center', borderBottom: tableBorderStyle }}>1</td>}
                                    {settings.columns.rate && <td style={{ padding: tablePaddingStyle, textAlign: 'right', borderBottom: tableBorderStyle }}>₹1200</td>}
                                    {settings.columns.amount && <td style={{ padding: tablePaddingStyle, textAlign: 'right', fontWeight: 'bold', borderBottom: tableBorderStyle }}>₹1200</td>}
                                </tr>
                            </tbody>
                        </table>

                        <div style={{ marginTop: 'var(--spacing-12)', paddingTop: 'var(--spacing-12)', textAlign: 'right', fontSize: 'var(--text-sm)', fontWeight: 'bold' }}>
                            GRAND TOTAL: ₹2800.00
                        </div>

                        <div style={{ textAlign: 'center', fontSize: 'var(--text-xs)', marginTop: 'var(--spacing-32)', whiteSpace: 'pre-line' }}>
                            {settings.footerMessage}
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}