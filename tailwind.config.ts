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
          DEFAULT: "#0F3558",
          light: "#194E7D",
          dark: "#09223A",
        },
        tealmar: {
          DEFAULT: "#137C8B",
          light: "#E6F4F6",
        },
      },
    },
  },
  plugins: [],
};

export default config;
