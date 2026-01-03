'use client';

import { useState } from 'react';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';

export interface SavedPlace {
    id: string;
    name: string;
    lat: number;
    lng: number;
    icon: string;
    createdAt: number;
}

interface SavedPlacesProps {
    onSelectPlace: (place: SavedPlace) => void;
    onSetAsStart: (place: SavedPlace) => void;
    onSetAsEnd: (place: SavedPlace) => void;
    currentLocation?: { lat: number; lng: number } | null;
    isOpen: boolean;
    onClose: () => void;
}

const defaultPlaces: SavedPlace[] = [
    { id: 'home', name: 'Home', lat: 0, lng: 0, icon: '🏠', createdAt: 0 },
    { id: 'work', name: 'Work', lat: 0, lng: 0, icon: '💼', createdAt: 0 },
];

const placeIcons = ['🏠', '💼', '🏫', '🏥', '🛒', '🍽️', '⛪', '🏋️', '🌳', '☕', '📍'];

export default function SavedPlaces({
    onSelectPlace,
    onSetAsStart,
    onSetAsEnd,
    currentLocation,
    isOpen,
    onClose,
}: SavedPlacesProps) {
    const [savedPlaces, setSavedPlaces] = useLocalStorage<SavedPlace[]>('quietroute-saved-places', []);
    const [isAdding, setIsAdding] = useState(false);
    const [newPlaceName, setNewPlaceName] = useState('');
    const [newPlaceIcon, setNewPlaceIcon] = useState('📍');
    const [editingId, setEditingId] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleAddPlace = () => {
        if (!newPlaceName.trim() || !currentLocation) return;

        const newPlace: SavedPlace = {
            id: `place-${Date.now()}`,
            name: newPlaceName.trim(),
            lat: currentLocation.lat,
            lng: currentLocation.lng,
            icon: newPlaceIcon,
            createdAt: Date.now(),
        };

        setSavedPlaces(prev => [...prev, newPlace]);
        setNewPlaceName('');
        setNewPlaceIcon('📍');
        setIsAdding(false);
    };

    const handleDeletePlace = (id: string) => {
        setSavedPlaces(prev => prev.filter(p => p.id !== id));
    };

    const handleUpdatePlace = (id: string, updates: Partial<SavedPlace>) => {
        setSavedPlaces(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
        setEditingId(null);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-400 to-violet-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Saved Places</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Quick access to your favorite spots</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Places List */}
                <div className="space-y-2 max-h-80 overflow-y-auto mb-4">
                    {savedPlaces.length === 0 ? (
                        <div className="text-center py-8 text-[var(--color-text-tertiary)]">
                            <span className="text-4xl mb-3 block">📍</span>
                            <p className="text-sm">No saved places yet</p>
                            <p className="text-xs mt-1">Add your favorite locations below</p>
                        </div>
                    ) : (
                        savedPlaces.map((place) => (
                            <div
                                key={place.id}
                                className="group p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-[var(--color-accent)] transition-all"
                            >
                                {editingId === place.id ? (
                                    <div className="flex items-center gap-2">
                                        <select
                                            value={place.icon}
                                            onChange={(e) => handleUpdatePlace(place.id, { icon: e.target.value })}
                                            className="input w-16 text-center"
                                        >
                                            {placeIcons.map(icon => (
                                                <option key={icon} value={icon}>{icon}</option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            value={place.name}
                                            onChange={(e) => handleUpdatePlace(place.id, { name: e.target.value })}
                                            className="input flex-1"
                                            onKeyDown={(e) => e.key === 'Enter' && setEditingId(null)}
                                        />
                                        <button onClick={() => setEditingId(null)} className="btn-icon w-8 h-8">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{place.icon}</span>
                                            <div>
                                                <p className="font-medium text-sm text-[var(--color-text-primary)]">{place.name}</p>
                                                <p className="text-xs text-[var(--color-text-tertiary)]">
                                                    {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => onSetAsStart(place)}
                                                className="btn-icon w-7 h-7 text-emerald-500"
                                                title="Set as start"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                                    <circle cx="10" cy="10" r="6" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => onSetAsEnd(place)}
                                                className="btn-icon w-7 h-7 text-rose-500"
                                                title="Set as destination"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => setEditingId(place.id)}
                                                className="btn-icon w-7 h-7"
                                                title="Edit"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => handleDeletePlace(place.id)}
                                                className="btn-icon w-7 h-7 text-rose-500"
                                                title="Delete"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Add New Place */}
                {isAdding ? (
                    <div className="p-4 rounded-lg bg-[var(--color-accent-muted)] border border-[var(--color-accent)]">
                        <div className="flex items-center gap-2 mb-3">
                            <select
                                value={newPlaceIcon}
                                onChange={(e) => setNewPlaceIcon(e.target.value)}
                                className="input w-16 text-center"
                            >
                                {placeIcons.map(icon => (
                                    <option key={icon} value={icon}>{icon}</option>
                                ))}
                            </select>
                            <input
                                type="text"
                                value={newPlaceName}
                                onChange={(e) => setNewPlaceName(e.target.value)}
                                placeholder="Place name"
                                className="input flex-1"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleAddPlace()}
                            />
                        </div>
                        {currentLocation ? (
                            <p className="text-xs text-[var(--color-text-secondary)] mb-3">
                                📍 Using start point: {currentLocation.lat.toFixed(4)}, {currentLocation.lng.toFixed(4)}
                            </p>
                        ) : (
                            <p className="text-xs text-amber-600 mb-3">
                                ⚠️ Set a start point on the map first
                            </p>
                        )}
                        <div className="flex gap-2">
                            <button onClick={() => setIsAdding(false)} className="btn-secondary flex-1">
                                Cancel
                            </button>
                            <button
                                onClick={handleAddPlace}
                                disabled={!newPlaceName.trim() || !currentLocation}
                                className="btn-primary flex-1"
                            >
                                Save Place
                            </button>
                        </div>
                    </div>
                ) : (
                    <button onClick={() => setIsAdding(true)} className="btn-secondary w-full">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Current Location
                    </button>
                )}
            </div>
        </div>
    );
}
