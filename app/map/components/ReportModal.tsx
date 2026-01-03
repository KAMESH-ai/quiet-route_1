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
    { id: 'noise', label: '🔊 Noise', description: 'Loud traffic, construction sounds' },
    { id: 'construction', label: '🚧 Construction', description: 'Active work zones' },
    { id: 'crime', label: '⚠️ Safety Concern', description: 'Reported incidents area' },
    { id: 'lighting', label: '🌙 Poor Lighting', description: 'Unlit or dim areas' },
    { id: 'other', label: '📍 Other', description: 'Other stressful conditions' },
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

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Report a Hotspot</h3>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Category selection */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Category
                        </label>
                        <div className="space-y-2">
                            {categories.map((cat) => (
                                <label
                                    key={cat.id}
                                    className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-colors ${category === cat.id
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300'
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
                                    <span className="text-lg mr-3">{cat.label.split(' ')[0]}</span>
                                    <div>
                                        <p className="font-medium text-gray-900">{cat.label.split(' ').slice(1).join(' ')}</p>
                                        <p className="text-xs text-gray-500">{cat.description}</p>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Severity slider */}
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Severity: {severity} / 5
                            <span className="text-gray-400 text-xs ml-2">
                                ({severity <= 2 ? 'Minor' : severity <= 3 ? 'Moderate' : 'Severe'})
                            </span>
                        </label>
                        <input
                            type="range"
                            min="1"
                            max="5"
                            step="1"
                            value={severity}
                            onChange={(e) => setSeverity(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                        <div className="flex justify-between text-xs text-gray-400 mt-1">
                            <span>1 - Minor</span>
                            <span>5 - Severe</span>
                        </div>
                    </div>

                    {/* Note input */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Note (optional)
                        </label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Add any helpful details..."
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                        />
                    </div>

                    {/* Submit button */}
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Submitting...' : 'Submit Report'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
