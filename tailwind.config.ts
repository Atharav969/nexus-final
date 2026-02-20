import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#070b14",
        panel: "#0e1525",
        accent: "#6f7bf7",
        cyan: "#1de8e6"
      },
      boxShadow: {
        glow: "0 18px 45px rgba(69, 98, 255, 0.28)",
        soft: "0 12px 30px rgba(12, 16, 28, 0.35)"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" }
        }
      },
      animation: {
        float: "float 5s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;
