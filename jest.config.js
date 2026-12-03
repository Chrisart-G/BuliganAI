module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  moduleNameMapper: {
    '^expo-sqlite$': '<rootDir>/test/__mocks__/expo-sqlite.ts',
    '^expo-file-system/legacy$': '<rootDir>/test/__mocks__/expo-file-system.ts',
  },
};
