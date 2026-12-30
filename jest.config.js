module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  moduleNameMapper: {
    '^react-native$': '<rootDir>/test/__mocks__/react-native.ts',
    '^expo-sqlite$': '<rootDir>/test/__mocks__/expo-sqlite.ts',
    '^expo-file-system/legacy$': '<rootDir>/test/__mocks__/expo-file-system.ts',
    '^expo-speech$': '<rootDir>/test/__mocks__/expo-speech.ts',
    '^expo-speech-recognition$': '<rootDir>/test/__mocks__/expo-speech-recognition.ts',
    '^whisper\\.rn$': '<rootDir>/test/__mocks__/whisper-rn.ts',
    '^whisper\\.rn/realtime-transcription$': '<rootDir>/test/__mocks__/whisper-realtime.ts',
    '^whisper\\.rn/realtime-transcription/adapters/AudioPcmStreamAdapter$':
      '<rootDir>/test/__mocks__/whisper-pcm-adapter.ts',
    '^@expo/vector-icons$': '<rootDir>/test/__mocks__/expo-vector-icons.ts',
  },
};
