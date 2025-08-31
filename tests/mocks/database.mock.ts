import { Pool } from 'pg';

export const mockPool = {
  connect: jest.fn(),
  query: jest.fn(),
  end: jest.fn(),
};

export const mockClient = {
  query: jest.fn(),
  release: jest.fn(),
};

// Mock del pool de base de datos
export const createMockDatabasePool = () => {
  mockPool.connect.mockResolvedValue(mockClient);
  return mockPool;
};

// Reset de mocks entre tests
export const resetDatabaseMocks = () => {
  jest.clearAllMocks();
  mockClient.query.mockResolvedValue({ rows: [], rowCount: 0 });
};

// Helper para simular transacciones
export const mockTransaction = () => {
  const beginMock = jest.fn().mockResolvedValue(undefined);
  const commitMock = jest.fn().mockResolvedValue(undefined);
  const rollbackMock = jest.fn().mockResolvedValue(undefined);
  
  mockClient.query
    .mockImplementation((sql: string) => {
      if (sql === 'BEGIN') return beginMock();
      if (sql === 'COMMIT') return commitMock();
      if (sql === 'ROLLBACK') return rollbackMock();
      return { rows: [], rowCount: 0 };
    });
    
  return { beginMock, commitMock, rollbackMock };
};
