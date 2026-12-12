import Icon from '../components/Icon';
import React, { useState, useMemo } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const csvCell = (v) => {
    let s = String(v ?? '');
    // Neutralise spreadsheet formula injection from user-entered text.
    if (/^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default function CustomersTab({ customers, setCustomers }) {
    const [search, setSearch] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [sortBy, setSortBy] = useState('newest');

    const sortedCustomers = useMemo(() => {
        const q = search.trim().toLowerCase();
        const from = dateFrom ? new Date(`${dateFrom}T00:00:00`) : null;
        const to = dateTo ? new Date(`${dateTo}T23:59:59.999`) : null;
        const list = customers.filter(c => {
            if (q && !(String(c.name || '').toLowerCase().includes(q) || String(c.phone || '').includes(q))) return false;
            const d = new Date(c.joinDate);
            if (from && d < from) return false;
            if (to && d > to) return false;
            return true;
        });
        const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''));
        if (sortBy === 'oldest') return list.sort((a, b) => new Date(a.joinDate) - new Date(b.joinDate));
        if (sortBy === 'name-asc') return list.sort(byName);
        if (sortBy === 'name-desc') return list.sort((a, b) => byName(b, a));
        return list.sort((a, b) => new Date(b.joinDate) - new Date(a.joinDate));
    }, [customers, search, dateFrom, dateTo, sortBy]);

    const filtersActive = search || dateFrom || dateTo || sortBy !== 'newest';
    const resetFilters = () => { setSearch(''); setDateFrom(''); setDateTo(''); setSortBy('newest'); };
    const stamp = new Date().toISOString().slice(0, 10);

    const exportCSV = () => {
        const rows = [['Name', 'Phone', 'Join Date'], ...sortedCustomers.map(c => [c.name, c.phone, new Date(c.joinDate).toLocaleDateString('en-IN')])];
        const blob = new Blob([rows.map(r => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `customers_${stamp}.csv`; a.click();
        URL.revokeObjectURL(url);
    };

    const exportPDF = () => {
        const doc = new jsPDF();
        doc.text('Customer Contacts', 14, 14);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Phone', 'Join Date']],
            body: sortedCustomers.map(c => [c.name, c.phone, new Date(c.joinDate).toLocaleDateString('en-IN')]),
        });
        doc.save(`customers_${stamp}.pdf`);
    };

    return (
        <div className="card">
            <h2 style={{ marginTop: 0, marginBottom: 'var(--spacing-16)' }}>Customer Contacts</h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)', alignItems: 'flex-end', marginBottom: 'var(--spacing-16)' }}>
                <input type="search" placeholder="Search name or phone" value={search} onChange={e => setSearch(e.target.value)} style={{ minWidth: 200 }} />
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' }}>Joined from
                    <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 'var(--text-sm)', color: 'var(--on-surface-variant)' }}>Joined to
                    <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </label>
                <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name-asc">Name A–Z</option>
                    <option value="name-desc">Name Z–A</option>
                </select>
                {filtersActive && <button className="action-btn" onClick={resetFilters}>Reset</button>}
                <button className="action-btn" onClick={exportCSV} disabled={sortedCustomers.length === 0}>Export CSV</button>
                <button className="action-btn" onClick={exportPDF} disabled={sortedCustomers.length === 0}>Export PDF</button>
            </div>

            {sortedCustomers.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--on-surface-variant)', padding: 'var(--spacing-32)' }}>
                    <p>{customers.length === 0 ? 'No customers yet. Add customer details while creating an invoice.' : 'No customers match the current filters.'}</p>
                </div>
            ) : (
                <div style={{ overflow: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', color: 'var(--on-surface)' }}>
                        <thead>
                            <tr style={{ backgroundColor: 'var(--primary-container)' }}>
                                <th style={{ padding: 'var(--spacing-12) var(--spacing-16)', textAlign: 'left', fontWeight: '600', color: 'var(--on-primary-container)', borderBottom: '1px solid var(--outline-variant)' }}>Customer Name</th>
                                <th style={{ padding: 'var(--spacing-12) var(--spacing-16)', textAlign: 'left', fontWeight: '600', color: 'var(--on-primary-container)', borderBottom: '1px solid var(--outline-variant)' }}>Phone Number</th>
                                <th style={{ padding: 'var(--spacing-12) var(--spacing-16)', textAlign: 'left', fontWeight: '600', color: 'var(--on-primary-container)', borderBottom: '1px solid var(--outline-variant)' }}>Join Date</th>
                                <th style={{ padding: 'var(--spacing-12) var(--spacing-16)', textAlign: 'center', fontWeight: '600', color: 'var(--on-primary-container)', borderBottom: '1px solid var(--outline-variant)' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedCustomers.map((customer) => (
                                <tr key={customer.id} style={{ borderBottom: '1px solid var(--outline-variant)' }}>
                                    <td style={{ padding: 'var(--spacing-12) var(--spacing-16)', color: 'var(--on-surface)' }}>{customer.name}</td>
                                    <td style={{ padding: 'var(--spacing-12) var(--spacing-16)', color: 'var(--on-surface)', fontFamily: 'var(--font-mono)' }}>{customer.phone}</td>
                                    <td style={{ padding: 'var(--spacing-12) var(--spacing-16)', color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>{new Date(customer.joinDate).toLocaleDateString('en-IN')}</td>
                                    <td style={{ padding: 'var(--spacing-12) var(--spacing-16)', textAlign: 'center' }}>
                                        <button 
                                            className="btn-sm btn-delete" 
                                            onClick={() => setCustomers(customers.filter(c => c.id !== customer.id))} 
                                            title="Delete customer"
                                        >
                                            <Icon name="delete" className="material-icons"/>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            
            <div style={{ marginTop: 'var(--spacing-20)', padding: 'var(--spacing-16)', backgroundColor: 'var(--surface-container-low)', borderRadius: 'var(--radius-md)' }}>
                <p style={{ marginTop: 0, color: 'var(--on-surface-variant)', fontSize: 'var(--text-sm)' }}>
                    <strong>{filtersActive ? 'Showing:' : 'Total Customers:'}</strong> {sortedCustomers.length}{filtersActive && ` of ${customers.length}`}
                </p>
            </div>
        </div>
    );
}