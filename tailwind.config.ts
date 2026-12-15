import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0C0C0D",
        surface: "#141416",
        surfaceElevated: "#1C1C20",
        acid: "#C8FF00",
        coral: "#FF4D4D",
        amberWarn: "#FFB800",
        ink: "#FAFAFA",
        muted: "#9A9AA3",
        wire: "#2B2B31",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        brutal: "4px 4px 0px #C8FF00",
        "brutal-coral": "4px 4px 0px #FF4D4D",
        "brutal-dark": "4px 4px 0px #2B2B31",
        "brutal-sm": "2px 2px 0px #C8FF00",
      },
    },
  },
  plugins: [],
};

export default config;
