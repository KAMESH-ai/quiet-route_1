import dynamic from 'next/dynamic';

// Dynamically import map component to prevent SSR issues with Leaflet
const MapClient = dynamic(() => import('./MapClient'), {
    ssr: false,
    loading: () => (
        <div className="w-full h-screen flex items-center justify-center bg-gray-100">
            <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading map...</p>
            </div>
        </div>
    ),
});

export default function MapPage() {
    return <MapClient />;
}
