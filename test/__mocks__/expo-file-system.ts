export const documentDirectory = '/mock-docs/';
export const getInfoAsync = jest.fn(async () => ({ exists: false, size: 0 }));
export const makeDirectoryAsync = jest.fn(async () => {});
export const deleteAsync = jest.fn(async () => {});
export const createDownloadResumable = jest.fn();
