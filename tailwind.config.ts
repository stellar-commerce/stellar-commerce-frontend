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
        // Stellar brand colors
        stellar: {
          50: "#f0f4ff",
          100: "#e0eaff",
          500: "#4b6ef5",
          600: "#3b5be8",
          700: "#2d47cc",
          900: "#1a2d8f",
        },
      },
    },
  },
  plugins: [],
};

export default config;
