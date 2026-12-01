import { hashPin } from '../core/userAuth';
import { HINIGARAN_BARANGAYS } from '../core/userTypes';

describe('BuliganAI User Authentication & Offline Registration Tests', () => {
  it('hashes 4-digit PIN deterministically', () => {
    const hash1 = hashPin('1234');
    const hash2 = hashPin('1234');
    const hash3 = hashPin('5678');

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
  });

  it('contains verified list of 20 Hinigaran barangays', () => {
    expect(HINIGARAN_BARANGAYS).toContain('Poblacion 1');
    expect(HINIGARAN_BARANGAYS).toContain('Poblacion 2');
    expect(HINIGARAN_BARANGAYS).toContain('Tagda');
    expect(HINIGARAN_BARANGAYS).toContain('Gargato');
    expect(HINIGARAN_BARANGAYS).toContain('Miranda');
    expect(HINIGARAN_BARANGAYS.length).toBe(20);
  });
});
