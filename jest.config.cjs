
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],

  rootDir: 'src',

  testRegex: '.*\\.spec\\.ts$',

  transform: {
    '^.+\\.ts$': 'ts-jest',
  },

  collectCoverageFrom: [
    '**/*.ts',
    '!**/*.spec.ts',
    '!generated/**',
    '!**/*.module.ts',
    '!**/*.dto.ts',
    '!main.ts',
  ],

  coverageDirectory: '../coverage',

  testEnvironment: 'node',

  clearMocks: true,
};
