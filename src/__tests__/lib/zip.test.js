import { buildZip } from '../../lib/zip';

function readU32LE(bytes, off) {
  return (
    (bytes[off]) |
    (bytes[off + 1] << 8) |
    (bytes[off + 2] << 16) |
    (bytes[off + 3] << 24)
  ) >>> 0;
}
function readU16LE(bytes, off) {
  return (bytes[off] | (bytes[off + 1] << 8)) & 0xffff;
}

function findEocd(bytes) {
  // EOCD signature 0x06054b50 must be in last 22+commentLen bytes; we have no
  // comment, so it sits exactly at length-22 from the end.
  const start = bytes.length - 22;
  return readU32LE(bytes, start) === 0x06054b50 ? start : -1;
}

describe('buildZip', () => {
  it('returns a Uint8Array', async () => {
    const out = await buildZip('rc content', { 'plugin.sh': '#!/bin/bash\necho hi' });
    expect(out).toBeInstanceOf(Uint8Array);
    expect(out.length).toBeGreaterThan(0);
  });

  it('starts with the PKZIP local file header signature', async () => {
    const out = await buildZip('rc content', { 'plugin.sh': '#!/bin/bash\necho hi' });
    expect(readU32LE(out, 0)).toBe(0x04034b50);
  });

  it('ends with an EOCD record whose entry count matches inputs', async () => {
    const plugins = { 'a.sh': '#!/bin/bash', 'b.sh': '#!/bin/bash' };
    const out = await buildZip('rc', plugins);
    const eocd = findEocd(out);
    expect(eocd).not.toBe(-1);
    const totalEntries = readU16LE(out, eocd + 10);
    // 1 rc + 2 plugins
    expect(totalEntries).toBe(3);
  });

  it('produces a valid zip with exactly one entry when plugins is empty', async () => {
    const out = await buildZip('just rc', {});
    const eocd = findEocd(out);
    expect(eocd).not.toBe(-1);
    expect(readU16LE(out, eocd + 10)).toBe(1);
  });
});
