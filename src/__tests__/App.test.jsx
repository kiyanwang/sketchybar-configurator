import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

afterEach(() => {
  delete window.__INSPECTOR_STYLE;
});

describe('App — top-level integration', () => {
  it('renders the brand heading', () => {
    render(<App />);
    expect(screen.getByText('SketchyBar Configurator')).toBeInTheDocument();
  });

  it('initial state has the felix-default preset items (clock, spaces, etc.)', () => {
    render(<App />);
    // Items list shows the names. felix-default contains clock, spaces, front_app etc.
    // There can be multiple matches (preview + list) — getAllByText is fine.
    expect(screen.getAllByText('clock').length).toBeGreaterThan(0);
    expect(screen.getAllByText('spaces').length).toBeGreaterThan(0);
  });

  it('clicking an item in the bar selects it and switches the right pane header', async () => {
    const { container } = render(<App />);
    expect(screen.getByText('Bar Settings')).toBeInTheDocument();

    // Pick the first item in the bar preview (rendered by BarPreview)
    const firstBarItem = container.querySelector('.sb-bar .sb-item');
    expect(firstBarItem).not.toBeNull();
    await userEvent.click(firstBarItem);
    // Header now shows "Item · <name>"
    expect(screen.getByText(/^Item · /)).toBeInTheDocument();
  });

  it('drag-and-drop from the palette adds a new item to the requested side', () => {
    const { container } = render(<App />);
    // Find the palette tile for "Clock"
    const tiles = Array.from(container.querySelectorAll('.ptile'));
    const clockTile = tiles.find((t) => /Clock/.test(t.textContent));
    expect(clockTile).toBeDefined();

    // Build a minimal dataTransfer that mimics the browser's set/get behaviour.
    const store = {};
    const dataTransfer = {
      _data: store,
      setData: (k, v) => { store[k] = v; },
      getData: (k) => store[k] || '',
      effectAllowed: '',
    };

    fireEvent.dragStart(clockTile, { dataTransfer });
    expect(store['text/plain']).toBe('kind:clock');

    // Find the left side drop zone in the bar preview
    const leftZone = container.querySelector('.sb-side.left');
    expect(leftZone).not.toBeNull();

    // Count clock items in the items list before
    const itemRowsBefore = container.querySelectorAll('.item-row').length;

    fireEvent.dragOver(leftZone, { dataTransfer });
    fireEvent.drop(leftZone, { dataTransfer });

    const itemRowsAfter = container.querySelectorAll('.item-row').length;
    expect(itemRowsAfter).toBe(itemRowsBefore + 1);
    // A new "clock_2" name should appear (felix-default already has clock).
    expect(container.textContent).toMatch(/clock_2/);
  });

  it('Backspace removes the selected item', async () => {
    const { container } = render(<App />);
    // Select the first bar item
    const firstBarItem = container.querySelector('.sb-bar .sb-item');
    await userEvent.click(firstBarItem);
    const itemRowsBefore = container.querySelectorAll('.item-row').length;

    // Make sure focus isn't in an input/textarea/select
    document.body.focus();
    fireEvent.keyDown(window, { key: 'Backspace' });

    const itemRowsAfter = container.querySelectorAll('.item-row').length;
    expect(itemRowsAfter).toBe(itemRowsBefore - 1);
    // Right pane goes back to Bar Settings
    expect(screen.getByText('Bar Settings')).toBeInTheDocument();
  });

  it('Copy button writes generated rc text to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy' }));
    // The async toast updates on the next tick; the writeText call itself is sync.
    expect(writeText).toHaveBeenCalledTimes(1);
    const arg = writeText.mock.calls[0][0];
    expect(typeof arg).toBe('string');
    expect(arg.startsWith('#!/bin/bash')).toBe(true);
    expect(arg).toContain('sketchybar --bar');
  });

  it('Export ZIP opens the export modal', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Export ZIP' }));
    expect(screen.getByText('Export Configuration')).toBeInTheDocument();
  });

  it('wallpaper segmented control toggles the wp-* class on the desktop element', async () => {
    const { container } = render(<App />);
    // Default is "dark" → wp-dark
    expect(container.querySelector('.desktop.wp-dark')).not.toBeNull();
    // Click the "light" wallpaper button (lower-case label).
    const wallpaperButtons = Array.from(container.querySelectorAll('.canvas-toolbar .seg button'));
    const lightBtn = wallpaperButtons.find((b) => b.textContent === 'light');
    expect(lightBtn).toBeDefined();
    await userEvent.click(lightBtn);
    expect(container.querySelector('.desktop.wp-light')).not.toBeNull();
    expect(container.querySelector('.desktop.wp-dark')).toBeNull();
  });

  it('Position toggle to Bottom updates the bar layer class', async () => {
    const { container } = render(<App />);
    expect(container.querySelector('.bar-layer.top')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Bottom' }));
    expect(container.querySelector('.bar-layer.bottom')).not.toBeNull();
    expect(container.querySelector('.bar-layer.top')).toBeNull();
  });

  it('Import modal: pasting a generated rc and clicking Import replaces the items list', async () => {
    render(<App />);
    // Open the import modal via the Import tab
    await userEvent.click(screen.getByText('Import'));
    expect(screen.getByText('Import sketchybarrc')).toBeInTheDocument();

    // Paste a minimal but valid config with one item
    const importedRc = [
      '#!/bin/bash',
      'sketchybar --bar height=30 position=top color=0xff000000',
      'sketchybar --add item myclock right --set myclock label="9:99"',
    ].join('\n');

    const textarea = screen.getByPlaceholderText(/sketchybar --bar/);
    fireEvent.change(textarea, { target: { value: importedRc } });

    const importBtn = within(screen.getByText('Import sketchybarrc').closest('.modal'))
      .getByRole('button', { name: 'Import' });
    await userEvent.click(importBtn);

    // Modal closes, and the items list shows the imported item name.
    expect(screen.queryByText('Import sketchybarrc')).toBeNull();
    expect(screen.getAllByText('myclock').length).toBeGreaterThan(0);
  });
});
