/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
  safelist: [
    { pattern: /bg-(blue|red|green|yellow|orange|purple|indigo|gray)-(50|100|200|300|400|500|600|700|800|900)/ },
    { pattern: /text-(blue|red|green|yellow|orange|purple|indigo|gray)-(50|100|200|300|400|500|600|700|800|900)/ },
    { pattern: /border-(blue|red|green|yellow|orange|purple|indigo|gray)-(50|100|200|300|400|500|600|700|800|900)/ },
    { pattern: /ring-(blue|red|green|yellow|orange|purple|indigo|gray)-(50|100|200|300|400|500|600|700|800|900)/ },
  ],
}
