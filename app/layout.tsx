import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-inter',
});

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://quietroute.vercel.app'),
    title: 'QuietRoute — Sensory-Safe Navigation',
    description: 'Navigate with peace of mind. Find routes that prioritize sensory comfort over speed. Avoid noise, construction, and crowded areas.',
    keywords: ['navigation', 'sensory safe', 'quiet routes', 'anxiety', 'autism friendly', 'accessible navigation'],
    authors: [{ name: 'QuietRoute Team' }],
    manifest: '/manifest.json',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'default',
        title: 'QuietRoute',
    },
    openGraph: {
        title: 'QuietRoute — Sensory-Safe Navigation',
        description: 'Find routes that prioritize sensory comfort over speed.',
        type: 'website',
        siteName: 'QuietRoute',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'QuietRoute — Sensory-Safe Navigation',
        description: 'Find routes that prioritize sensory comfort over speed.',
    },
    robots: {
        index: true,
        follow: true,
    },
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#0d9488' },
        { media: '(prefers-color-scheme: dark)', color: '#14b8a6' },
    ],
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className={inter.variable} suppressHydrationWarning>
            <head>
                <link
                    rel="stylesheet"
                    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
                    integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
                    crossOrigin=""
                />
                <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-status-bar-style" content="default" />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            // Register service worker
                            if ('serviceWorker' in navigator) {
                                window.addEventListener('load', function() {
                                    navigator.serviceWorker.register('/sw.js')
                                        .then(function(registration) {
                                            console.log('SW registered:', registration.scope);
                                        })
                                        .catch(function(error) {
                                            console.log('SW registration failed:', error);
                                        });
                                });
                            }
                            // Theme initialization - runs immediately to prevent flash
                            (function() {
                                var theme = localStorage.getItem('theme');
                                var isDark = theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
                                document.documentElement.classList.remove('light', 'dark');
                                document.documentElement.classList.add(isDark ? 'dark' : 'light');
                            })();
                        `,
                    }}
                />
            </head>
            <body className={`${inter.className} antialiased`}>{children}</body>
        </html>
    );
}
