/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        './pages/**/*.{js,ts,jsx,tsx,mdx}',
        './components/**/*.{js,ts,jsx,tsx,mdx}',
        './app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            colors: {
                'quiet-blue': '#3B82F6',
                'quiet-green': '#10B981',
                'quiet-orange': '#F59E0B',
                'quiet-red': '#EF4444',
                'quiet-purple': '#8B5CF6',
            },
        },
    },
    plugins: [],
}
