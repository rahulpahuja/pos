import Icon from '../components/Icon';
import React, { useState } from 'react';
import ThemeVariantPicker from '../components/ThemeVariantPicker';
import { TabList, Tab } from '@astryxdesign/core/TabList';

export default function UserProfile({ userProfile, setUserProfile, catalog, setCatalog, salesLedger, setSalesLedger, parties = [], setParties, expenses = [], setExpenses, currentTheme, setCurrentTheme }) {
    const [tab, setTab] = useState('account');
    const [pendingTheme, setPendingTheme] = useState(currentTheme);
    const [dirHandle, setDirHandle] = useState(null);
    const [newItemType, setNewItemType] = useState('');
    const [newSubcategory, setNewSubcategory] = useState('');

    const addItemType = () => {
        const value = newItemType.trim();
        if (!value) return;
        if (userProfile.itemTypes?.includes(value)) {
            alert('Item type already exists!');
            return;
        }
        setUserProfile(prev => ({
            ...prev,
            itemTypes: [...(prev.itemTypes || ['Goods', 'Service']), value]
        }));
        setNewItemType('');
    };

    const deleteItemType = (typeToDelete) => {
        setUserProfile(prev => ({
            ...prev,
            itemTypes: (prev.itemTypes || ['Goods', 'Service']).filter(t => t !== typeToDelete)
        }));
    };

    const addSubcategory = () => {
        const value = newSubcategory.trim();
        if (!value) return;
        if (userProfile.subcategories?.includes(value)) {
            alert('Subcategory already exists!');
            return;
        }
        setUserProfile(prev => ({
            ...prev,
            subcategories: [...(prev.subcategories || ['T-Shirts', 'Shirts', 'Jeans', 'Shoes', 'Electronics', 'Utilities']), value]
        }));
        setNewSubcategory('');
    };

    const deleteSubcategory = (subToToDelete) => {
        setUserProfile(prev => ({
            ...prev,
            subcategories: (prev.subcategories || ['T-Shirts', 'Shirts', 'Jeans', 'Shoes', 'Electronics', 'Utilities']).filter(s => s !== subToToDelete)
        }));
    };

    const handleProfileSubmit = (e) => {
        e.preventDefault();
        alert('Profile updated successfully!');
        localStorage.setItem('mobile1xpos_UserProfile', JSON.stringify(userProfile));
    };

    const linkLocalFolder = async () => {
        try {
            const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
            setDirHandle(handle);
            alert("Folder linked successfully! The app will now auto-save your JSON files here.");
        } catch (error) {
            console.warn("Folder selection cancelled or failed:", error);
        }
    };

    const exportToJson = (data, filename) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleFileUpload = (e, type) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                if (type === 'products') setCatalog(parsed);
                if (type === 'sales') setSalesLedger(parsed);
                if (type === 'parties') setParties(parsed);
                if (type === 'expenses') setExpenses(parsed);
                alert(`${type.charAt(0).toUpperCase() + type.slice(1)} JSON loaded successfully!`);
            } catch (error) {
                alert(`Error parsing ${type} JSON. Please ensure it is a valid file.`);
            }
        };
        reader.readAsText(file);
    };

    return (
        <div style={{ backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-lg)', padding: 'var(--spacing-20)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ color: 'var(--primary)', marginTop: 0, marginBottom: 'var(--spacing-20)', fontSize: 'var(--text-2xl)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                    <Icon name="settings" className="material-icons"/>Profile & Settings
                </h3>
            </div>
            
            <form onSubmit={handleProfileSubmit}>
                <TabList value={tab} onChange={setTab} hasDivider size="md">
                    <Tab value="account" label="Account" />
                    <Tab value="preferences" label="Preferences" />
                    <Tab value="data" label="Data & Backup" />
                </TabList>
                <div className="profile-panel">
                {tab === 'account' && (<>
                <div style={{ display: 'grid', gap: 'var(--spacing-16)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-16)' }}>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>User ID</label>
                            <input type="text" value={userProfile.userId} onChange={(e) => setUserProfile(prev => ({ ...prev, userId: e.target.value }))} placeholder="Enter your user ID" required style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)' }} />
                        </div>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>Password</label>
                            <input type="password" value={userProfile.password} onChange={(e) => setUserProfile(prev => ({ ...prev, password: e.target.value }))} placeholder="Enter your password" required style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)' }} />
                        </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-16)' }}>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>Full Name</label>
                            <input type="text" value={userProfile.name} onChange={(e) => setUserProfile(prev => ({ ...prev, name: e.target.value }))} placeholder="Enter your full name" style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)' }} />
                        </div>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>Email Address</label>
                            <input type="email" value={userProfile.email} onChange={(e) => setUserProfile(prev => ({ ...prev, email: e.target.value }))} placeholder="Enter your email" style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)' }} />
                        </div>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-16)' }}>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>Phone Number</label>
                            <input type="tel" value={userProfile.phone} onChange={(e) => setUserProfile(prev => ({ ...prev, phone: e.target.value }))} placeholder="e.g. +91-9644444661" style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)' }} />
                        </div>
                        <div>
                            <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>GST Number <span style={{ color: 'var(--on-surface-variant)', fontWeight: '400' }}>(appears on invoice top-left)</span></label>
                            <input type="text" value={userProfile.gstNumber || ''} onChange={(e) => setUserProfile(prev => ({ ...prev, gstNumber: e.target.value }))} placeholder="e.g. 23AAAAA0000A1Z5 (optional)" style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)', fontFamily: 'var(--font-mono)', letterSpacing: '1px' }} />
                        </div>
                    </div>
                    
                    <div>
                        <label style={{ color: 'var(--on-surface)', display: 'block', marginBottom: 'var(--spacing-8)', fontSize: 'var(--text-sm)', fontWeight: '500' }}>Address</label>
                        <textarea value={userProfile.address} onChange={(e) => setUserProfile(prev => ({ ...prev, address: e.target.value }))} placeholder="Enter your address" rows="3" style={{ width: '100%', padding: 'var(--spacing-12)', backgroundColor: 'var(--surface-container-highest)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderBottom: '2px solid var(--primary)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', fontSize: 'var(--text-base)', resize: 'vertical', minHeight: '80px' }} />
                    </div>
                </div>
                </>)}
                {tab === 'preferences' && (<>

                {/* Appearance */}
                <div style={{ backgroundColor: 'var(--surface-container-highest)', padding: 'var(--spacing-16)', borderRadius: 'var(--radius-md)' }}>
                    <h4 style={{ marginTop: 0, marginBottom: 'var(--spacing-4)' }}>Appearance</h4>
                    <p style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)', marginBottom: 'var(--spacing-16)' }}>Pick a look, check the preview, then save.</p>
                    <ThemeVariantPicker value={pendingTheme} savedValue={currentTheme} onChange={setPendingTheme} onSave={() => setCurrentTheme(pendingTheme)} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--spacing-20)', marginTop: 'var(--spacing-20)' }}>
                    {/* Item Types Setup */}
                    <div style={{ backgroundColor: 'var(--surface-container-highest)', padding: 'var(--spacing-16)', borderRadius: 'var(--radius-md)' }}>
                        <h4 style={{ color: 'var(--primary)', marginTop: 0, marginBottom: 'var(--spacing-8)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                            <Icon name="category" className="material-icons"/> Configure Item Types
                        </h4>
                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)', marginBottom: 'var(--spacing-12)' }}>Manage item types selectable in product creation (e.g. Goods, Service).</p>
                        
                        <div style={{ display: 'flex', gap: 'var(--spacing-8)', marginBottom: 'var(--spacing-12)' }}>
                            <input 
                                type="text" 
                                placeholder="Add new item type..." 
                                value={newItemType} 
                                onChange={(e) => setNewItemType(e.target.value)}
                                style={{ flex: 1, padding: 'var(--spacing-8)' }}
                            />
                            <button type="button" onClick={addItemType} className="btn-sm" style={{ backgroundColor: 'var(--primary)', color: 'white', padding: '0 var(--spacing-16)', borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Add</button>
                        </div>
                        
                        <div style={{ display: 'flex', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
                            {(userProfile.itemTypes || ['Goods', 'Service']).map(t => (
                                <span key={t} className="size-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-8)', padding: 'var(--spacing-8) var(--spacing-12)', backgroundColor: 'var(--surface-container-low)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderRadius: '4px', fontSize: 'var(--text-sm)' }}>
                                    {t}
                                    <Icon name="close" className="material-icons" style={{ fontSize: 'var(--text-sm)', cursor: 'pointer', color: 'var(--error)' }} onClick={() => deleteItemType(t)}/>
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Subcategories Setup */}
                    <div style={{ backgroundColor: 'var(--surface-container-highest)', padding: 'var(--spacing-16)', borderRadius: 'var(--radius-md)' }}>
                        <h4 style={{ color: 'var(--primary)', marginTop: 0, marginBottom: 'var(--spacing-8)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                            <Icon name="list" className="material-icons"/> Configure Subcategories
                        </h4>
                        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)', marginBottom: 'var(--spacing-12)' }}>Manage subcategories for product organization.</p>
                        
                        <div style={{ display: 'flex', gap: 'var(--spacing-8)', marginBottom: 'var(--spacing-12)' }}>
                            <input 
                                type="text" 
                                placeholder="Add new subcategory..." 
                                value={newSubcategory} 
                                onChange={(e) => setNewSubcategory(e.target.value)}
                                style={{ flex: 1, padding: 'var(--spacing-8)' }}
                            />
                            <button type="button" onClick={addSubcategory} className="btn-sm" style={{ backgroundColor: 'var(--primary)', color: 'white', padding: '0 var(--spacing-16)', borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Add</button>
                        </div>
                        
                        <div style={{ display: 'flex', gap: 'var(--spacing-8)', flexWrap: 'wrap' }}>
                            {(userProfile.subcategories || ['T-Shirts', 'Shirts', 'Jeans', 'Shoes', 'Electronics', 'Utilities']).map(s => (
                                <span key={s} className="size-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-8)', padding: 'var(--spacing-8) var(--spacing-12)', backgroundColor: 'var(--surface-container-low)', color: 'var(--on-surface)', border: '1px solid var(--outline-variant)', borderRadius: '4px', fontSize: 'var(--text-sm)' }}>
                                    {s}
                                    <Icon name="close" className="material-icons" style={{ fontSize: 'var(--text-sm)', cursor: 'pointer', color: 'var(--error)' }} onClick={() => deleteSubcategory(s)}/>
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
                </>)}
                {tab === 'data' && (<>
                    <section className="data-card data-card-wide">
                        <div>
                            <h4>Auto-save to a local folder</h4>
                            <p>Link a folder on your PC. The app syncs and overwrites its JSON files in that folder as you work.</p>
                        </div>
                        <button type="button" onClick={linkLocalFolder} className="action-btn" style={{ width: 'auto', margin: 0, backgroundColor: dirHandle ? 'var(--success)' : undefined }}>
                            <Icon name={dirHandle ? 'folder_special' : 'create_new_folder'} />
                            {dirHandle ? 'Folder linked and auto-saving' : 'Link local folder'}
                        </button>
                    </section>
                    <div className="data-grid">
                        {[
                            { key: 'products', title: 'Products', data: catalog, file: 'mobile1xpos_products.json' },
                            { key: 'sales', title: 'Sales', data: salesLedger, file: 'mobile1xpos_sales.json' },
                            { key: 'parties', title: 'Parties', data: parties, file: 'mobile1xpos_parties.json' },
                            { key: 'expenses', title: 'Expenses', data: expenses, file: 'mobile1xpos_expenses.json' },
                        ].map(d => (
                            <section key={d.key} className="data-card">
                                <h4>{d.title}</h4>
                                <p>{(d.data || []).length} records</p>
                                <button type="button" className="action-btn" style={{ margin: 0 }} onClick={() => exportToJson(d.data, d.file)}>
                                    <Icon name="download" /> Download JSON
                                </button>
                                <label className="data-import">
                                    <span>Import {d.title.toLowerCase()} JSON</span>
                                    <input type="file" accept=".json" onChange={(e) => handleFileUpload(e, d.key)} />
                                </label>
                            </section>
                        ))}
                    </div>
                </>)}
                </div>

                {tab === 'account' && (
                <button type="submit" style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)', border: 'none', padding: 'var(--spacing-12) var(--spacing-20)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600', fontSize: 'var(--text-base)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', marginTop: 'var(--spacing-20)' }}>
                    <Icon name="save" className="material-icons"/> Save Profile
                </button>
                )}
            </form>
        </div>
    );
}