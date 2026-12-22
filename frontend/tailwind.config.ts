import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.tsx", "./components/**/*.tsx"],
  theme: { extend: { colors: {
    base: "#080D1A", panel: "rgba(255,255,255,0.06)", line: "rgba(255,255,255,0.12)", gold: "#D6AD60",
    muted: "#8A94A8", up: "#3FB68B", down: "#E0626B",
  } } },
} satisfies Config;
