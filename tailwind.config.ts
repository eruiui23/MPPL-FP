import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: "#F7F8F7",
        hull: "#FFFFFF",
        ink: {
          DEFAULT: "#0D1F2D",
          soft: "#263B4D",
          muted: "#516270",
        },
        harbor: {
          DEFAULT: "#0E6B6E",
          tint: "#EDF7F7",
        },
        signal: {
          DEFAULT: "#C84B11",
          tint: "#FDF3EE",
        },
        rule: "#DCE1E6",
      },
    },
  },
  plugins: [],
};

export default config;
