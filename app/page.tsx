'use client';

import Link from 'next/link';
import { useTheme } from '@/lib/hooks/useTheme';

export default function Home() {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <main className="min-h-screen bg-[var(--color-bg)]">
            {/* Theme Toggle - Fixed Position */}
            <div className="fixed top-4 right-4 z-50">
                <button
                    onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                    className="w-11 h-11 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-lg flex items-center justify-center hover:border-[var(--color-accent)] hover:shadow-xl transition-all duration-200 group"
                    aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
                >
                    {resolvedTheme === 'dark' ? (
                        <svg className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5 text-slate-700 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                        </svg>
                    )}
                </button>
            </div>

            {/* Hero Section */}
            <div className="relative overflow-hidden">
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-teal-950/30 dark:via-[var(--color-bg)] dark:to-emerald-950/20" />
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-teal-100/40 dark:from-teal-900/20 to-transparent rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-emerald-100/30 dark:from-emerald-900/15 to-transparent rounded-full blur-3xl" />

                <div className="relative max-w-5xl mx-auto px-6 py-24">
                    {/* Badge */}
                    <div className="flex justify-center mb-8">
                        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-secondary)] shadow-sm">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            Sensory-safe navigation for everyone
                        </span>
                    </div>

                    {/* Headline */}
                    <div className="text-center mb-8">
                        <h1 className="text-5xl md:text-6xl font-bold text-[var(--color-text-primary)] tracking-tight mb-6">
                            Navigate with
                            <span className="block text-[var(--color-accent)]">peace of mind</span>
                        </h1>
                        <p className="text-lg md:text-xl text-[var(--color-text-secondary)] max-w-2xl mx-auto leading-relaxed">
                            Find routes that prioritize your sensory comfort over speed.
                            Avoid noise, construction, and crowded areas.
                        </p>
                    </div>

                    {/* CTA */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
                        <Link
                            href="/map"
                            className="btn-primary px-8 py-4 text-base"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                            Open Map
                        </Link>
                        <a
                            href="#features"
                            className="btn-secondary px-8 py-4 text-base"
                        >
                            Learn more
                        </a>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
                        {[
                            { value: '100%', label: 'Privacy focused' },
                            { value: '5+', label: 'Stress factors' },
                            { value: '∞', label: 'Routes computed' },
                        ].map((stat) => (
                            <div key={stat.label} className="text-center">
                                <div className="text-2xl md:text-3xl font-bold text-[var(--color-text-primary)]">{stat.value}</div>
                                <div className="text-xs text-[var(--color-text-tertiary)] uppercase tracking-wide mt-1">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Features Section */}
            <section id="features" className="py-24 px-6">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-4">
                            Designed for your comfort
                        </h2>
                        <p className="text-[var(--color-text-secondary)] max-w-xl mx-auto">
                            Every feature is crafted to help you navigate with less stress and more confidence.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {[
                            {
                                icon: (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                ),
                                title: 'Avoid Stress Zones',
                                description: 'Routes automatically bypass construction, loud areas, and other sensory triggers.',
                                color: 'emerald',
                            },
                            {
                                icon: (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                    </svg>
                                ),
                                title: 'Personalized Routing',
                                description: 'Adjust sensitivity to match your comfort level. Find the right balance for you.',
                                color: 'teal',
                            },
                            {
                                icon: (
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                ),
                                title: 'Community Powered',
                                description: 'Report stressful areas to help others. Together we build safer routes.',
                                color: 'violet',
                            },
                        ].map((feature) => (
                            <div
                                key={feature.title}
                                className="group p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:shadow-lg transition-all duration-300"
                            >
                                <div className={`w-12 h-12 rounded-xl bg-${feature.color}-100 dark:bg-${feature.color}-900/30 flex items-center justify-center mb-4 text-${feature.color}-600 dark:text-${feature.color}-400 group-hover:scale-110 transition-transform duration-300`}>
                                    {feature.icon}
                                </div>
                                <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
                                    {feature.title}
                                </h3>
                                <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                                    {feature.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Who it's for Section */}
            <section className="py-24 px-6 bg-gradient-to-b from-transparent to-teal-50/50 dark:to-teal-950/20">
                <div className="max-w-3xl mx-auto text-center">
                    <h2 className="text-3xl font-bold text-[var(--color-text-primary)] mb-6">
                        Built for those who need it most
                    </h2>
                    <p className="text-[var(--color-text-secondary)] leading-relaxed mb-8">
                        QuietRoute is designed for individuals with anxiety, autism, PTSD, or anyone who
                        prefers calmer routes. Whether you&apos;re avoiding construction noise, busy intersections,
                        or poorly lit areas — we help you get where you&apos;re going with less stress.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                        {['Anxiety', 'Autism', 'PTSD', 'Sensory sensitivity', 'Stress management'].map((tag) => (
                            <span
                                key={tag}
                                className="px-4 py-2 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] text-sm text-[var(--color-text-secondary)]"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-8 px-6 border-t border-[var(--color-border)]">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                        </div>
                        <span className="font-semibold text-[var(--color-text-primary)]">QuietRoute</span>
                    </div>
                    <p className="text-xs text-[var(--color-text-tertiary)]">
                        Built with 💚 for Tamil Nadu & Puducherry
                    </p>
                </div>
            </footer>
        </main>
    );
}
