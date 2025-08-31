describe('Basic Jest Setup', () => {
  test('should run a basic test', () => {
    expect(1 + 1).toBe(2);
  });

  test('should have Jest globals available', () => {
    expect(typeof describe).toBe('function');
    expect(typeof test).toBe('function');
    expect(typeof expect).toBe('function');
  });

  test('should have test environment variables', () => {
    expect(process.env.NODE_ENV).toBe('test');
    expect(process.env.JWT_SECRET).toBeDefined();
  });
});
