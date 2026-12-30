export const ExpoSpeechRecognitionModule = {
  isRecognitionAvailable: jest.fn(() => false),
  supportsOnDeviceRecognition: jest.fn(() => false),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  getSupportedLocales: jest.fn(async () => ({ locales: [], installedLocales: [] })),
  androidTriggerOfflineModelDownload: jest.fn(async () => ({ status: 'opened_dialog', message: 'mock' })),
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
};
