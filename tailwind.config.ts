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
        navy: {
          DEFAULT: "#0B2545",
          light: "#163A63",
          dark: "#071A31",
        },
        tealmar: {
          DEFAULT: "#0F766E",
          light: "#F0FDFA",
        },
        buoy: {
          DEFAULT: "#C2410C",
          light: "#FFF7ED",
        },
        canvas: "#F6F7F9",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.05), 0 1px 1px rgba(15, 23, 42, 0.03)",
      },
    },
  },
  plugins: [],
};

export default config;
