import Icon from '../components/Icon';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const rowVariants = {
    hidden: { opacity: 0, x: -12 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.18, ease: 'easeOut' } },
    exit: { opacity: 0, x: 12, transition: { duration: 0.12 } }
};

export default function PointOfSale({ catalog, setCatalog, salesLedger, setSalesLedger, customers, setCustomers, referrers, userProfile, invoiceSettings, parties, setParties }) {
    const scannerInputRef = useRef(null);
    const [scanInput, setScanInput] = useState('');
    const [scanSuggestions, setScanSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    
    const [invoiceItems, setInvoiceItems] = useState([]);
    const [discountPercentage, setDiscountPercentage] = useState(0);
    const [selectedReferrer, setSelectedReferrer] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [paymentType, setPaymentType] = useState('full'); // 'full' or 'partial'
    const [amountPaid, setAmountPaid] = useState('');

    useEffect(() => { if (scannerInputRef.current) scannerInputRef.current.focus(); }, [invoiceItems]);

    const handleScanSubmit = (e) => {
        e.preventDefault();
        const scanned = scanInput.trim().toUpperCase();
        if (!scanned) return;
        
        let found = null, foundProduct = null;
        for (const p of catalog) {
            if (p.variants) {
                for (const v of p.variants) {
                    if (v.barcode === scanned) { found = v; foundProduct = p; break; }
                }
            }
        }

        if (found && foundProduct) {
            const existingInCart = invoiceItems.find(item => item.barcode === found.barcode);
            const currentQtyInCart = existingInCart ? existingInCart.qty : 0;
            if (currentQtyInCart + 1 > found.stockQty) {
                alert(`Cannot add! Only ${found.stockQty} pieces left for ${found.colorName} / ${found.size}.`);
            } else {
                setInvoiceItems(prev => {
                    if (existingInCart) return prev.map(item => item.barcode === found.barcode ? { ...item, qty: item.qty + 1 } : item);
                    return [...prev, { ...foundProduct, ...found, qty: 1 }];
                });
            }
        } else {
            alert(`Barcode ${scanned} not found in inventory.`);
        }
        setScanInput('');
        setShowSuggestions(false);
    };

    useEffect(() => {
        if (!scanInput) { setScanSuggestions([]); setShowSuggestions(false); return; }
        const query = scanInput.trim().toLowerCase();
        let matches = [];
        catalog.forEach(product => {
            if (product.variants) {
                product.variants.forEach(variant => {
                    if (variant.barcode.toLowerCase().includes(query) || (product.name && product.name.toLowerCase().includes(query)) || (variant.colorName && variant.colorName.toLowerCase().includes(query)) || (product.hsnCode && product.hsnCode.toLowerCase().includes(query)) || (product.brand && product.brand.toLowerCase().includes(query))) {
                        matches.push({ ...variant, productName: product.name, productId: product.id, productImage: product.images && product.images.length > 0 ? product.images[0] : null, sellPrice: product.sellPrice, hsnCode: product.hsnCode, brand: product.brand, gstType: product.gstType, gstRate: product.gstRate, cgstRate: product.cgstRate, sgstRate: product.sgstRate });
                    }
                });
            }
        });
        setScanSuggestions(matches.slice(0, 8));
        setShowSuggestions(matches.length > 0);
    }, [scanInput, catalog]);

    const handleSuggestionClick = (suggestion) => {
        const existingInCart = invoiceItems.find(item => item.barcode === suggestion.barcode);
        const currentQtyInCart = existingInCart ? existingInCart.qty : 0;
        if (currentQtyInCart + 1 > suggestion.stockQty) {
            alert(`Cannot add! Only ${suggestion.stockQty} pieces left for ${suggestion.colorName} / ${suggestion.size}.`);
        } else {
            setInvoiceItems(prev => {
                if (existingInCart) return prev.map(item => item.barcode === suggestion.barcode ? { ...item, qty: item.qty + 1 } : item);
                return [...prev, { id: suggestion.productId, name: suggestion.productName, images: suggestion.productImage ? [suggestion.productImage] : [], sellPrice: suggestion.sellPrice, ...suggestion, qty: 1 }];
            });
        }
        setScanInput(''); setShowSuggestions(false);
    };

    const updateQty = (barcode, delta) => {
        let variant = null;
        for (const p of catalog) {
            if (p.variants) {
                const v = p.variants.find(vv => vv.barcode === barcode);
                if (v) { variant = v; break; }
            }
        }
        setInvoiceItems(prev => prev.map(item => {
            if (item.barcode === barcode) {
                const newQty = item.qty + delta;
                if (variant && newQty > variant.stockQty) { alert(`Not enough stock! Only ${variant.stockQty} pieces available for ${variant.colorName} / ${variant.size}.`); return item; }
                return newQty > 0 ? { ...item, qty: newQty } : item;
            }
            return item;
        }));
    };

    const removeFromInvoice = (barcode) => setInvoiceItems(prev => prev.filter(item => item.barcode !== barcode));

    const subtotal = invoiceItems.reduce((sum, item) => sum + (Number(item.sellPrice) * item.qty), 0);
    const discountAmount = subtotal * (Number(discountPercentage) / 100);
    const grandTotal = subtotal - discountAmount;

    // Compute GST breakdowns
    let totalTaxableValue = 0;
    let totalGstAmount = 0;
    let totalCgstAmount = 0;
    let totalSgstAmount = 0;
    let hasGstItems = false;

    invoiceItems.forEach(item => {
        const qty = Number(item.qty) || 0;
        const sellPrice = Number(item.sellPrice) || 0;
        const itemSubtotal = sellPrice * qty;
        const itemDiscount = itemSubtotal * (Number(discountPercentage) / 100);
        const itemGrandTotal = itemSubtotal - itemDiscount;

        if (item.gstType === 'GST' && Number(item.gstRate) > 0) {
            hasGstItems = true;
            const rate = Number(item.gstRate);
            const taxable = itemGrandTotal / (1 + rate / 100);
            const tax = itemGrandTotal - taxable;
            totalTaxableValue += taxable;
            totalGstAmount += tax;
            totalCgstAmount += tax / 2;
            totalSgstAmount += tax / 2;
        } else {
            totalTaxableValue += itemGrandTotal;
        }
    });

    const amountPaidNum = paymentType === 'full' ? grandTotal : (Number(amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaidNum);

    const completeSaleAndPrint = () => {
        if (invoiceItems.length === 0) { alert("Add items to the invoice first."); return; }
        const invoiceDate = new Date().toISOString();
        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
        
        const customerNameTrimmed = customerName.trim();
        const customerPhoneTrimmed = customerPhone.trim();

        if (paymentType === 'partial') {
            if (!customerNameTrimmed || !customerPhoneTrimmed) {
                alert("Customer Name and Phone are required for partial/credit payments to track outstanding dues.");
                return;
            }
            if (amountPaidNum < 0 || amountPaidNum > grandTotal) {
                alert("For partial payment, amount paid must be 0 or more and less than the grand total.");
                return;
            }
        }

        if (customerNameTrimmed && customerPhoneTrimmed) {
            const existingCustomer = customers.find(c => c.phone === customerPhoneTrimmed);
            if (!existingCustomer) {
                setCustomers([...customers, { id: Date.now(), name: customerNameTrimmed, phone: customerPhoneTrimmed, joinDate: invoiceDate }]);
            }
        }

        if (paymentType === 'partial') {
            const existingParty = parties.find(p => p.phone === customerPhoneTrimmed);
            const newTxn = {
                id: `TXN-SALE-${Date.now().toString().slice(-6)}`,
                date: invoiceDate,
                type: 'sale',
                invoiceNo: invoiceNumber,
                amount: grandTotal,
                paid: amountPaidNum,
                balanceDue: balanceDue,
                description: `Purchased items on credit (Invoice: ${invoiceNumber})`
            };

            if (existingParty) {
                setParties(prev => prev.map(p => p.id === existingParty.id ? {
                    ...p,
                    balance: p.balance + balanceDue,
                    history: [newTxn, ...p.history]
                } : p));
            } else {
                const newPartyObj = {
                    id: `PRT-${Date.now().toString().slice(-6)}`,
                    name: customerNameTrimmed,
                    phone: customerPhoneTrimmed,
                    email: '',
                    address: '',
                    gstin: '',
                    notes: 'Created automatically during POS sale.',
                    balance: balanceDue,
                    history: [newTxn],
                    createdDate: invoiceDate
                };
                setParties(prev => [...prev, newPartyObj]);
            }
        }
        
        setSalesLedger([...salesLedger, { 
            invoiceNo: invoiceNumber, 
            date: invoiceDate, 
            items: invoiceItems, 
            subtotal, 
            discountPercentage, 
            discountAmount, 
            grandTotal, 
            referrer: selectedReferrer, 
            customerName: customerNameTrimmed, 
            customerPhone: customerPhoneTrimmed,
            paymentType,
            amountPaid: amountPaidNum,
            balanceDue: balanceDue
        }]);

        const updatedCatalog = catalog.map(catItem => {
            if (!catItem.variants) return catItem;
            const newVariants = catItem.variants.map(variant => {
                const purchased = invoiceItems.find(i => i.barcode === variant.barcode);
                if (purchased) { return { ...variant, stockQty: Number(variant.stockQty) - purchased.qty }; }
                return variant;
            });
            return { ...catItem, variants: newVariants };
        });
        setCatalog(updatedCatalog);

        // --- DYNAMIC INVOICE GENERATION BASED ON DESIGNER SETTINGS --- //
        
        // Failsafe: Use defaults if settings haven't been initialized yet
        const safeSettings = {
            paperSize: invoiceSettings?.paperSize || '80mm',
            fontFamily: invoiceSettings?.fontFamily || 'monospace',
            fontColor: invoiceSettings?.fontColor || '#000000',
            logo: invoiceSettings?.logo || null,
            logoHeight: invoiceSettings?.logoHeight || 50,
            logoAlign: invoiceSettings?.logoAlign || 'center',
            headerMessage: invoiceSettings?.headerMessage || 'Dealer Under Composition Scheme',
            footerMessage: invoiceSettings?.footerMessage || 'Thank you for shopping!',
            columns: invoiceSettings?.columns || { sno: true, item: true, variants: true, rate: true, qty: true, amount: true },
            tableStyle: invoiceSettings?.tableStyle || { borderWidth: 1, fontSize: 'var(--text-xs)', padding: 4 },
            customFields: invoiceSettings?.customFields || []
        };

        const printWindow = window.open('', '_blank', 'width=600,height=800');
        const storePhone = userProfile.phone || '';
        
        let paperWidth = '320px';
        let maxWidth = 'none';
        let marginStyle = '0';
        
        switch (safeSettings.paperSize) {
            case '58mm':
                paperWidth = '220px';
                maxWidth = '220px';
                marginStyle = '0';
                break;
            case '80mm':
                paperWidth = '320px';
                maxWidth = '320px';
                marginStyle = '0';
                break;
            case '100mm':
                paperWidth = '400px';
                maxWidth = '400px';
                marginStyle = '0';
                break;
            case 'A5':
                paperWidth = '100%';
                maxWidth = '540px';
                marginStyle = '0 auto';
                break;
            case 'A4':
                paperWidth = '100%';
                maxWidth = '800px';
                marginStyle = '0 auto';
                break;
            case 'Letter':
            case 'Legal':
                paperWidth = '100%';
                maxWidth = '820px';
                marginStyle = '0 auto';
                break;
            default:
                paperWidth = '320px';
                maxWidth = 'none';
                marginStyle = '0';
        }

        // Build Custom Fields HTML
        let customFieldsHTML = '';
        if (safeSettings.customFields && safeSettings.customFields.length > 0) {
            customFieldsHTML = `<div style="margin-bottom: 10px; border-bottom: 1px dashed ${safeSettings.fontColor}; padding-bottom: 10px;">` + 
                safeSettings.customFields.map(f => `<div style="display: flex; justify-content: space-between; font-size: ${safeSettings.tableStyle.fontSize}px; margin: 2px 0;"><span>${f.label}:</span><span style="font-weight: bold;">${f.value}</span></div>`).join('') + 
            `</div>`;
        }

        // Build Dynamic Headers
        let thHTML = '';
        if (safeSettings.columns.sno) thHTML += `<th style="text-align:center; width: 20px; border-top: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;">#</th>`;
        thHTML += `<th style="text-align:left; border-top: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;">Item</th>`;
        if (safeSettings.columns.qty) thHTML += `<th style="text-align:center; border-top: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;">Qty</th>`;
        if (safeSettings.columns.rate) thHTML += `<th style="text-align:right; border-top: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;">Rate</th>`;
        thHTML += `<th style="text-align:right; border-top: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;">Amount</th>`;

        // Build Dynamic Rows
        const itemRowsHTML = invoiceItems.map((item, i) => {
            let row = '<tr>';
            const tdStyle = `border-bottom: ${safeSettings.tableStyle.borderWidth}px solid ${safeSettings.fontColor}; padding: ${safeSettings.tableStyle.padding}px 3px;`;
            
            if (safeSettings.columns.sno) row += `<td style="text-align:center; ${tdStyle}">${i + 1}</td>`;
            
            // Item + Variants logic
            let itemText = item.brand ? `[${item.brand}] ${item.name}` : item.name;
            if (item.hsnCode) {
                itemText += ` <span style="font-size:0.85em;opacity:0.8;">[HSN: ${item.hsnCode}]</span>`;
            }
            if (item.gstType === 'GST' && Number(item.gstRate) > 0) {
                itemText += ` <span style="font-size:0.8em;opacity:0.8;">[GST: ${item.gstRate}%]</span>`;
            }
            if (safeSettings.columns.variants && (item.colorName || item.size)) {
                itemText += `<br><span style="font-size:0.85em;opacity:0.7;">${item.colorName || ''} ${item.size ? '/ ' + item.size : ''}</span>`;
            }
            row += `<td style="${tdStyle}">${itemText}</td>`;
            
            if (safeSettings.columns.qty) row += `<td style="text-align:center; ${tdStyle}">${item.qty}</td>`;
            if (safeSettings.columns.rate) row += `<td style="text-align:right; ${tdStyle}">&#8377;${Number(item.sellPrice).toFixed(0)}</td>`;
            row += `<td style="text-align:right; font-weight:bold; ${tdStyle}">&#8377;${(item.sellPrice * item.qty).toFixed(2)}</td>`;
            
            row += '</tr>';
            return row;
        }).join('');

        printWindow.document.write(`
            <html><head><title>Invoice ${invoiceNumber}</title>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Manrope:wght@200..800&family=Montserrat:wght@100..900&family=Open+Sans:wght@300..800&family=Outfit:wght@100..900&family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Poppins:wght@100..900&family=Roboto+Mono:wght@100..700&family=Lora:ital,wght@0,400..700;1,400..700&family=Ubuntu:wght@300..700&display=swap" rel="stylesheet">
            <style>
                @page { margin: 6mm; }
                body { 
                    font-family: ${safeSettings.fontFamily};
                    margin: ${marginStyle};
                    padding: 10px; 
                    width: ${paperWidth}; 
                    max-width: ${maxWidth};
                    color: ${safeSettings.fontColor}; 
                    font-size: ${safeSettings.tableStyle.fontSize}px; 
                }
                .top-bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; font-weight: bold; }
                .store-name { text-align: center; font-size: 22px; font-weight: bold; margin: 2px 0 3px; }
                hr.dash { border: none; border-top: 1px dashed ${safeSettings.fontColor}; margin: 7px 0; }
                table.items { width: 100%; border-collapse: collapse; margin-top: 4px; }
                table.totals { width: 100%; border-collapse: collapse; margin-top: 4px; }
                .grand-row td { font-size: 1.2em; font-weight: bold; border-top: 2px solid ${safeSettings.fontColor}; padding-top: 5px; }
                .footer { text-align: center; margin-top: 14px; color: ${safeSettings.fontColor}; opacity: 0.8; white-space: pre-line; }
            </style></head>
            <body>
                ${safeSettings.logo ? `<div style="text-align: ${safeSettings.logoAlign || 'center'}; margin-bottom: 10px;"><img src="${safeSettings.logo}" style="height: ${safeSettings.logoHeight || 50}px; object-fit: contain;" /></div>` : ''}
                <div class="top-bar">
                    <div>${userProfile.gstNumber ? 'GSTIN: ' + userProfile.gstNumber : ''}</div>
                    <div>Bill No: ${invoiceNumber}</div>
                </div>
                ${safeSettings.headerMessage ? `<div style="text-align: center; font-size: 0.9em;"><b>${safeSettings.headerMessage}</b></div>` : ''}
                <div class="store-name">${userProfile.name || 'STORE NAME'}</div>
                <div style="text-align: center;">
                    ${userProfile.address}<br/>
                    ${storePhone ? `Ph: ${storePhone}` : ''}
                </div>
                <hr class="dash">
                <div style="display: flex; justify-content: space-between; margin: 3px 0;">
                    <span>Date: ${new Date().toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</span>
                    ${selectedReferrer ? `<span>Ref: ${selectedReferrer}</span>` : ''}
                </div>
                ${customerName.trim() ? `<div style="display: flex; justify-content: space-between; margin: 3px 0;"><span>Customer: ${customerName.trim()}</span>${customerPhone.trim() ? `<span>${customerPhone.trim()}</span>` : ''}</div>` : ''}
                <hr class="dash">
                
                ${customFieldsHTML}

                <table class="items">
                    <thead><tr>${thHTML}</tr></thead>
                    <tbody>${itemRowsHTML}</tbody>
                </table>
                <hr class="dash">
                <table class="totals">
                    <tr><td>Subtotal</td><td style="text-align:right">&#8377;${subtotal.toFixed(2)}</td></tr>
                    ${discountPercentage > 0 ? `<tr><td>Discount (${discountPercentage}%)</td><td style="text-align:right;color:#c00;">-&#8377;${discountAmount.toFixed(2)}</td></tr>` : ''}
                    ${hasGstItems ? `
                    <tr><td>Taxable Value</td><td style="text-align:right">&#8377;${totalTaxableValue.toFixed(2)}</td></tr>
                    <tr><td>CGST</td><td style="text-align:right">&#8377;${totalCgstAmount.toFixed(2)}</td></tr>
                    <tr><td>SGST</td><td style="text-align:right">&#8377;${totalSgstAmount.toFixed(2)}</td></tr>
                    ` : ''}
                    <tr class="grand-row"><td>GRAND TOTAL</td><td style="text-align:right">&#8377;${grandTotal.toFixed(2)}</td></tr>
                    ${paymentType === 'partial' ? `
                    <tr><td>Amount Paid</td><td style="text-align:right">&#8377;${amountPaidNum.toFixed(2)}</td></tr>
                    <tr style="color:#c00;font-weight:bold;"><td>BALANCE DUE</td><td style="text-align:right">&#8377;${balanceDue.toFixed(2)}</td></tr>
                    ` : ''}
                </table>
                <hr class="dash">
                <div class="footer">${safeSettings.footerMessage}</div>
                <script>window.onload = function() { window.print(); }<\/script>
            </body></html>
        `);
        printWindow.document.close();
        setInvoiceItems([]); setDiscountPercentage(0); setSelectedReferrer(''); setCustomerName(''); setCustomerPhone('');
        setPaymentType('full'); setAmountPaid('');
    };

    return (
        <div className="pos-layout">
            <div className="pos-main">
                <div className="card" style={{ position: 'relative' }}>
                    <form onSubmit={handleScanSubmit} autoComplete="off">
                        <label style={{ fontSize: 'var(--text-lg)', color: 'var(--success)', fontWeight: '600' }}>Scanner Input</label>
                        <input ref={scannerInputRef} type="text" className="scanner-input" placeholder="Scan barcode or search..." value={scanInput} onChange={e => setScanInput(e.target.value)} onFocus={() => { if (scanSuggestions.length > 0) setShowSuggestions(true); }} onBlur={() => setTimeout(() => setShowSuggestions(false), 150)} style={{ position: 'relative', zIndex: 2 }} />
                        {showSuggestions && scanSuggestions.length > 0 && (
                            <div style={{ position: 'absolute', top: '70px', left: 0, right: 0, background: 'var(--surface-container-highest)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 10, maxHeight: '320px', overflowY: 'auto' }}>
                                {scanSuggestions.map((s, idx) => (
                                    <div key={s.barcode} onMouseDown={() => handleSuggestionClick(s)} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-12)', padding: 'var(--spacing-12)', cursor: 'pointer', borderBottom: idx !== scanSuggestions.length - 1 ? '1px solid var(--outline-variant)' : 'none', background: 'var(--surface-container-lowest)' }}>
                                        {s.productImage ? (
                                            <img 
                                                src={s.productImage} 
                                                alt="preview" 
                                                style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px' }} 
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=100&q=80';
                                                }}
                                            />
                                        ) : (<div style={{ width: '48px', height: '48px', background: '#f3f3f3', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>No Image</div>)}
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: '600' }}>{s.brand ? `[${s.brand}] ` : ''}{s.productName}</div>
                                            <div style={{ fontSize: 'var(--text-sm)', color: '#888' }}>Color: {s.colorName} | Size: {s.size}</div>
                                        </div>
                                        <div style={{ fontWeight: '700', color: 'var(--primary)' }}>₹{s.sellPrice}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </form>
                </div>
                <div className="card">
                    <h3 style={{ marginTop: 0, marginBottom: 'var(--spacing-16)' }}>Current Order</h3>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        <table className="data-table">
                            <thead><tr><th>Product</th><th>Color</th><th>Size</th><th>Stock</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead>
                            <tbody>
                                <AnimatePresence>
                                {invoiceItems.length === 0 ? (<tr><td colSpan="8" style={{ textAlign: 'center', padding: 'var(--spacing-20)' }}>No items scanned yet.</td></tr>) : (
                                    invoiceItems.map(item => {
                                        const dbProduct = catalog.find(c => c.id === item.id);
                                        const variant = dbProduct?.variants?.find(v => v.barcode === item.barcode);
                                        const stockLeft = variant ? variant.stockQty - item.qty : 0;
                                        return (
                                            <motion.tr key={item.barcode} variants={rowVariants} initial="hidden" animate="visible" exit="exit">
                                                <td style={{ fontWeight: '600' }}>{item.brand ? `[${item.brand}] ` : ''}{item.name}<br /><small style={{ color: 'var(--on-surface-variant)' }}>{item.id}{item.hsnCode ? ` | HSN: ${item.hsnCode}` : ''}</small></td>
                                                <td>{item.colorName}</td>
                                                <td><span className="size-badge">{item.size}</span></td>
                                                <td style={{ color: stockLeft <= 2 ? 'var(--error)' : 'var(--on-surface-variant)' }}>{stockLeft}</td>
                                                <td>₹{item.sellPrice}</td>
                                                <td><div className="qty-controls"><button className="qty-btn" onClick={() => updateQty(item.barcode, -1)}>-</button><span style={{ fontWeight: 'bold', width: '20px', textAlign: 'center' }}>{item.qty}</span><button className="qty-btn" onClick={() => updateQty(item.barcode, 1)}>+</button></div></td>
                                                <td style={{ fontWeight: 'bold' }}>₹{(item.sellPrice * item.qty).toFixed(2)}</td>
                                                <td><button className="btn-sm btn-delete" onClick={() => removeFromInvoice(item.barcode)}><Icon name="delete" className="material-icons"/></button></td>
                                            </motion.tr>
                                        );
                                    })
                                )}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <div className="pos-sidebar">
                <div>
                    <h3 style={{ marginTop: 0, color: 'var(--primary)' }}>Bill Summary</h3>
                    <div className="totals-row"><span>Subtotal:</span><span>₹{subtotal.toFixed(2)}</span></div>
                    <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                        <label style={{ fontSize: 'var(--text-sm)' }}>Discount (%)</label>
                        <input type="number" min="0" max="100" value={discountPercentage} onChange={(e) => setDiscountPercentage(e.target.value)} style={{ textAlign: 'right', marginTop: 'var(--spacing-4)' }} />
                    </div>
                    {discountPercentage > 0 && (<div className="totals-row" style={{ color: 'var(--success)' }}><span>Discount Amount:</span><span>-₹{discountAmount.toFixed(2)}</span></div>)}
                    {hasGstItems && (
                        <>
                            <div className="totals-row" style={{ opacity: 0.8, fontSize: 'var(--text-sm)' }}><span>Taxable Value:</span><span>₹{totalTaxableValue.toFixed(2)}</span></div>
                            <div className="totals-row" style={{ opacity: 0.8, fontSize: 'var(--text-sm)' }}><span>CGST:</span><span>₹{totalCgstAmount.toFixed(2)}</span></div>
                            <div className="totals-row" style={{ opacity: 0.8, fontSize: 'var(--text-sm)' }}><span>SGST:</span><span>₹{totalSgstAmount.toFixed(2)}</span></div>
                        </>
                    )}
                    <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                        <label style={{ fontSize: 'var(--text-sm)' }}>Customer Name</label>
                        <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Optional" style={{ marginTop: 'var(--spacing-4)' }} />
                    </div>
                    <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                        <label style={{ fontSize: 'var(--text-sm)' }}>Customer Phone</label>
                        <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Optional" style={{ marginTop: 'var(--spacing-4)' }} />
                    </div>

                    <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                        <label style={{ fontSize: 'var(--text-sm)', fontWeight: '600' }}>Payment Mode</label>
                        <select value={paymentType} onChange={(e) => { setPaymentType(e.target.value); if (e.target.value === 'full') setAmountPaid(''); }} style={{ marginTop: 'var(--spacing-4)' }}>
                            <option value="full">Full Payment (Paid)</option>
                            <option value="partial">Partial / Credit Payment</option>
                        </select>
                    </div>
                    
                    {paymentType === 'partial' && (
                        <>
                            <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                                <label style={{ fontSize: 'var(--text-sm)', color: 'var(--error)', fontWeight: '600' }}>Amount Paid (₹) *</label>
                                <input type="number" min="0" max={grandTotal} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} placeholder="Enter amount paid" style={{ textAlign: 'right', marginTop: 'var(--spacing-4)', border: '1px solid var(--error)' }} />
                            </div>
                            <div className="totals-row" style={{ color: 'var(--error)', fontWeight: '600', marginBottom: 'var(--spacing-16)' }}>
                                <span>Outstanding Dues:</span>
                                <span>₹{balanceDue.toFixed(2)}</span>
                            </div>
                        </>
                    )}

                    <div style={{ marginTop: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                        <label style={{ fontSize: 'var(--text-sm)' }}>Refer by</label>
                        <select value={selectedReferrer} onChange={(e) => setSelectedReferrer(e.target.value)} style={{ marginTop: 'var(--spacing-4)' }}>
                            <option value="">Select Referrer (Optional)</option>
                            {referrers.map((referrer, index) => (<option key={index} value={referrer.name}>{referrer.name}</option>))}
                        </select>
                    </div>
                    <div className="totals-row grand-total"><span>Total:</span><span>₹{grandTotal.toFixed(2)}</span></div>
                </div>
                <button className="action-btn" style={{ backgroundColor: 'var(--success)', color: 'white', padding: 'var(--spacing-16)' }} onClick={completeSaleAndPrint}>
                    <Icon name="check_circle" className="material-icons"/> Complete Sale & Print
                </button>
            </div>
        </div>
    );
}