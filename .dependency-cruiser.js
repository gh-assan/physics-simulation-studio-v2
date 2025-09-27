module.exports = {
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    progress: { type: 'cli-feedback' }
  },
  forbidden: [
    { name: 'no-circular', from: {}, to: { circular: true } },
    { name: 'no-core-to-plugins', from: { path: '^src/core' }, to: { path: '^src/plugins' } }
  ]
};
