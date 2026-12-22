import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.tsx", "./components/**/*.tsx"],
  theme: { extend: { colors: {
    base: "#080D1A", panel: "#101827", line: "#1F2A3D", gold: "#D6AD60",
    muted: "#8A94A8", up: "#3FB68B", down: "#E0626B",
  } } },
} satisfies Config;
