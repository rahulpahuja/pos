import Icon from '../components/Icon';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import Chart from 'chart.js/auto';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PALETTE = ['#1e3a8a', '#0e7490', '#15803d', '#b45309', '#b91c1c', '#7e22ce', '#be185d', '#475569'];
const DAY_MS = 86400000;
const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
// Item ids look like "M1X-APP-102"; the middle segment is the category code.
const categoryOf = (item) => (String(item.id || '').split('-')[1] || 'OTHER').toUpperCase();

const PERIODS = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: 'month', label: 'This Month' },
    { value: 'all', label: 'All Time' },
    { value: 'custom', label: 'Custom Range' },
];

const csvCell = (v) => {
    let s = String(v ?? '');
    // Neutralise spreadsheet formula injection from user-entered text.
    if (/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const downloadBlob = (content, filename, type) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
};

function useChart(canvasRef, config) {
    const chartRef = useRef(null);
    useEffect(() => {
        if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
        if (canvasRef.current && config) {
            chartRef.current = new Chart(canvasRef.current.getContext('2d'), config);
        }
        return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
    }, [canvasRef, config]);
}

const Kpi = ({ label, value, icon }) => (
    <div style={{ flex: '1 1 160px', padding: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-md)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-8)', color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>
            <Icon name={icon} className="material-icons" /> {label}
        </div>
        <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--on-surface)', marginTop: 4 }}>{value}</div>
    </div>
);

const ChartCard = ({ title, canvasRef, empty, height = 260 }) => (
    <div style={{ flex: '1 1 340px', minWidth: 0, padding: 'var(--spacing-16)', border: '1px solid var(--outline-variant)', borderRadius: 'var(--radius-md)' }}>
        <h3 style={{ margin: '0 0 var(--spacing-12)', fontSize: '1rem' }}>{title}</h3>
        {empty ? <p style={{ color: 'var(--on-surface-variant)' }}>No data for these filters.</p>
            : <div style={{ position: 'relative', height }}><canvas ref={canvasRef}></canvas></div>}
    </div>
);

export default function SalesAnalytics({ salesLedger }) {
    const [period, setPeriod] = useState('30d');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [salesman, setSalesman] = useState('All');
    const [customer, setCustomer] = useState('All');
    const [paymentType, setPaymentType] = useState('All');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');

    const trendRef = useRef(null);
    const salesmanRef = useRef(null);
    const productRef = useRef(null);
    const categoryRef = useRef(null);
    const paymentRef = useRef(null);
    const weekdayRef = useRef(null);

    const salesmen = useMemo(() => [...new Set(salesLedger.map(s => s.referrer).filter(Boolean))].sort(), [salesLedger]);
    const customerNames = useMemo(() => [...new Set(salesLedger.map(s => s.customerName).filter(Boolean))].sort(), [salesLedger]);

    const filtered = useMemo(() => {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let from = null, to = null;
        if (period === 'today') from = startOfToday;
        else if (period === '7d') from = new Date(startOfToday.getTime() - 6 * DAY_MS);
        else if (period === '30d') from = new Date(startOfToday.getTime() - 29 * DAY_MS);
        else if (period === 'month') from = new Date(now.getFullYear(), now.getMonth(), 1);
        else if (period === 'custom') {
            if (dateFrom) from = new Date(`${dateFrom}T00:00:00`);
            if (dateTo) to = new Date(`${dateTo}T23:59:59.999`);
        }
        const min = minAmount === '' ? null : Number(minAmount);
        const max = maxAmount === '' ? null : Number(maxAmount);
        return salesLedger.filter(s => {
            const d = new Date(s.date);
            if (from && d < from) return false;
            if (to && d > to) return false;
            if (salesman !== 'All' && s.referrer !== salesman) return false;
            if (customer !== 'All' && s.customerName !== customer) return false;
            if (paymentType !== 'All' && (s.paymentType || 'full') !== paymentType) return false;
            if (min !== null && s.grandTotal < min) return false;
            if (max !== null && s.grandTotal > max) return false;
            return true;
        });
    }, [salesLedger, period, dateFrom, dateTo, salesman, customer, paymentType, minAmount, maxAmount]);

    const stats = useMemo(() => {
        const revenue = filtered.reduce((a, s) => a + s.grandTotal, 0);
        const discounts = filtered.reduce((a, s) => a + (s.discountAmount || 0), 0);
        const outstanding = filtered.reduce((a, s) => a + (s.balanceDue || 0), 0);
        const itemsSold = filtered.reduce((a, s) => a + (s.items || []).reduce((q, i) => q + (Number(i.qty) || 0), 0), 0);

        const byDay = {}, bySalesman = {}, byProduct = {}, byCategory = {}, byPayment = {}, byWeekday = Array(7).fill(0);
        filtered.forEach(s => {
            byDay[dayKey(s.date)] = (byDay[dayKey(s.date)] || 0) + s.grandTotal;
            const r = s.referrer || 'Unassigned';
            bySalesman[r] = bySalesman[r] || { revenue: 0, invoices: 0 };
            bySalesman[r].revenue += s.grandTotal;
            bySalesman[r].invoices += 1;
            const pay = (s.paymentType || 'full') === 'partial' ? 'Partial (Dues)' : 'Paid Full';
            byPayment[pay] = (byPayment[pay] || 0) + s.grandTotal;
            byWeekday[new Date(s.date).getDay()] += s.grandTotal;
            (s.items || []).forEach(i => {
                const line = (Number(i.qty) || 0) * (Number(i.sellPrice) || 0);
                byProduct[i.name] = byProduct[i.name] || { qty: 0, revenue: 0 };
                byProduct[i.name].qty += Number(i.qty) || 0;
                byProduct[i.name].revenue += line;
                const c = categoryOf(i);
                byCategory[c] = (byCategory[c] || 0) + line;
            });
        });
        return {
            revenue, discounts, outstanding, itemsSold,
            invoices: filtered.length,
            aov: filtered.length ? revenue / filtered.length : 0,
            byDay, bySalesman, byProduct, byCategory, byPayment, byWeekday,
        };
    }, [filtered]);

    const topProducts = useMemo(
        () => Object.entries(stats.byProduct).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8),
        [stats]
    );
    const salesmanRows = useMemo(
        () => Object.entries(stats.bySalesman).sort((a, b) => b[1].revenue - a[1].revenue),
        [stats]
    );

    const tickColor = 'rgba(100,116,139,1)';
    const axisOpts = { ticks: { color: tickColor }, grid: { color: 'rgba(148,163,184,0.2)' } };
    const noLegend = { legend: { display: false } };
    const hasData = filtered.length > 0;

    const trendCfg = useMemo(() => {
        if (!hasData) return null;
        const labels = Object.keys(stats.byDay).sort();
        return {
            type: 'line',
            data: { labels: labels.map(l => new Date(l).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })), datasets: [{ label: 'Revenue (₹)', data: labels.map(l => stats.byDay[l]), borderColor: PALETTE[0], backgroundColor: 'rgba(30,58,138,0.15)', fill: true, tension: 0.3 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: noLegend, scales: { x: axisOpts, y: axisOpts } },
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stats, hasData]);

    const salesmanCfg = useMemo(() => hasData ? {
        type: 'bar',
        data: { labels: salesmanRows.map(r => r[0]), datasets: [{ label: 'Revenue (₹)', data: salesmanRows.map(r => r[1].revenue), backgroundColor: PALETTE, borderRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: noLegend, scales: { x: axisOpts, y: axisOpts } },
        // eslint-disable-next-line react-hooks/exhaustive-deps
    } : null, [salesmanRows, hasData]);

    const productCfg = useMemo(() => hasData ? {
        type: 'bar',
        data: { labels: topProducts.map(p => p[0]), datasets: [{ label: 'Revenue (₹)', data: topProducts.map(p => p[1].revenue), backgroundColor: PALETTE[1], borderRadius: 4 }] },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: noLegend, scales: { x: axisOpts, y: axisOpts } },
        // eslint-disable-next-line react-hooks/exhaustive-deps
    } : null, [topProducts, hasData]);

    const doughnut = (obj) => ({
        type: 'doughnut',
        data: { labels: Object.keys(obj), datasets: [{ data: Object.values(obj), backgroundColor: PALETTE }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: tickColor } } } },
    });
    const categoryCfg = useMemo(() => hasData ? doughnut(stats.byCategory) : null, [stats, hasData]);
    const paymentCfg = useMemo(() => hasData ? doughnut(stats.byPayment) : null, [stats, hasData]);

    const weekdayCfg = useMemo(() => hasData ? {
        type: 'bar',
        data: { labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], datasets: [{ label: 'Revenue (₹)', data: stats.byWeekday, backgroundColor: PALETTE[2], borderRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: noLegend, scales: { x: axisOpts, y: axisOpts } },
        // eslint-disable-next-line react-hooks/exhaustive-deps
    } : null, [stats, hasData]);

    useChart(trendRef, trendCfg);
    useChart(salesmanRef, salesmanCfg);
    useChart(productRef, productCfg);
    useChart(categoryRef, categoryCfg);
    useChart(paymentRef, paymentCfg);
    useChart(weekdayRef, weekdayCfg);

    const resetFilters = () => {
        setPeriod('30d'); setDateFrom(''); setDateTo(''); setSalesman('All');
        setCustomer('All'); setPaymentType('All'); setMinAmount(''); setMaxAmount('');
    };

    const stamp = new Date().toISOString().slice(0, 10);

    const exportInvoicesCSV = () => {
        const head = ['Invoice', 'Date', 'Customer', 'Phone', 'Salesman', 'Items', 'Subtotal', 'Discount', 'Grand Total', 'Payment', 'Amount Paid', 'Balance Due'];
        const rows = filtered.map(s => [
            s.invoiceNo, new Date(s.date).toLocaleDateString('en-IN'), s.customerName || '', s.customerPhone || '', s.referrer || '',
            (s.items || []).reduce((q, i) => q + (Number(i.qty) || 0), 0), s.subtotal, s.discountAmount || 0, s.grandTotal,
            (s.paymentType || 'full') === 'partial' ? 'Partial' : 'Full', s.amountPaid ?? s.grandTotal, s.balanceDue || 0,
        ]);
        downloadBlob([head, ...rows].map(r => r.map(csvCell).join(',')).join('\n'), `sales_invoices_${stamp}.csv`, 'text/csv;charset=utf-8');
    };

    const exportLinesCSV = () => {
        const head = ['Invoice', 'Date', 'Salesman', 'Customer', 'Product', 'Category', 'Size', 'Color', 'Qty', 'Price', 'Line Total'];
        const rows = filtered.flatMap(s => (s.items || []).map(i => [
            s.invoiceNo, new Date(s.date).toLocaleDateString('en-IN'), s.referrer || '', s.customerName || '', i.name, categoryOf(i),
            i.size || '', i.colorName || '', i.qty, i.sellPrice, (Number(i.qty) || 0) * (Number(i.sellPrice) || 0),
        ]));
        downloadBlob([head, ...rows].map(r => r.map(csvCell).join(',')).join('\n'), `sales_line_items_${stamp}.csv`, 'text/csv;charset=utf-8');
    };

    const exportPDF = () => {
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Sales Analytics Report', 14, 14);
        doc.setFontSize(9);
        doc.text(`Period: ${PERIODS.find(p => p.value === period).label} | Salesman: ${salesman} | Customer: ${customer} | Payment: ${paymentType}`, 14, 21);
        autoTable(doc, {
            startY: 26,
            head: [['Invoices', 'Revenue', 'Avg Order', 'Items Sold', 'Discounts', 'Outstanding']],
            body: [[stats.invoices, inr(stats.revenue), inr(stats.aov), stats.itemsSold, inr(stats.discounts), inr(stats.outstanding)]],
        });
        autoTable(doc, {
            head: [['Salesman', 'Invoices', 'Revenue']],
            body: salesmanRows.map(([n, r]) => [n, r.invoices, inr(r.revenue)]),
        });
        autoTable(doc, {
            head: [['Top Products', 'Qty', 'Revenue']],
            body: topProducts.map(([n, p]) => [n, p.qty, inr(p.revenue)]),
        });
        autoTable(doc, {
            head: [['Invoice', 'Date', 'Customer', 'Salesman', 'Total']],
            body: filtered.map(s => [s.invoiceNo, new Date(s.date).toLocaleDateString('en-IN'), s.customerName || '-', s.referrer || '-', inr(s.grandTotal)]),
        });
        doc.save(`sales_report_${stamp}.pdf`);
    };

    const exportChartsPNG = () => {
        [['trend', trendRef], ['salesman', salesmanRef], ['products', productRef], ['category', categoryRef], ['payment', paymentRef], ['weekday', weekdayRef]]
            .forEach(([name, ref]) => {
                if (!ref.current) return;
                const a = document.createElement('a');
                a.href = ref.current.toDataURL('image/png');
                a.download = `sales_${name}_${stamp}.png`;
                a.click();
            });
    };

    const field = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' };
    const th = { padding: 'var(--spacing-8) var(--spacing-12)', textAlign: 'left', backgroundColor: 'var(--primary-container)', color: 'var(--on-primary-container)', fontWeight: 600 };
    const td = { padding: 'var(--spacing-8) var(--spacing-12)', borderBottom: '1px solid var(--outline-variant)' };

    return (
        <div className="card">
            <h2 style={{ marginTop: 0 }}>Sales Analytics</h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)', marginBottom: 'var(--spacing-16)', alignItems: 'flex-end' }}>
                <label style={field}>Period
                    <select value={period} onChange={e => setPeriod(e.target.value)}>
                        {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                </label>
                {period === 'custom' && (<>
                    <label style={field}>From <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} /></label>
                    <label style={field}>To <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} /></label>
                </>)}
                <label style={field}>Salesman
                    <select value={salesman} onChange={e => setSalesman(e.target.value)}>
                        <option value="All">All</option>
                        {salesmen.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                </label>
                <label style={field}>Customer
                    <select value={customer} onChange={e => setCustomer(e.target.value)}>
                        <option value="All">All</option>
                        {customerNames.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </label>
                <label style={field}>Payment
                    <select value={paymentType} onChange={e => setPaymentType(e.target.value)}>
                        <option value="All">All</option>
                        <option value="full">Paid Full</option>
                        <option value="partial">Partial (Dues)</option>
                    </select>
                </label>
                <label style={field}>Min ₹ <input type="number" min="0" value={minAmount} onChange={e => setMinAmount(e.target.value)} style={{ width: 90 }} /></label>
                <label style={field}>Max ₹ <input type="number" min="0" value={maxAmount} onChange={e => setMaxAmount(e.target.value)} style={{ width: 90 }} /></label>
                <button className="action-btn" onClick={resetFilters}>Reset</button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', marginBottom: 'var(--spacing-16)' }}>
                <button className="action-btn" onClick={exportInvoicesCSV} disabled={!hasData}>Export Invoices CSV</button>
                <button className="action-btn" onClick={exportLinesCSV} disabled={!hasData}>Export Line Items CSV</button>
                <button className="action-btn" onClick={exportPDF} disabled={!hasData}>Export PDF</button>
                <button className="action-btn" onClick={exportChartsPNG} disabled={!hasData}>Download Charts (PNG)</button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)', marginBottom: 'var(--spacing-20)' }}>
                <Kpi label="Revenue" value={inr(stats.revenue)} icon="payments" />
                <Kpi label="Invoices" value={stats.invoices} icon="receipt_long" />
                <Kpi label="Avg Order Value" value={inr(stats.aov)} icon="point_of_sale" />
                <Kpi label="Items Sold" value={stats.itemsSold} icon="inventory_2" />
                <Kpi label="Discounts Given" value={inr(stats.discounts)} icon="label" />
                <Kpi label="Outstanding Dues" value={inr(stats.outstanding)} icon="account_balance_wallet" />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                <ChartCard title="Revenue Trend" canvasRef={trendRef} empty={!hasData} />
                <ChartCard title="Revenue by Salesman" canvasRef={salesmanRef} empty={!hasData} />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-16)', marginBottom: 'var(--spacing-16)' }}>
                <ChartCard title="Top Products" canvasRef={productRef} empty={!hasData} />
                <ChartCard title="Sales by Category" canvasRef={categoryRef} empty={!hasData} />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-16)', marginBottom: 'var(--spacing-20)' }}>
                <ChartCard title="Payment Status" canvasRef={paymentRef} empty={!hasData} />
                <ChartCard title="Revenue by Weekday" canvasRef={weekdayRef} empty={!hasData} />
            </div>

            {hasData && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-16)' }}>
                    <div style={{ flex: '1 1 340px', overflow: 'auto' }}>
                        <h3 style={{ margin: '0 0 var(--spacing-8)' }}>Salesman Leaderboard</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead><tr><th style={th}>Salesman</th><th style={th}>Invoices</th><th style={th}>Revenue</th></tr></thead>
                            <tbody>{salesmanRows.map(([n, r]) => (
                                <tr key={n}><td style={td}>{n}</td><td style={td}>{r.invoices}</td><td style={td}>{inr(r.revenue)}</td></tr>
                            ))}</tbody>
                        </table>
                    </div>
                    <div style={{ flex: '1 1 340px', overflow: 'auto' }}>
                        <h3 style={{ margin: '0 0 var(--spacing-8)' }}>Top Products</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead><tr><th style={th}>Product</th><th style={th}>Qty</th><th style={th}>Revenue</th></tr></thead>
                            <tbody>{topProducts.map(([n, p]) => (
                                <tr key={n}><td style={td}>{n}</td><td style={td}>{p.qty}</td><td style={td}>{inr(p.revenue)}</td></tr>
                            ))}</tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
