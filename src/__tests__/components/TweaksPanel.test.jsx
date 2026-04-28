import React from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakToggle, TweakButton,
  TweakSlider, TweakText, TweakNumber, useTweaks,
} from '../../components/TweaksPanel';

// A tiny harness that exposes useTweaks through the DOM.
function TweakHarness({ defaults }) {
  const [values, setTweak] = useTweaks(defaults);
  return (
    <div>
      <pre data-testid="vals">{JSON.stringify(values)}</pre>
      <button data-testid="bump-a" onClick={() => setTweak('a', 2)}>bump a</button>
      <button data-testid="bump-multi" onClick={() => setTweak({ b: 'z', c: 9 })}>bump multi</button>
    </div>
  );
}

describe('useTweaks', () => {
  it('initializes with the provided defaults', () => {
    render(<TweakHarness defaults={{ a: 1, b: 'x' }} />);
    expect(JSON.parse(screen.getByTestId('vals').textContent)).toEqual({ a: 1, b: 'x' });
  });

  it('setTweak(key, value) updates a single key', async () => {
    render(<TweakHarness defaults={{ a: 1, b: 'x' }} />);
    await userEvent.click(screen.getByTestId('bump-a'));
    expect(JSON.parse(screen.getByTestId('vals').textContent)).toEqual({ a: 2, b: 'x' });
  });

  it('setTweak(object) merges multiple keys', async () => {
    render(<TweakHarness defaults={{ a: 1, b: 'x', c: 0 }} />);
    await userEvent.click(screen.getByTestId('bump-multi'));
    expect(JSON.parse(screen.getByTestId('vals').textContent)).toEqual({ a: 1, b: 'z', c: 9 });
  });
});

describe('TweakSection', () => {
  it('renders the label and children', () => {
    render(
      <TweakSection label="Layout">
        <span>child node</span>
      </TweakSection>
    );
    expect(screen.getByText('Layout')).toBeInTheDocument();
    expect(screen.getByText('child node')).toBeInTheDocument();
  });
});

describe('TweakRadio', () => {
  it('selecting a different option calls onChange with its value', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TweakRadio
        label="Density"
        value="x"
        options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]}
        onChange={onChange}
      />
    );
    // The component uses pointerdown on the track and segAt() picks an option
    // from the click x relative to the track's bounding rect.
    const track = container.querySelector('[role="radiogroup"]');
    track.getBoundingClientRect = () => ({
      left: 0, right: 100, top: 0, bottom: 20, width: 100, height: 20, x: 0, y: 0,
      toJSON() { return {}; },
    });
    // jsdom doesn't implement PointerEvent — dispatch a MouseEvent with the
    // pointerdown type instead so clientX survives.
    const ev = new MouseEvent('pointerdown', { bubbles: true, clientX: 80 });
    act(() => { track.dispatchEvent(ev); });
    expect(onChange).toHaveBeenCalledWith('y');
  });
});

describe('TweakSelect', () => {
  it('calls onChange with the selected value', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TweakSelect
        label="Wallpaper"
        value="dark"
        options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]}
        onChange={onChange}
      />
    );
    fireEvent.change(container.querySelector('select'), { target: { value: 'light' } });
    expect(onChange).toHaveBeenCalledWith('light');
  });
});

describe('TweakToggle', () => {
  it('clicking toggles the value', async () => {
    const onChange = vi.fn();
    render(<TweakToggle label="On" value={true} onChange={onChange} />);
    await userEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe('TweakButton', () => {
  it('renders the label prop and fires onClick', async () => {
    const onClick = vi.fn();
    render(<TweakButton label="Hi" onClick={onClick} />);
    const btn = screen.getByRole('button', { name: 'Hi' });
    await userEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('TweakSlider / TweakText / TweakNumber', () => {
  it('TweakSlider fires onChange with a number', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TweakSlider label="L" value={10} min={0} max={100} onChange={onChange} />
    );
    fireEvent.change(container.querySelector('input[type="range"]'), { target: { value: '40' } });
    expect(onChange).toHaveBeenCalledWith(40);
  });

  it('TweakText fires onChange with the typed string', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TweakText label="L" value="hello" onChange={onChange} />
    );
    fireEvent.change(container.querySelector('input[type="text"]'), { target: { value: 'world' } });
    expect(onChange).toHaveBeenCalledWith('world');
  });

  it('TweakNumber clamps to min/max', () => {
    const onChange = vi.fn();
    const { container } = render(
      <TweakNumber label="L" value={5} min={0} max={10} onChange={onChange} />
    );
    fireEvent.change(container.querySelector('input[type="number"]'), { target: { value: '99' } });
    expect(onChange).toHaveBeenCalledWith(10);
  });
});

describe('TweaksPanel shell', () => {
  it('is hidden until __activate_edit_mode is posted, and shows children when active', () => {
    render(
      <TweaksPanel title="Tweaks">
        <div data-testid="tweak-child">inside</div>
      </TweaksPanel>
    );
    // Initially closed: child is not in the DOM
    expect(screen.queryByTestId('tweak-child')).toBeNull();

    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        data: { type: '__activate_edit_mode' },
      }));
    });

    expect(screen.getByTestId('tweak-child')).toBeInTheDocument();
    expect(screen.getByText('Tweaks')).toBeInTheDocument();
  });
});
