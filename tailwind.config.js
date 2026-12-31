/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        // v2 (Kwaku): dark/light theme. These colours read CSS variables (src/index.css) so html.light can swap them.
        ink: "rgb(var(--ink) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        surface2: "rgb(var(--surface-2-rgb) / <alpha-value>)",
        gold: "rgb(var(--gold-rgb) / <alpha-value>)",
        blood: "rgb(var(--blood-rgb) / <alpha-value>)",
        kgreen: "rgb(var(--kgreen-rgb) / <alpha-value>)",
        zinc: { 50: "rgb(var(--zinc-50) / <alpha-value>)", 100: "rgb(var(--zinc-100) / <alpha-value>)", 200: "rgb(var(--zinc-200) / <alpha-value>)", 300: "rgb(var(--zinc-300) / <alpha-value>)", 400: "rgb(var(--zinc-400) / <alpha-value>)", 500: "rgb(var(--zinc-500) / <alpha-value>)", 600: "rgb(var(--zinc-600) / <alpha-value>)", 700: "rgb(var(--zinc-700) / <alpha-value>)", 800: "rgb(var(--zinc-800) / <alpha-value>)", 900: "rgb(var(--zinc-900) / <alpha-value>)", 950: "rgb(var(--zinc-950) / <alpha-value>)" },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
    },
  },
  plugins: [],
};
