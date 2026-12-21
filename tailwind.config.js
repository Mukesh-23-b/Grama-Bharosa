export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        [
          'background',
          'foreground',
          'primary',
          'sand',
          'heritage',
          'brass',
        ].map((name) => [name, 'hsl(var(--' + name + ') / <alpha-value>)']),
      ),
      borderRadius: { xl: 'var(--radius)' },
    },
  },
  plugins: [],
}
