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

  it('contains official PSA list of 24 Hinigaran barangays', () => {
    expect(HINIGARAN_BARANGAYS).toContain('Barangay I (Pob.)');
    expect(HINIGARAN_BARANGAYS).toContain('Barangay II (Pob.)');
    expect(HINIGARAN_BARANGAYS).toContain('Barangay III (Pob.)');
    expect(HINIGARAN_BARANGAYS).toContain('Barangay IV (Pob.)');
    expect(HINIGARAN_BARANGAYS).toContain('Baga-as');
    expect(HINIGARAN_BARANGAYS).toContain('Camba-og');
    expect(HINIGARAN_BARANGAYS).toContain('Narauis');
    expect(HINIGARAN_BARANGAYS).toContain('Pilar');
    expect(HINIGARAN_BARANGAYS).toContain('Tagda');
    expect(HINIGARAN_BARANGAYS).toContain('Gargato');
    expect(HINIGARAN_BARANGAYS).toContain('Miranda');
    expect(HINIGARAN_BARANGAYS.length).toBe(24);
  });
});
