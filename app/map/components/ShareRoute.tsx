'use client';

import { useState } from 'react';

interface ShareRouteProps {
    startPoint: { lat: number; lng: number } | null;
    endPoint: { lat: number; lng: number } | null;
    mode: 'fastest' | 'quietest';
    transportMode: 'car' | 'bike' | 'walking';
    sensitivity: number;
    isOpen: boolean;
    onClose: () => void;
}

export default function ShareRoute({
    startPoint,
    endPoint,
    mode,
    transportMode,
    sensitivity,
    isOpen,
    onClose,
}: ShareRouteProps) {
    const [copied, setCopied] = useState(false);
    const [showQR, setShowQR] = useState(false);

    if (!isOpen) return null;

    // Generate shareable URL
    const generateShareUrl = (): string => {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
        const params = new URLSearchParams();

        if (startPoint) {
            params.set('slat', startPoint.lat.toFixed(6));
            params.set('slng', startPoint.lng.toFixed(6));
        }
        if (endPoint) {
            params.set('elat', endPoint.lat.toFixed(6));
            params.set('elng', endPoint.lng.toFixed(6));
        }
        params.set('mode', mode);
        params.set('transport', transportMode);
        params.set('sensitivity', sensitivity.toString());

        return `${baseUrl}/map?${params.toString()}`;
    };

    const shareUrl = generateShareUrl();

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
        }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'QuietRoute - My Route',
                    text: 'Check out this sensory-safe route I found!',
                    url: shareUrl,
                });
            } catch (err) {
                if ((err as Error).name !== 'AbortError') {
                    console.error('Failed to share:', err);
                }
            }
        }
    };

    const handleExportGPX = () => {
        if (!startPoint || !endPoint) return;

        const gpxContent = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="QuietRoute">
  <wpt lat="${startPoint.lat}" lon="${startPoint.lng}">
    <name>Start</name>
  </wpt>
  <wpt lat="${endPoint.lat}" lon="${endPoint.lng}">
    <name>End</name>
  </wpt>
</gpx>`;

        const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'quietroute.gpx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Generate QR code URL using a free service
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}`;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content max-w-md" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Share Route</h2>
                            <p className="text-xs text-[var(--color-text-tertiary)]">Send this route to others</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon w-8 h-8">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Route Summary */}
                {startPoint && endPoint && (
                    <div className="p-4 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] mb-4">
                        <div className="flex items-center gap-2 text-sm">
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="text-[var(--color-text-secondary)]">
                                {startPoint.lat.toFixed(4)}, {startPoint.lng.toFixed(4)}
                            </span>
                        </div>
                        <div className="w-0.5 h-4 bg-[var(--color-border)] ml-[3px] my-1" />
                        <div className="flex items-center gap-2 text-sm">
                            <div className="w-2 h-2 rounded-full bg-rose-500" />
                            <span className="text-[var(--color-text-secondary)]">
                                {endPoint.lat.toFixed(4)}, {endPoint.lng.toFixed(4)}
                            </span>
                        </div>
                    </div>
                )}

                {/* Share URL */}
                <div className="mb-4">
                    <label className="text-xs font-medium text-[var(--color-text-tertiary)] uppercase tracking-wide mb-2 block">
                        Share Link
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={shareUrl}
                            readOnly
                            className="input flex-1 text-sm"
                        />
                        <button onClick={handleCopy} className="btn-secondary">
                            {copied ? (
                                <>
                                    <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* QR Code */}
                <div className="mb-4">
                    <button
                        onClick={() => setShowQR(!showQR)}
                        className="w-full btn-ghost justify-between"
                    >
                        <span className="flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                            </svg>
                            Show QR Code
                        </span>
                        <svg className={`w-4 h-4 transition-transform ${showQR ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                    {showQR && (
                        <div className="mt-3 flex justify-center p-4 bg-white rounded-lg">
                            <img src={qrCodeUrl} alt="QR Code" className="w-48 h-48" />
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                    {'share' in navigator && (
                        <button onClick={handleShare} className="btn-primary">
                            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                            </svg>
                            Share
                        </button>
                    )}
                    <button onClick={handleExportGPX} className="btn-secondary">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Export GPX
                    </button>
                </div>
            </div>
        </div>
    );
}
