'use client';

const legendItems = [
    { color: '#F59E0B', label: 'Noise' },
    { color: '#EF4444', label: 'Construction' },
    { color: '#8B5CF6', label: 'Safety Concern' },
    { color: '#6B7280', label: 'Poor Lighting' },
    { color: '#3B82F6', label: 'Other' },
];

export default function Legend() {
    return (
        <div className="absolute bottom-16 left-4 bg-white rounded-lg shadow-lg p-3 z-40">
            <h4 className="text-xs font-semibold text-gray-700 mb-2">Hotspot Types</h4>
            <div className="space-y-1.5">
                {legendItems.map((item) => (
                    <div key={item.label} className="flex items-center text-xs">
                        <div
                            className="w-4 h-4 rounded-full mr-2 opacity-60"
                            style={{ backgroundColor: item.color }}
                        />
                        <span className="text-gray-600">{item.label}</span>
                    </div>
                ))}
            </div>

            <div className="border-t border-gray-200 mt-2 pt-2">
                <h4 className="text-xs font-semibold text-gray-700 mb-1">Severity</h4>
                <div className="flex items-center">
                    <div className="w-16 h-2 rounded-full bg-gradient-to-r from-yellow-200 via-orange-300 to-red-500"></div>
                    <span className="text-xs text-gray-500 ml-2">Low → High</span>
                </div>
            </div>
        </div>
    );
}
