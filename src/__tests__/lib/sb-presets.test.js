import { SBPresets } from '../../lib/sb-presets';

describe('SBPresets', () => {
  it('is an array with exactly 12 entries', () => {
    expect(Array.isArray(SBPresets)).toBe(true);
    expect(SBPresets.length).toBe(12);
  });

  it('every preset has unique id, name, desc, and a build() function', () => {
    const ids = new Set();
    for (const p of SBPresets) {
      expect(typeof p.id).toBe('string');
      expect(p.id.length).toBeGreaterThan(0);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(typeof p.name).toBe('string');
      expect(typeof p.desc).toBe('string');
      expect(typeof p.build).toBe('function');
    }
  });

  it('contains the felix-default preset (the initial preset)', () => {
    const felix = SBPresets.find((p) => p.id === 'felix-default');
    expect(felix).toBeDefined();
    expect(felix.name).toMatch(/Felix/i);
  });

  it.each(SBPresets.map((p) => [p.id, p]))(
    'preset %s build() returns a sane state shape',
    (_id, preset) => {
      const s = preset.build();
      expect(s).toBeTypeOf('object');
      expect(s.bar).toBeTypeOf('object');
      expect(s.bar.height).toBeGreaterThan(0);
      expect(s.defaults).toBeTypeOf('object');
      expect(Array.isArray(s.items)).toBe(true);
    }
  );
});
