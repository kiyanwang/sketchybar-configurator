/* Inspector controls — variants for sliders/steppers/inputs.
 * Honors window.__INSPECTOR_STYLE: "slider" | "stepper" | "input"
 */
import React, { useState, useRef, useEffect } from 'react';
import { argbHexToCss } from '../lib/sb-types';

function useInspectorStyle() {
  return (typeof window !== 'undefined' && window.__INSPECTOR_STYLE) || "stepper";
}

function InspectorSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`insp-section ${open ? "" : "collapsed"}`}>
      <div className="insp-h" onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <span className="chev">▼</span>
      </div>
      <div className="insp-body">{children}</div>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="field-row" style={{ width: "100%" }}>{children}</div>
      {hint && <div className="help-tip">{hint}</div>}
    </div>
  );
}

function NumField({ label, value, onChange, min = 0, max = 100, step = 1, unit = "px", style }) {
  const mode = style || useInspectorStyle();
  const v = value ?? 0;
  if (mode === "slider") {
    return (
      <Field label={label}>
        <div className="slider-row">
          <input type="range" min={min} max={max} step={step} value={v}
                 onChange={(e) => onChange(parseFloat(e.target.value))} />
          <span className="num">{v}{unit}</span>
        </div>
      </Field>
    );
  }
  if (mode === "input") {
    return (
      <Field label={label}>
        <input type="number" min={min} max={max} step={step} value={v}
               onChange={(e) => onChange(parseFloat(e.target.value) || 0)} />
      </Field>
    );
  }
  // stepper
  return (
    <Field label={label}>
      <div className="stepper">
        <button onClick={() => onChange(Math.max(min, v - step))}>−</button>
        <input type="number" value={v}
               onChange={(e) => onChange(parseFloat(e.target.value) || 0)} />
        <button onClick={() => onChange(Math.min(max, v + step))}>+</button>
      </div>
    </Field>
  );
}

function TextField({ label, value, onChange, placeholder, mono = true }) {
  return (
    <Field label={label}>
      <input type="text" value={value || ""} placeholder={placeholder}
             style={mono ? {} : { fontFamily: "var(--sans)" }}
             onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function ToggleField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <div className={`toggle ${value ? "on" : ""}`} onClick={() => onChange(!value)} />
    </Field>
  );
}

function SegmentedField({ label, value, options, onChange }) {
  return (
    <Field label={label}>
      <div className="segmented">
        {options.map(opt => {
          const v = typeof opt === "string" ? opt : opt.value;
          const t = typeof opt === "string" ? opt : opt.label;
          return (
            <button key={v} className={value === v ? "on" : ""}
                    onClick={() => onChange(v)}>{t}</button>
          );
        })}
      </div>
    </Field>
  );
}

function SelectField({ label, value, options, onChange }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(opt => {
          const v = typeof opt === "string" ? opt : opt.value;
          const t = typeof opt === "string" ? opt : opt.label;
          return <option key={v} value={v}>{t}</option>;
        })}
      </select>
    </Field>
  );
}

const PRESET_COLORS = [
  "0x00000000", "0xff000000", "0xff15171a", "0xff1e1e2e", "0xff282828", "0xff2e3440",
  "0xffffffff", "0xffe6e8eb", "0xffcdd6f4", "0xffd8dee9", "0xffebdbb2", "0xffe0def4",
  "0xff7c5cff", "0xffcba6f7", "0xffbb9af7", "0xffc4a7e7", "0xfffabd2f", "0xfff9e2af",
  "0xff5dd4ff", "0xff89dceb", "0xff7dcfff", "0xff89b4fa", "0xff88c0d0", "0xff7aa2f7",
  "0xff4ade80", "0xffa6e3a1", "0xff9ece6a", "0xffa3be8c", "0xff8ec07c", "0xfff7768e",
  "0xfff87171", "0xffeb6f92", "0xffbf616a", "0xfff5c2e7", "0xfffe8019", "0xfff6c177",
];

function ColorField({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const v = value || "0x00000000";
  const css = argbHexToCss(v);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const onHex = (text) => {
    let t = text.trim();
    if (t.startsWith("#")) {
      t = "0xff" + t.slice(1);
    }
    if (/^0x[0-9a-f]{8}$/i.test(t)) {
      onChange(t.toLowerCase());
    }
  };

  return (
    <Field label={label}>
      <div className="color-row" ref={ref} style={{ position: "relative" }}>
        <div className="color-swatch" onClick={() => setOpen(!open)}>
          <div className="sw-fill" style={{ background: css }} />
        </div>
        <input type="text" value={v} onChange={(e) => onHex(e.target.value)} />
        {open && (
          <div className="color-pop" style={{ top: "26px", left: 0 }}>
            <div className="swatches">
              {PRESET_COLORS.map(c => (
                <div key={c} className="s" style={{ background: argbHexToCss(c) }}
                     onClick={() => { onChange(c); setOpen(false); }} />
              ))}
            </div>
            <AlphaSlider value={v} onChange={onChange} />
          </div>
        )}
      </div>
    </Field>
  );
}

function AlphaSlider({ value, onChange }) {
  // value is 0xAARRGGBB
  const h = (value || "0xff000000").replace(/^0x/i, "");
  const a = parseInt(h.slice(0, 2), 16);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text-3)", width: 30 }}>α</span>
      <input type="range" min={0} max={255} value={a}
             style={{ flex: 1 }}
             onChange={(e) => {
               const newA = parseInt(e.target.value).toString(16).padStart(2, "0");
               onChange("0x" + newA + h.slice(2));
             }} />
      <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text-3)", width: 32, textAlign: "right" }}>
        {Math.round(a/255*100)}%
      </span>
    </div>
  );
}

function FontField({ label, value, onChange }) {
  // Parse font string "Family:Style:Size"
  const parts = (value || "Hack Nerd Font:Bold:13.0").split(":");
  const family = parts[0] || "Hack Nerd Font";
  const styleName = parts[1] || "Bold";
  const size = parts[2] || "13.0";

  const FAMILIES = ["Hack Nerd Font", "JetBrains Mono", "SF Pro", "SF Mono", "Menlo", "Monaco"];
  const STYLES = ["Regular", "Medium", "Semibold", "Bold"];

  const setPart = (idx, val) => {
    const np = [family, styleName, size];
    np[idx] = val;
    onChange(np.join(":"));
  };

  return (
    <div className="field-stack">
      <label>{label}</label>
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 60px", gap: 4 }}>
        <select value={family} onChange={e => setPart(0, e.target.value)}>
          {FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
        <select value={styleName} onChange={e => setPart(1, e.target.value)}>
          {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="number" value={parseFloat(size)} step="0.5"
               onChange={e => setPart(2, e.target.value)} />
      </div>
    </div>
  );
}

export const Inspector = {
  InspectorSection, Field, NumField, TextField, ToggleField,
  SegmentedField, SelectField, FontField, ColorField,
};
