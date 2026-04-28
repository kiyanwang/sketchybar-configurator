import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BarPreview, BarItemView, ItemTypeIcon } from '../../components/BarPreview';
import { SBPresets } from '../../lib/sb-presets';

const baseDefaults = {
  icon_font: 'Hack Nerd Font:Bold:14.0',
  icon_color: '0xffffffff',
  icon_padding_left: 4,
  icon_padding_right: 4,
  label_font: 'Hack Nerd Font:Bold:13.0',
  label_color: '0xffffffff',
  label_padding_left: 4,
  label_padding_right: 4,
  padding_left: 5,
  padding_right: 5,
  bg_color: '0x00000000',
  bg_corner_radius: 4,
  bg_height: 24,
  bg_drawing: false,
};

describe('ItemTypeIcon', () => {
  it('renders the mapped emoji for a known kind', () => {
    const { container } = render(<ItemTypeIcon kind="clock" size={12} />);
    const span = container.querySelector('span');
    expect(span).not.toBeNull();
    expect(span.textContent).toBe('🕐');
  });

  it('falls back to "?" for an unknown kind', () => {
    const { container } = render(<ItemTypeIcon kind="bogus" />);
    expect(container.querySelector('span').textContent).toBe('?');
  });
});

describe('BarItemView', () => {
  it('renders icon and label text for a standard item', () => {
    const item = {
      id: 'clock', kind: 'clock', name: 'clock', position: 'right',
      icon: 'C', label: '12:34', showLabel: true,
    };
    render(<BarItemView item={item} defaults={baseDefaults} />);
    expect(screen.getByText('C')).toBeInTheDocument();
    expect(screen.getByText('12:34')).toBeInTheDocument();
  });

  it('renders a separator with its glyph', () => {
    const item = {
      id: 'sep1', kind: 'separator', name: 'sep1',
      icon: '│', showLabel: false,
    };
    render(<BarItemView item={item} defaults={baseDefaults} />);
    expect(screen.getByText('│')).toBeInTheDocument();
  });

  it('renders spaces with the configured icons', () => {
    const item = {
      id: 'spaces', kind: 'spaces', name: 'spaces',
      icons: ['1', '2', '3'], activeSpace: 2,
    };
    render(<BarItemView item={item} defaults={baseDefaults} />);
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('calls onSelect with item id when clicked', async () => {
    const onSelect = vi.fn();
    const item = {
      id: 'clock', kind: 'clock', name: 'clock',
      icon: 'C', label: '12:34', showLabel: true,
    };
    const { container } = render(
      <BarItemView item={item} defaults={baseDefaults} onSelect={onSelect} />
    );
    await userEvent.click(container.querySelector('.sb-item'));
    expect(onSelect).toHaveBeenCalledWith('clock');
  });

  it('applies the selected class when selected', () => {
    const item = { id: 'x', kind: 'clock', name: 'x', icon: 'I', label: 'L', showLabel: true };
    const { container } = render(
      <BarItemView item={item} defaults={baseDefaults} selected />
    );
    expect(container.querySelector('.sb-item.selected')).not.toBeNull();
  });
});

describe('BarPreview', () => {
  it('renders items into left/center/right groups', () => {
    const state = SBPresets.find((p) => p.id === 'felix-default').build();
    // Ensure ids are present (in App.jsx these are added; presets already include id field)
    state.items = state.items.map((it, i) => ({ ...it, id: it.id || `it_${i}` }));

    const { container } = render(<BarPreview state={state} selectedItemId={null} />);
    const sides = container.querySelectorAll('.sb-side');
    // top mode = 3 sides (left, center, right)
    expect(sides.length).toBe(3);
    expect(sides[0].classList.contains('left')).toBe(true);
    expect(sides[1].classList.contains('center')).toBe(true);
    expect(sides[2].classList.contains('right')).toBe(true);
  });

  it('reflects bar.position on the bar-layer wrapper', () => {
    const state = SBPresets.find((p) => p.id === 'felix-default').build();
    state.items = state.items.map((it, i) => ({ ...it, id: it.id || `it_${i}` }));
    state.bar = { ...state.bar, position: 'bottom' };
    const { container } = render(<BarPreview state={state} selectedItemId={null} />);
    expect(container.querySelector('.bar-layer.bottom')).not.toBeNull();
  });

  it('calls onSelectItem when an item is clicked', async () => {
    const state = SBPresets.find((p) => p.id === 'felix-default').build();
    state.items = state.items.map((it, i) => ({ ...it, id: it.id || `it_${i}` }));
    const onSelectItem = vi.fn();
    const { container } = render(
      <BarPreview state={state} selectedItemId={null} onSelectItem={onSelectItem} />
    );
    const firstItem = container.querySelector('.sb-item');
    await userEvent.click(firstItem);
    expect(onSelectItem).toHaveBeenCalledTimes(1);
    expect(typeof onSelectItem.mock.calls[0][0]).toBe('string');
  });

  it('renders 2 sides with a notch when hasNotch is true', () => {
    const state = SBPresets.find((p) => p.id === 'felix-default').build();
    state.items = state.items.map((it, i) => ({ ...it, id: it.id || `it_${i}` }));
    const { container } = render(
      <BarPreview state={state} selectedItemId={null} hasNotch />
    );
    expect(container.querySelector('.sb-bar.notched')).not.toBeNull();
    expect(container.querySelector('.sb-notch')).not.toBeNull();
    expect(container.querySelectorAll('.sb-side').length).toBe(2);
  });
});
