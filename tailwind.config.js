/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // CREDENCE brand palette — exact hex values from the brand kit
        navy: {
          DEFAULT: '#13243A', // Primary Dark — header, headings, dark sections
          deep: '#1E4265',    // Primary — main buttons, links
          slate: '#526B85',   // Secondary — secondary actions
        },
        ivory: '#F7F5F0',     // Background — main app background
        surface: '#FFFFFF',   // Surface — cards/forms
        rose: '#C98282',      // Warm Accent — highlights/illustrations
        teal: '#3E766B',      // Teal Accent — financial-positive elements
        success: '#287A55',   // Approved/completed
        warning: '#B7791F',   // Pending
        error: '#B64B52',     // Rejected/errors
        ink: '#17202A',       // Primary text
        muted: '#657386',     // Secondary text
        border: '#E3E7EB',    // Inputs/cards
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'], // Headings & numbers
        body: ['"DM Sans"', 'sans-serif'],           // Body text
      },
      borderRadius: {
        card: '1rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(19, 36, 58, 0.04), 0 4px 16px rgba(19, 36, 58, 0.06)',
        cardHover: '0 2px 4px rgba(19, 36, 58, 0.06), 0 8px 24px rgba(19, 36, 58, 0.08)',
      },
    },
  },
  plugins: [],
};
