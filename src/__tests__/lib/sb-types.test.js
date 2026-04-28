import {
  argbHexToCss,
  rgbaToArgbHex,
  cssToArgb,
  TYPES,
  generateConfig,
  parseConfig,
} from '../../lib/sb-types';

describe('argbHexToCss', () => {
  it('converts a fully opaque ARGB hex to rgba()', () => {
    expect(argbHexToCss('0xff112233')).toBe('rgba(17, 34, 51, 1.000)');
  });

  it('honours alpha component', () => {
    expect(argbHexToCss('0x80ffffff')).toMatch(/^rgba\(255, 255, 255, 0\.50[12]\)$/);
  });

  it('expands a 6-char input to opaque', () => {
    expect(argbHexToCss('112233')).toBe('rgba(17, 34, 51, 1.000)');
  });

  it('returns transparent black on falsy/non-string input', () => {
    expect(argbHexToCss(null)).toBe('rgba(0,0,0,0)');
    expect(argbHexToCss(undefined)).toBe('rgba(0,0,0,0)');
    expect(argbHexToCss(0xff112233)).toBe('rgba(0,0,0,0)');
  });

  it('returns transparent black on malformed length', () => {
    expect(argbHexToCss('0xabc')).toBe('rgba(0,0,0,0)');
  });
});

describe('rgbaToArgbHex', () => {
  it('round-trips through argbHexToCss', () => {
    const hex = rgbaToArgbHex({ r: 17, g: 34, b: 51, a: 1 });
    expect(hex).toBe('0xff112233');
    expect(argbHexToCss(hex)).toBe('rgba(17, 34, 51, 1.000)');
  });
});

describe('cssToArgb', () => {
  it('converts #rrggbb to fully opaque ARGB', () => {
    expect(cssToArgb('#112233')).toBe('0xff112233');
  });

  it('parses rgba()', () => {
    expect(cssToArgb('rgba(17, 34, 51, 1)')).toBe('0xff112233');
  });

  it('returns black fallback on garbage', () => {
    expect(cssToArgb('not a color')).toBe('0xff000000');
  });
});

describe('TYPES catalog', () => {
  it('has at least the documented kinds', () => {
    const expected = [
      'clock', 'battery', 'wifi', 'volume', 'cpu', 'memory',
      'spaces', 'front_app', 'media', 'calendar', 'custom',
      'static', 'separator',
    ];
    for (const k of expected) {
      expect(TYPES[k]).toBeDefined();
    }
  });

  it.each(Object.keys(TYPES))('TYPES.%s has label and a defaults() that returns sane shape', (kind) => {
    const entry = TYPES[kind];
    expect(typeof entry.label).toBe('string');
    expect(entry.label.length).toBeGreaterThan(0);
    expect(typeof entry.defaults).toBe('function');

    const d = entry.defaults();
    expect(d).toBeTypeOf('object');
    expect(typeof d.name).toBe('string');
    expect(d.name.length).toBeGreaterThan(0);
    // Every type must declare its sketchybar primitive type
    expect(typeof d.type).toBe('string');
    // Position must be one of the canonical sides
    expect(['left', 'center', 'right']).toContain(d.position);
  });
});

describe('generateConfig', () => {
  const sampleState = () => ({
    bar: {
      height: 32, position: 'top', color: '0xff000000',
      border_width: 0, corner_radius: 0, blur_radius: 0,
      margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
      sticky: true, topmost: false, shadow: false, font_smoothing: false,
      border_color: '0xff000000',
    },
    defaults: {
      icon_font: 'Hack Nerd Font:Bold:14.0',
      icon_color: '0xffffffff',
      icon_padding_left: 4, icon_padding_right: 4,
      label_font: 'Hack Nerd Font:Bold:13.0',
      label_color: '0xffffffff',
      label_padding_left: 4, label_padding_right: 4,
      padding_left: 5, padding_right: 5,
      bg_color: '0x00000000',
      bg_corner_radius: 4,
      bg_height: 24,
      bg_drawing: false,
    },
    items: [
      {
        id: 'a', kind: 'clock', name: 'clock', type: 'item',
        position: 'right', icon: '', label: '12:34',
        showLabel: true, update_freq: 10,
        script: '#!/bin/bash\necho hi\n',
      },
      {
        id: 'b', kind: 'front_app', name: 'front_app', type: 'item',
        position: 'left', icon: '', label: 'Finder',
        showLabel: true, subscribe: ['front_app_switched'],
      },
    ],
  });

  it('returns { rc, plugins } shape', () => {
    const out = generateConfig(sampleState());
    expect(typeof out.rc).toBe('string');
    expect(typeof out.plugins).toBe('object');
  });

  it('starts with the bash shebang and a sketchybar --bar invocation', () => {
    const { rc } = generateConfig(sampleState());
    expect(rc.startsWith('#!/bin/bash')).toBe(true);
    expect(rc).toContain('sketchybar --bar');
  });

  it('emits one --add line per item', () => {
    const { rc } = generateConfig(sampleState());
    const adds = rc.match(/sketchybar --add /g) || [];
    expect(adds.length).toBe(2);
    expect(rc).toContain('sketchybar --add item clock right');
    expect(rc).toContain('sketchybar --add item front_app left');
  });

  it('emits a plugin script for items with a script', () => {
    const { plugins } = generateConfig(sampleState());
    expect(plugins['clock.sh']).toContain('echo hi');
    // front_app has no script in this test fixture
    expect(plugins['front_app.sh']).toBeUndefined();
  });

  it('handles empty items array without crashing or producing "undefined"', () => {
    const empty = { ...sampleState(), items: [] };
    const { rc, plugins } = generateConfig(empty);
    expect(rc).toContain('sketchybar --bar');
    expect(rc).not.toMatch(/undefined/);
    expect(plugins).toEqual({});
  });

  it('emits subscribe lines when an item subscribes to events', () => {
    const { rc } = generateConfig(sampleState());
    expect(rc).toContain('--subscribe front_app front_app_switched');
  });
});

describe('parseConfig', () => {
  it('round-trips a generated config back into items', () => {
    const state = {
      bar: {
        height: 32, position: 'top', color: '0xff000000',
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: false,
        border_color: '0xff000000',
      },
      defaults: {
        icon_font: 'Hack Nerd Font:Bold:14.0',
        icon_color: '0xffffffff',
        icon_padding_left: 4, icon_padding_right: 4,
        label_font: 'Hack Nerd Font:Bold:13.0',
        label_color: '0xffffffff',
        label_padding_left: 4, label_padding_right: 4,
        padding_left: 5, padding_right: 5,
        bg_color: '0x00000000',
        bg_corner_radius: 4, bg_height: 24, bg_drawing: false,
      },
      items: [
        { id: 'a', kind: 'clock', name: 'clock', type: 'item',
          position: 'right', icon: '', label: '12:34', showLabel: true },
        { id: 'b', kind: 'front_app', name: 'front_app', type: 'item',
          position: 'left', icon: '', label: 'Finder', showLabel: true },
      ],
    };
    const { rc } = generateConfig(state);
    const parsed = parseConfig(rc);
    expect(parsed.items.length).toBe(2);
    const names = parsed.items.map((i) => i.name).sort();
    expect(names).toEqual(['clock', 'front_app']);
    const byName = Object.fromEntries(parsed.items.map((i) => [i.name, i]));
    expect(byName.clock.position).toBe('right');
    expect(byName.front_app.position).toBe('left');
    expect(byName.clock.kind).toBe('clock');
    expect(byName.front_app.kind).toBe('front_app');
  });

  it('tolerates a config with no --default block', () => {
    const rc = `#!/bin/bash\nsketchybar --bar height=30 position=top color=0xff000000\nsketchybar --add item clock right --set clock label="12:34"\n`;
    const parsed = parseConfig(rc);
    expect(parsed.bar.height).toBe(30);
    expect(parsed.items.length).toBe(1);
    expect(parsed.items[0].name).toBe('clock');
    // Defaults still present with sensible fallbacks
    expect(parsed.defaults).toBeTypeOf('object');
    expect(parsed.defaults.icon_font).toBeTruthy();
  });

  it('returns an empty items list for completely garbage input', () => {
    const parsed = parseConfig('this is not a sketchybar config');
    expect(parsed.items).toEqual([]);
    // Bar gets default values
    expect(parsed.bar.height).toBe(32);
    expect(parsed.bar.position).toBe('top');
  });
});
