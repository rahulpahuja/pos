import React from 'react';
import Icon from './Icon';
import { THEME_VARIANTS } from '../brand';

function Preview({ id }) {
    return (
        <div className="theme-preview" data-theme={id} aria-hidden="true">
            <div className="tp-side"><i /><i /><i /></div>
            <div className="tp-main">
                <div className="tp-top" />
                <div className="tp-card"><b /><span /></div>
                <div className="tp-btn" />
            </div>
        </div>
    );
}

export default function ThemeVariantPicker({ value, savedValue, onChange, onSave }) {
    const dirty = value !== savedValue;
    return (
        <div className="theme-picker">
            <div role="radiogroup" aria-label="Appearance" className="theme-picker-grid">
                {THEME_VARIANTS.map(v => (
                    <button key={v.id} type="button" role="radio" aria-checked={value === v.id}
                        className={`theme-option ${value === v.id ? 'selected' : ''}`} onClick={() => onChange(v.id)}>
                        <Preview id={v.id} />
                        <span className="theme-option-label">{value === v.id && <Icon name="check_circle" weight="fill" />}{v.label}</span>
                        <span className="theme-option-desc">{v.description}</span>
                    </button>
                ))}
            </div>
            <div className="theme-picker-actions">
                <button type="button" className="action-btn" style={{ width: 'auto', margin: 0 }} disabled={!dirty} onClick={onSave}>
                    <Icon name="save" /> Save appearance
                </button>
                <span className="theme-picker-status">{dirty ? 'Unsaved change: preview only' : 'Saved'}</span>
            </div>
        </div>
    );
}
