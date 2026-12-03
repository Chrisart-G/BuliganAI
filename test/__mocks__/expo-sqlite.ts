export const openDatabaseAsync = jest.fn(async () => ({
  execAsync: jest.fn(async () => {}),
  runAsync: jest.fn(async () => ({ changes: 1, lastInsertRowId: 1 })),
  getFirstAsync: jest.fn(async () => null),
  getAllAsync: jest.fn(async () => []),
}));
