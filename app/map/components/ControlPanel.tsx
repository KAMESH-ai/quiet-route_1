'use client';

interface ControlPanelProps {
    startPoint: { lat: number; lng: number } | null;
    endPoint: { lat: number; lng: number } | null;
    mode: 'fastest' | 'quietest';
    sensitivity: number;
    clickMode: 'start' | 'end' | 'report';
    loading: boolean;
    onModeChange: (mode: 'fastest' | 'quietest') => void;
    onSensitivityChange: (value: number) => void;
    onSwap: () => void;
    onClear: () => void;
    onComputeRoute: () => void;
    onReportClick: () => void;
}

export default function ControlPanel({
    startPoint,
    endPoint,
    mode,
    sensitivity,
    loading,
    onModeChange,
    onSensitivityChange,
    onSwap,
    onClear,
    onComputeRoute,
    onReportClick,
}: ControlPanelProps) {
    return (
        <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-4 z-40 w-80">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <span className="mr-2">🗺️</span>
                QuietRoute
            </h2>

            {/* Points display */}
            <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm">
                    <span className="w-3 h-3 rounded-full bg-green-500 mr-2"></span>
                    <span className="text-gray-600">Start:</span>
                    <span className="ml-2 text-gray-900 truncate">
                        {startPoint
                            ? `${startPoint.lat.toFixed(4)}, ${startPoint.lng.toFixed(4)}`
                            : 'Click map to set'}
                    </span>
                </div>
                <div className="flex items-center text-sm">
                    <span className="w-3 h-3 rounded-full bg-red-500 mr-2"></span>
                    <span className="text-gray-600">End:</span>
                    <span className="ml-2 text-gray-900 truncate">
                        {endPoint
                            ? `${endPoint.lat.toFixed(4)}, ${endPoint.lng.toFixed(4)}`
                            : 'Click map to set'}
                    </span>
                </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 mb-4">
                <button
                    onClick={onSwap}
                    disabled={!startPoint || !endPoint}
                    className="flex-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    ⇄ Swap
                </button>
                <button
                    onClick={onClear}
                    disabled={!startPoint && !endPoint}
                    className="flex-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    ✕ Clear
                </button>
            </div>

            {/* Mode toggle */}
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Route Mode</label>
                <div className="flex rounded-lg overflow-hidden border border-gray-200">
                    <button
                        onClick={() => onModeChange('fastest')}
                        className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${mode === 'fastest'
                                ? 'bg-gray-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                    >
                        🚀 Fastest
                    </button>
                    <button
                        onClick={() => onModeChange('quietest')}
                        className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${mode === 'quietest'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                    >
                        🧘 Quietest
                    </button>
                </div>
            </div>

            {/* Sensitivity slider */}
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sensitivity: {sensitivity.toFixed(1)}
                    <span className="text-gray-400 text-xs ml-2">
                        ({sensitivity < 0.3 ? 'Low' : sensitivity < 0.7 ? 'Medium' : 'High'})
                    </span>
                </label>
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={sensitivity}
                    onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>Speed priority</span>
                    <span>Quiet priority</span>
                </div>
            </div>

            {/* Compute route button */}
            <button
                onClick={onComputeRoute}
                disabled={!startPoint || !endPoint || loading}
                className="w-full py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
                {loading ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Computing...
                    </>
                ) : (
                    'Compute Route'
                )}
            </button>

            {/* Divider */}
            <div className="border-t border-gray-200 my-4"></div>

            {/* Report button */}
            <button
                onClick={onReportClick}
                className="w-full py-2 bg-purple-100 text-purple-700 font-medium rounded-lg hover:bg-purple-200 flex items-center justify-center"
            >
                <span className="mr-2">⚠️</span>
                Report a Hotspot
            </button>
        </div>
    );
}
