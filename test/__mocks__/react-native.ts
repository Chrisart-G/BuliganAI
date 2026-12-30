export const NativeModules: Record<string, unknown> = {};
export const Platform = { OS: 'android' };
export const PermissionsAndroid = {
  PERMISSIONS: { RECORD_AUDIO: 'android.permission.RECORD_AUDIO' },
  RESULTS: { GRANTED: 'granted', DENIED: 'denied' },
  request: jest.fn(async () => 'granted'),
};
export const AppState = {
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
};
