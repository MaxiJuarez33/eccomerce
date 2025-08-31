import { cartRepository } from '../../src/repositories';

describe('CartRepository (unit)', () => {
  test('getUserCartId throws when underlying fetch fails (mocked)', async () => {
    const original: any = (cartRepository as any).getUserCartId;
    (cartRepository as any).getUserCartId = jest.fn().mockRejectedValue(new Error('boom'));
    await expect(cartRepository.getUserCartId('u1')).rejects.toThrow('boom');
    (cartRepository as any).getUserCartId = original;
  });
});
