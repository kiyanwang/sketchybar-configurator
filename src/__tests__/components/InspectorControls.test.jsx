import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Inspector } from '../../components/InspectorControls';

afterEach(() => {
  // Reset the global inspector style toggle so tests don't leak.
  delete window.__INSPECTOR_STYLE;
});

describe('Inspector.NumField', () => {
  it('stepper mode (default): + button calls onChange(value + step)', async () => {
    const onChange = vi.fn();
    render(<Inspector.NumField label="Height" value={32} min={20} max={80} onChange={onChange} />);
    const buttons = screen.getAllByRole('button');
    // [−, +]
    expect(buttons.length).toBe(2);
    await userEvent.click(buttons[1]);
    expect(onChange).toHaveBeenLastCalledWith(33);
  });

  it('stepper mode: − button calls onChange(value - step), clamped at min', async () => {
    const onChange = vi.fn();
    render(<Inspector.NumField label="Height" value={20} min={20} max={80} onChange={onChange} />);
    const buttons = screen.getAllByRole('button');
    await userEvent.click(buttons[0]);
    expect(onChange).toHaveBeenLastCalledWith(20);
  });

  it('stepper mode: typing in the input parses the number', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.NumField label="Height" value={32} min={0} max={100} onChange={onChange} />
    );
    const input = container.querySelector('input[type="number"]');
    fireEvent.change(input, { target: { value: '40' } });
    expect(onChange).toHaveBeenCalledWith(40);
  });

  it('slider mode: rendering a range input that fires onChange', () => {
    window.__INSPECTOR_STYLE = 'slider';
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.NumField label="Height" value={32} min={0} max={100} onChange={onChange} />
    );
    const range = container.querySelector('input[type="range"]');
    expect(range).not.toBeNull();
    fireEvent.change(range, { target: { value: '50' } });
    expect(onChange).toHaveBeenCalledWith(50);
  });

  it('input mode: shows a single number input and parses changes', () => {
    window.__INSPECTOR_STYLE = 'input';
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.NumField label="Height" value={32} min={0} max={100} onChange={onChange} />
    );
    const numInputs = container.querySelectorAll('input[type="number"]');
    expect(numInputs.length).toBe(1);
    fireEvent.change(numInputs[0], { target: { value: '55' } });
    expect(onChange).toHaveBeenCalledWith(55);
  });
});

describe('Inspector.TextField', () => {
  it('calls onChange with the new value on input', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.TextField label="Name" value="x" onChange={onChange} />
    );
    const input = container.querySelector('input[type="text"]');
    // The input is uncontrolled-from-the-test's perspective: onChange is a spy
    // and won't update value, so we fire a single change event with the new value.
    fireEvent.change(input, { target: { value: 'y' } });
    expect(onChange).toHaveBeenCalledWith('y');
  });
});

describe('Inspector.ColorField', () => {
  it('renders a swatch and a hex input that updates onChange when valid', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.ColorField label="C" value="0xff112233" onChange={onChange} />
    );
    expect(container.querySelector('.color-swatch')).not.toBeNull();
    const input = container.querySelector('input[type="text"]');
    fireEvent.change(input, { target: { value: '0xff445566' } });
    expect(onChange).toHaveBeenCalledWith('0xff445566');
  });

  it('does not call onChange for malformed hex', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.ColorField label="C" value="0xff112233" onChange={onChange} />
    );
    const input = container.querySelector('input[type="text"]');
    fireEvent.change(input, { target: { value: 'nope' } });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Inspector.ToggleField', () => {
  it('calls onChange(!value) when clicked', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.ToggleField label="On" value={true} onChange={onChange} />
    );
    await userEvent.click(container.querySelector('.toggle'));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe('Inspector.SegmentedField', () => {
  it('clicking a different option calls onChange with that value', async () => {
    const onChange = vi.fn();
    render(
      <Inspector.SegmentedField label="Pos" value="top"
        options={['top', 'bottom']} onChange={onChange} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'bottom' }));
    expect(onChange).toHaveBeenCalledWith('bottom');
  });
});

describe('Inspector.SelectField', () => {
  it('selecting an option calls onChange with that value', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Inspector.SelectField label="X" value="a"
        options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
        onChange={onChange} />
    );
    const select = container.querySelector('select');
    fireEvent.change(select, { target: { value: 'b' } });
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('Inspector.InspectorSection', () => {
  it('starts collapsed when defaultOpen=false and expands on header click', async () => {
    const { container } = render(
      <Inspector.InspectorSection title="T" defaultOpen={false}>
        <div data-testid="child">hi</div>
      </Inspector.InspectorSection>
    );
    const section = container.querySelector('.insp-section');
    expect(section.classList.contains('collapsed')).toBe(true);
    await userEvent.click(container.querySelector('.insp-h'));
    expect(section.classList.contains('collapsed')).toBe(false);
  });
});
