'use client';

import { useState } from 'react';

interface ReportModalProps {
    onClose: () => void;
    onSubmit: (report: {
        category: string;
        severity: number;
        note?: string;
    }) => void;
}

const categories = [
    { id: 'noise', icon: '🔊', label: 'Noise', description: 'Loud traffic, honking, construction' },
    { id: 'construction', icon: '🚧', label: 'Construction', description: 'Active work zones, machinery' },
    { id: 'crime', icon: '⚠️', label: 'Safety', description: 'Reported incidents, unsafe area' },
    { id: 'lighting', icon: '🌙', label: 'Lighting', description: 'Poorly lit or dark areas' },
    { id: 'other', icon: '📍', label: 'Other', description: 'Crowds, pollution, obstacles' },
];

export default function ReportModal({ onClose, onSubmit }: ReportModalProps) {
    const [category, setCategory] = useState('noise');
    const [severity, setSeverity] = useState(3);
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        await onSubmit({
            category,
            severity,
            note: note.trim() || undefined,
        });

        setSubmitting(false);
    };

    const severityLabels = ['', 'Minor', 'Low', 'Moderate', 'High', 'Severe'];

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">Report Hotspot</h3>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Help others avoid this area</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon w-8 h-8"
                        aria-label="Close"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Category selection */}
                    <div className="mb-5">
                        <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2.5 block">
                            Category
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {categories.map((cat) => (
                                <label
                                    key={cat.id}
                                    className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all duration-150 ${category === cat.id
                                            ? 'border-[var(--color-accent)] bg-[var(--color-accent-muted)]'
                                            : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg)]'
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="category"
                                        value={cat.id}
                                        checked={category === cat.id}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="sr-only"
                                    />
                                    <span className="text-lg">{cat.icon}</span>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-medium ${category === cat.id ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-primary)]'}`}>
                                            {cat.label}
                                        </p>
                                    </div>
                                </label>
                            ))}
                        </div>
                        <p className="text-xs text-[var(--color-text-tertiary)] mt-2">
                            {categories.find(c => c.id === category)?.description}
                        </p>
                    </div>

                    {/* Severity slider */}
                    <div className="mb-5">
                        <div className="flex justify-between items-center mb-3">
                            <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide">
                                Severity
                            </label>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${severity <= 2 ? 'bg-emerald-100 text-emerald-700' :
                                    severity <= 3 ? 'bg-amber-100 text-amber-700' :
                                        'bg-rose-100 text-rose-700'
                                }`}>
                                {severityLabels[severity]}
                            </span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="5"
                            step="1"
                            value={severity}
                            onChange={(e) => setSeverity(parseInt(e.target.value))}
                            className="slider"
                        />
                        <div className="flex justify-between text-[10px] text-[var(--color-text-tertiary)] mt-1.5">
                            <span>1 — Minor</span>
                            <span>5 — Severe</span>
                        </div>
                    </div>

                    {/* Note input */}
                    <div className="mb-6">
                        <label className="text-[11px] font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2 block">
                            Details <span className="text-[var(--color-text-tertiary)] font-normal normal-case">(optional)</span>
                        </label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="What makes this spot stressful?"
                            rows={3}
                            className="textarea"
                        />
                    </div>

                    {/* Submit buttons */}
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-secondary flex-1"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="btn-primary flex-1"
                        >
                            {submitting ? (
                                <>
                                    <span className="spinner" />
                                    Submitting...
                                </>
                            ) : (
                                'Submit Report'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
