module.exports = {
  content: ['./edition.js'],
  prefix: 'tw-',
  corePlugins: { preflight: false },
  theme: { extend: {
    colors: { surface:'var(--ed-paper)', ink:'var(--ed-ink)', accent:'var(--ed-accent)' },
    borderRadius: { control:'var(--ed-radius)' }
  } }
};
