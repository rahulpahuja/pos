import Icon from '../components/Icon';
import React, { useState, useEffect, useMemo } from 'react';
import JsBarcode from 'jsbarcode';
// Notice: ColorThief import is completely removed from here!

const generateNewId = () => `M1X-${Date.now().toString().slice(-6)}`;
const sizeOptions = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL', 'XXXXXL', 'XXXXXXL', 'XXXXXXXL'];

export default function InventoryManager({ catalog, setCatalog, userProfile, parties }) {
    const [isEditing, setIsEditing] = useState(false);
    const emptyProduct = { id: generateNewId(), name: '', category: '', gender: 'Unisex', costPrice: '', sellPrice: '', images: [], entryDate: '', variants: [], hsnCode: '', profitMargin: '', itemType: 'Goods', subCategory: '', brand: '', subCategoryPattern: 'default', supplierName: 'Generic', gstType: 'Non-GST', gstRate: '0', cgstRate: '0', sgstRate: '0' };
    const [product, setProduct] = useState(emptyProduct);
    const [query, setQuery] = useState('');
    const [variantInput, setVariantInput] = useState({ colorName: '', colorCode: '', size: 'M', stockQty: '', barcode: '' });
    const [colorNamesList, setColorNamesList] = useState([]);

    const uniqueCategories = useMemo(() => Array.from(new Set(catalog.map(item => item.category).filter(Boolean))).sort(), [catalog]);

    useEffect(() => {
        fetch('https://cdn.jsdelivr.net/gh/meodai/color-names/dist/colornames.json')
            .then(res => res.json())
            .then(data => setColorNamesList(Object.keys(data).map(hex => {
                const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
                return { hex: hex, name: data[hex], rgb: result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [0, 0, 0] };
            })))
            .catch(err => console.warn('Color names not loaded:', err));
    }, []);

    useEffect(() => {
        if (product.variants) {
            product.variants.forEach((v, i) => {
                const svg = document.getElementById(`barcode-variant-${i}`);
                if (svg) JsBarcode(svg, v.barcode, { width: 1.5, height: 40, displayValue: true });
            });
        }
    }, [product.variants]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setProduct(prev => {
            const updated = { ...prev, [name]: value };
            
            // Sync calculations
            if (name === 'costPrice') {
                const cost = Number(value) || 0;
                const margin = Number(prev.profitMargin) || 0;
                if (cost > 0 && prev.profitMargin !== '') {
                    updated.sellPrice = String(Math.round(cost * (1 + margin / 100)));
                } else if (cost > 0 && prev.sellPrice) {
                    const sell = Number(prev.sellPrice) || 0;
                    updated.profitMargin = String(Math.round(((sell - cost) / cost) * 10000) / 100);
                }
            } else if (name === 'profitMargin') {
                const margin = Number(value) || 0;
                const cost = Number(prev.costPrice) || 0;
                if (cost > 0) {
                    updated.sellPrice = String(Math.round(cost * (1 + margin / 100)));
                }
            } else if (name === 'sellPrice') {
                const sell = Number(value) || 0;
                const cost = Number(prev.costPrice) || 0;
                if (cost > 0) {
                    updated.profitMargin = String(Math.round(((sell - cost) / cost) * 10000) / 100);
                }
            } else if (name === 'gstType') {
                if (value === 'Non-GST') {
                    updated.gstRate = '0';
                    updated.cgstRate = '0';
                    updated.sgstRate = '0';
                } else {
                    if (!Number(prev.gstRate)) {
                        updated.gstRate = '18';
                        updated.cgstRate = '9';
                        updated.sgstRate = '9';
                    }
                }
            } else if (name === 'gstRate') {
                const totalGst = Number(value) || 0;
                updated.cgstRate = String(totalGst / 2);
                updated.sgstRate = String(totalGst / 2);
            }
            return updated;
        });
    };
    const handleVariantInputChange = (e) => setVariantInput(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const compressImage = (file) => {
        return new Promise((resolve) => {
            const reader = new FileReader(); reader.readAsDataURL(file);
            reader.onload = event => {
                const img = new Image(); img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas'); const MAX_WIDTH = 400; const scaleSize = MAX_WIDTH / img.width;
                    canvas.width = MAX_WIDTH; canvas.height = img.height * scaleSize;
                    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.6));
                };
            };
        });
    };

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 5) { alert("Max 5 images."); e.target.value = ""; return; }
        Promise.all(files.map(compressImage)).then(compressed => {
            setProduct(prev => ({ ...prev, images: compressed }));
            if (compressed.length > 0 && colorNamesList.length > 0) {
                const imgElement = new Image(); imgElement.src = compressed[0];
                imgElement.onload = () => {
                    // Call it from the global window object
                    const colorThief = new window.ColorThief(); 
                    const colorArr = colorThief.getColor(imgElement);
                    let minDistance = Infinity; let closestName = "Unknown";
                    for (let c of colorNamesList) {
                        const dist = Math.sqrt(Math.pow(colorArr[0] - c.rgb[0], 2) + Math.pow(colorArr[1] - c.rgb[1], 2) + Math.pow(colorArr[2] - c.rgb[2], 2));
                        if (dist < minDistance) { minDistance = dist; closestName = c.name; }
                    }
                    setVariantInput(prev => ({ ...prev, colorName: closestName }));
                };
            }
        });
    };

    const addVariant = () => {
        if (!variantInput.colorName || !variantInput.size || !variantInput.stockQty) { alert('Please fill color, size, and stock.'); return; }
        const colorCode = (variantInput.colorCode || variantInput.colorName).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
        const barcode = `${product.id}-${colorCode}-${variantInput.size}`;
        const existingVariantIndex = product.variants.findIndex(v => v.barcode === barcode);

        setProduct(prev => {
            const newVariants = [...(prev.variants || [])];
            if (existingVariantIndex !== -1) newVariants[existingVariantIndex] = { ...variantInput, colorCode, barcode, stockQty: Number(variantInput.stockQty) };
            else newVariants.push({ ...variantInput, colorCode, barcode, stockQty: Number(variantInput.stockQty) });
            return { ...prev, variants: newVariants };
        });
        setVariantInput({ colorName: '', colorCode: '', size: 'M', stockQty: '', barcode: '' });
    };

    const removeVariant = (barcode) => setProduct(prev => ({ ...prev, variants: prev.variants.filter(v => v.barcode !== barcode) }));

    const duplicateVariant = (v) => {
        setVariantInput({
            colorName: v.colorName || '',
            colorCode: v.colorCode || '',
            size: v.size,
            stockQty: v.stockQty !== undefined ? String(v.stockQty) : '',
            barcode: ''
        });
        const variantSection = document.getElementById('variant-input-section');
        if (variantSection) {
            variantSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const finalSupplierName = (product.supplierName || '').trim() || 'Generic';
        const productToSave = { 
            ...product, 
            costPrice: Number(product.costPrice) || 0, 
            sellPrice: Number(product.sellPrice) || 0,
            gstRate: Number(product.gstRate) || 0,
            cgstRate: Number(product.cgstRate) || 0,
            sgstRate: Number(product.sgstRate) || 0,
            supplierName: finalSupplierName
        };
        if (!productToSave.variants || productToSave.variants.length === 0) { alert('Add at least one color/size variant.'); return; }
        
        if (isEditing) { setCatalog(catalog.map(item => item.id === product.id ? productToSave : item)); setIsEditing(false); }
        else { setCatalog([...catalog, { ...productToSave, entryDate: new Date().toLocaleString() }]); }
        
        setProduct({ ...emptyProduct, id: generateNewId() });
        setVariantInput({ colorName: '', colorCode: '', size: 'M', stockQty: '', barcode: '' });
        document.getElementById("imageInput").value = "";
    };

    return (
        <>
        <div className="page-header">
            <div>
                <h2>Manage Inventory</h2>
                <p>{catalog.length} products &middot; {catalog.reduce((t, i) => t + (i.variants || []).reduce((a, v) => a + (Number(v.stockQty) || 0), 0), 0)} units in stock</p>
            </div>
        </div>
        <div className="card">
            <h3>{isEditing ? `Edit product: ${product.id}` : 'Add new product'}</h3>
            <form onSubmit={handleSubmit} className="inv-form">
                <section className="inv-section"><h4 className="inv-section-title">Basic information</h4>
                <div className="form-group"><label>Product ID</label><input type="text" value={product.id} readOnly style={{ color: '#aaa' }} /></div>
                <div className="form-group"><label>Product Name</label><input type="text" name="name" value={product.name} onChange={handleInputChange} required /></div>
                <div className="inv-grid">
                    <div><label>Category</label><input type="text" name="category" list="categoryOptions" value={product.category} onChange={handleInputChange} placeholder="Select or type..." required /><datalist id="categoryOptions">{uniqueCategories.map((cat, i) => <option key={i} value={cat} />)}</datalist></div>
                    <div><label>Gender</label><select name="gender" value={product.gender} onChange={handleInputChange}><option value="Male">Male</option><option value="Female">Female</option><option value="Unisex">Unisex</option></select></div>
                    <div><label>HSN Code</label><input type="text" name="hsnCode" value={product.hsnCode || ''} onChange={handleInputChange} placeholder="e.g. 6109" /></div>
                </div>
                <div className="inv-grid">
                    <div>
                        <label>Item Type</label>
                        <select name="itemType" value={product.itemType || 'Goods'} onChange={handleInputChange}>
                            {(userProfile?.itemTypes || ['Goods', 'Service']).map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <div>
                        <label>Subcategory</label>
                        <select name="subCategory" value={product.subCategory || ''} onChange={handleInputChange} required>
                            <option value="">Select Subcategory...</option>
                            {(userProfile?.subcategories || ['T-Shirts', 'Shirts', 'Jeans', 'Shoes', 'Electronics', 'Utilities']).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div>
                        <label>Brand</label>
                        <input type="text" name="brand" value={product.brand || ''} onChange={handleInputChange} placeholder="e.g. AeroWalk" />
                    </div>
                </div>
                </section>
                <section className="inv-section"><h4 className="inv-section-title">Pricing</h4>
                <div className="inv-grid">
                    <div><label>Cost Price</label><div className="input-wrapper"><span className="currency-symbol">₹</span><input type="number" name="costPrice" value={product.costPrice} onChange={handleInputChange} min="0" required /></div></div>
                    <div><label>Profit Margin (%)</label><input type="number" name="profitMargin" value={product.profitMargin || ''} onChange={handleInputChange} placeholder="e.g. 20" step="0.01" /></div>
                    <div><label>Sell Price (MRP)</label><div className="input-wrapper"><span className="currency-symbol">₹</span><input type="number" name="sellPrice" value={product.sellPrice} onChange={handleInputChange} min="0" required /></div></div>
                </div>
                </section>
                <section className="inv-section"><h4 className="inv-section-title">Supplier &amp; tax</h4>
                <div className="inv-grid">
                    <div>
                        <label>Subcategory Pattern (Optional)</label>
                        <input 
                            type="text" 
                            name="subCategoryPattern" 
                            value={product.subCategoryPattern} 
                            onChange={handleInputChange} 
                            placeholder="e.g. Solid, Checked, Stripes (default: 'default')" 
                        />
                    </div>
                    <div>
                        <label>Supplier / Party Name</label>
                        <input 
                            type="text" 
                            name="supplierName" 
                            list="partyOptions"
                            value={product.supplierName || ''} 
                            onChange={handleInputChange} 
                            placeholder="e.g. Acme Corp (default: 'Generic')" 
                        />
                        <datalist id="partyOptions">
                            {(parties || []).map((p, idx) => (
                                <option key={idx} value={p.name} />
                            ))}
                        </datalist>
                    </div>
                </div>
                <div className="inv-grid">
                    <div>
                        <label>Tax Type</label>
                        <select name="gstType" value={product.gstType || 'Non-GST'} onChange={handleInputChange}>
                            <option value="Non-GST">Non-GST</option>
                            <option value="GST">GST</option>
                        </select>
                    </div>
                    {product.gstType === 'GST' && (
                        <>
                            <div>
                                <label>GST Total Rate (%)</label>
                                <input 
                                    type="number" 
                                    name="gstRate" 
                                    min="0" 
                                    max="100" 
                                    step="0.01" 
                                    value={product.gstRate} 
                                    onChange={handleInputChange} 
                                    placeholder="e.g. 18" 
                                    required 
                                />
                            </div>
                            <div>
                                <label>Split Rates (Auto-calculated)</label>
                                <div style={{ display: 'flex', gap: 'var(--spacing-12)', height: '100%', alignItems: 'center', fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)', fontWeight: '500', paddingLeft: '5px' }}>
                                    <span>CGST: {product.cgstRate || 0}%</span>
                                    <span>|</span>
                                    <span>SGST: {product.sgstRate || 0}%</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>
                </section>
                <section className="inv-section"><h4 className="inv-section-title">Images</h4>
                <div className="form-group" style={{ marginTop: 'var(--spacing-16)' }}>
                    <label>Images (Max 5)</label><input id="imageInput" type="file" multiple accept="image/*" onChange={handleImageUpload} />
                    {product.images.length > 0 && (<div style={{ marginTop: 'var(--spacing-16)', display: 'flex', gap: 'var(--spacing-12)', flexWrap: 'wrap' }}>{product.images.map((imgSrc, index) => (<img key={index} src={imgSrc} alt="Preview" className="img-preview" />))}</div>)}
                </div>
                
                </section>
                <section className="inv-section"><h4 className="inv-section-title">Variants &amp; stock</h4>
                <div id="variant-input-section" className="form-group" style={{ marginTop: 'var(--spacing-16)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)' }}>
                    <label style={{ fontWeight: '700', display: 'block', marginBottom: 'var(--spacing-12)' }}>{variantInput.colorName ? 'Modify Variant' : 'Add Color/Size/Stock Variant'}</label>
                    <div className="inv-grid inv-grid-variant">
                        <div><label>Color Name</label><input type="text" name="colorName" value={variantInput.colorName} onChange={handleVariantInputChange} /></div>
                        <div><label>Color Code</label><input type="text" name="colorCode" value={variantInput.colorCode} onChange={handleVariantInputChange} /></div>
                        <div><label>Size</label><select name="size" value={variantInput.size} onChange={handleVariantInputChange}>{sizeOptions.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                        <div><label>Stock Qty</label><input type="number" name="stockQty" value={variantInput.stockQty} onChange={handleVariantInputChange} min="0" /></div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', gap: 'var(--spacing-8)' }}>
                            <button type="button" className="btn-sm btn-edit" onClick={addVariant} style={{ height: '36px' }}>Add/Update</button>
                        </div>
                    </div>
                    {product.variants && product.variants.length > 0 && (
                        <div style={{ marginTop: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', padding: 'var(--spacing-12)', borderRadius: 'var(--radius-md)' }}>
                            <strong>Variants:</strong>
                            {product.variants.map((v, i) => (
                                <div key={v.barcode} style={{ backgroundColor: 'var(--surface-container-highest)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-12)', marginBottom: 'var(--spacing-12)', display: 'flex', justifyContent: 'space-between' }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)' }}>
                                            <span style={{ fontWeight: '700' }}>{v.colorName}</span><span className="size-badge">{v.size}</span><span>Stock: {v.stockQty}</span>
                                        </div>
                                        <div style={{ marginTop: 'var(--spacing-8)' }}>
                                            <div style={{ fontSize: 'var(--text-sm)' }}>Barcode: <span style={{ fontFamily: 'var(--font-mono)' }}>{v.barcode}</span></div>
                                            <div className="barcode-container"><svg id={`barcode-variant-${i}`}></svg></div>
                                        </div>
                                    </div>
                                     <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)', justifyContent: 'center' }}>
                                         <button type="button" className="btn-sm btn-edit" title="Duplicate Size" onClick={() => duplicateVariant(v)} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', padding: 'var(--spacing-8) var(--spacing-12)', height: 'auto' }}>
                                             <Icon name="content_copy" className="material-icons" style={{ fontSize: 'var(--text-base)' }}/> Duplicate Size
                                         </button>
                                         <button type="button" className="btn-sm btn-delete" onClick={() => removeVariant(v.barcode)} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)', padding: 'var(--spacing-8) var(--spacing-12)', height: 'auto' }}>
                                             <Icon name="delete" className="material-icons" style={{ fontSize: 'var(--text-base)' }}/> Delete
                                         </button>
                                     </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                </section>
                <div className="inv-actions">
                    <button type="submit" className="action-btn" style={{ width: 'auto', margin: 0 }}><Icon name="save" /> {isEditing ? 'Update product' : 'Save product'}</button>
                    {isEditing && <button type="button" className="btn-sm" onClick={() => { setIsEditing(false); setProduct({ ...emptyProduct, id: generateNewId() }); }}>Cancel</button>}
                </div>
            </form>

            </div>

        <div className="card">
            <div className="inv-list-head">
                <h3>Current inventory</h3>
                <div className="inv-search">
                    <Icon name="search" />
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, ID, category or brand" aria-label="Search inventory" />
                </div>
            </div>
            <div className="inv-table-wrap">
                <table className="inv-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Variants</th><th className="num">Stock</th><th className="num">MRP</th><th className="num">Margin</th><th>Tax</th><th><span className="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                        {catalog.filter(i => !query || [i.name, i.id, i.category, i.brand].some(f => (f || '').toLowerCase().includes(query.toLowerCase()))).map((item) => {
                            const variants = item.variants || [];
                            const stock = variants.reduce((a, v) => a + (Number(v.stockQty) || 0), 0);
                            const colors = [...new Set(variants.map(v => v.colorName))];
                            return (
                                <tr key={item.id}>
                                    <td><div className="inv-name">{item.name}</div><div className="inv-sub">{item.id} &middot; {item.brand || 'Generic'}{item.hsnCode ? ` · HSN ${item.hsnCode}` : ''}</div></td>
                                    <td>{item.category || '—'}<div className="inv-sub">{item.subCategory || 'Other'} &middot; {item.itemType || 'Goods'}</div></td>
                                    <td>{variants.length} variants<div className="inv-sub" title={variants.map(v => `${v.colorName}/${v.size}: ${v.stockQty}`).join(', ')}>{colors.join(', ') || '—'}</div></td>
                                    <td className="num"><span className={`inv-stock ${stock <= 10 ? 'low' : ''}`}>{stock}</span></td>
                                    <td className="num">₹{item.sellPrice}</td>
                                    <td className="num">{item.profitMargin ? `${item.profitMargin}%` : '—'}</td>
                                    <td>{item.gstType === 'GST' ? `GST ${item.gstRate}%` : 'Non-GST'}</td>
                                    <td className="inv-row-actions">
                                        <button type="button" aria-label={`Edit ${item.name}`} onClick={() => { setProduct(item); setIsEditing(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="btn-sm btn-edit"><Icon name="edit" /></button>
                                        <button type="button" aria-label={`Delete ${item.name}`} onClick={() => { if (window.confirm(`Delete ${item.id}?`)) setCatalog(catalog.filter(i => i.id !== item.id)); }} className="btn-sm btn-delete"><Icon name="delete" /></button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
        </>
    );
}