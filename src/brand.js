// Single source of truth for Mobile1x POS identity. Colours/type/spacing tokens live in src/brand.css.
export const BRAND = {
    name: 'Mobile1x POS',
    tagline: 'Inventory & Point of Sale',
    appIcon: `${import.meta.env.BASE_URL}mobile1xpos-icon.svg`,
    navIcon: 'point_of_sale',
};

// Icon sizes in px. Use <Icon size="md" /> instead of ad-hoc numbers.
export const ICON_SIZES = { sm: 16, md: 20, lg: 24, xl: 32 };

// Feature names and icons (drives sidebar; use these labels everywhere a feature is named).
export const FEATURE_SECTIONS = [
    { title: 'Sales & Checkout', items: [
        { id: 'pos', label: 'POS / Billing', icon: 'point_of_sale' },
        { id: 'grid', label: 'Product Catalog', icon: 'grid_view' },
        { id: 'modifier', label: 'Returns & Modifiers', icon: 'assignment_return' },
    ] },
    { title: 'Finance & Ledger', items: [
        { id: 'invoices', label: 'Invoices', icon: 'receipt_long' },
        { id: 'ledger', label: 'Sales Ledger', icon: 'menu_book' },
        { id: 'cashbook', label: 'Cashbook & Expenses', icon: 'account_balance_wallet' },
        { id: 'salesanalytics', label: 'Sales Analytics', icon: 'insights' },
    ] },
    { title: 'CRM & Stakeholders', items: [
        { id: 'customers', label: 'Customers', icon: 'badge' },
        { id: 'parties', label: 'Party Management', icon: 'handshake' },
        { id: 'referrers', label: 'Referrers', icon: 'group' },
    ] },
    { title: 'Operations & Setup', items: [
        { id: 'admin', label: 'Manage Inventory', icon: 'inventory_2' },
        { id: 'designer', label: 'Invoice Designer', icon: 'description' },
        { id: 'labeldesigner', label: 'Label Designer', icon: 'label' },
        { id: 'profile', label: 'Profile & Settings', icon: 'settings' },
    ] },
    { title: 'AI Tools', items: [
        { id: 'ai-image-generator', label: 'AI Image Generator', icon: 'auto_awesome' },
    ] },
];

// Selectable appearance variants (tokens live in brand.css / themes.css).
export const THEME_VARIANTS = [
    { id: 'default', label: 'Corporate Navy', description: 'Light, navy accent. Default.' },
    { id: 'teal', label: 'Teal Ledger', description: 'Light, teal accent.' },
    { id: 'midnight', label: 'Midnight', description: 'Dark, low-glare for evenings.' },
];

// Landing-page benefits. Every line maps to a shipped feature (see FEATURE_SECTIONS); keep it that way.
export const BENEFITS = [
    { icon: 'receipt_long', title: 'Bill in seconds', text: 'Scan or search products, apply discounts, take full or partial payments, and print the bill.' },
    { icon: 'inventory_2', title: 'Stock you can trust', text: 'Track colour and size variants, spot low stock, and print barcode labels.' },
    { icon: 'account_balance_wallet', title: 'Dues and cash, in one place', text: 'Party and customer credit ledger plus a cashbook for every inflow and expense.' },
    { icon: 'assignment_return', title: 'Returns without the hassle', text: 'Return items or void a bill, with refunds tracked against the invoice.' },
    { icon: 'insights', title: 'See what sells', text: 'Sales analytics by salesperson and period.' },
    { icon: 'cloud_upload', title: 'Backups you control', text: 'Export and import JSON backups, or link a local folder for auto-save.' },
];
