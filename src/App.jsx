/* Main SketchyBar Configurator app */
import React, { useState as useS, useEffect as useE, useRef as useR, useMemo as useM } from 'react';
import { BarPreview, BarItemView, ItemTypeIcon } from './components/BarPreview';
import { Inspector } from './components/InspectorControls';
import {
  TweaksPanel, TweakSection, TweakRadio, TweakSelect, TweakToggle, TweakButton,
  useTweaks,
} from './components/TweaksPanel';
import { TYPES, generateConfig, parseConfig, argbHexToCss } from './lib/sb-types';
import { SBPresets } from './lib/sb-presets';
import { buildZip } from './lib/zip';

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "inspectorStyle": "stepper",
  "wallpaper": "dark",
  "showMockWindows": true,
  "showNotch": false,
  "presetId": "felix-default",
  "layoutDensity": "normal",
  "itemListStyle": "rows",
  "exportTab": "rc"
}/*EDITMODE-END*/;

// Generate unique IDs
let idCounter = 1;
const uid = (prefix = "id") => `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;

function ensureItemIds(items) {
  return items.map(it => ({ ...it, id: it.id || uid("item") }));
}

function buildInitialState(presetId = "felix-default") {
  const preset = SBPresets.find(p => p.id === presetId) || SBPresets[0];
  const s = preset.build();
  return { ...s, items: ensureItemIds(s.items) };
}

function App() {
  // Tweaks via tweaks-panel
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  window.__INSPECTOR_STYLE = tweaks.inspectorStyle;

  const [state, setState] = useS(() => buildInitialState(tweaks.presetId));
  const [selectedItemId, setSelectedItemId] = useS(null);
  const [selectedTab, setSelectedTab] = useS("design"); // design | export | import
  const [showPresets, setShowPresets] = useS(false);
  const [showExport, setShowExport] = useS(false);
  const [showImport, setShowImport] = useS(false);
  const [importText, setImportText] = useS("");
  const [toast, setToast] = useS(null);

  const selectedItem = state.items.find(i => i.id === selectedItemId);

  // Update bar / defaults / item helpers
  const updateBar = (patch) => setState(s => ({ ...s, bar: { ...s.bar, ...patch } }));
  const updateDefaults = (patch) => setState(s => ({ ...s, defaults: { ...s.defaults, ...patch } }));
  const updateItem = (id, patch) => setState(s => ({
    ...s,
    items: s.items.map(it => it.id === id ? { ...it, ...patch } : it),
  }));
  const removeItem = (id) => setState(s => ({ ...s, items: s.items.filter(it => it.id !== id) }));
  const addItem = (kind, position = "left") => {
    const tdef = TYPES[kind];
    if (!tdef) return;
    const base = tdef.defaults();
    const baseName = base.name;
    let nm = baseName;
    let idx = 2;
    while (state.items.some(it => it.name === nm)) { nm = `${baseName}_${idx++}`; }
    const newItem = { ...base, id: uid("item"), kind, name: nm, position };
    setState(s => ({ ...s, items: [...s.items, newItem] }));
    setSelectedItemId(newItem.id);
  };
  const moveItem = (id, dir) => setState(s => {
    const idx = s.items.findIndex(it => it.id === id);
    if (idx < 0) return s;
    const newItems = [...s.items];
    const target = dir === "up" ? idx - 1 : idx + 1;
    if (target < 0 || target >= newItems.length) return s;
    [newItems[idx], newItems[target]] = [newItems[target], newItems[idx]];
    return { ...s, items: newItems };
  });
  const duplicateItem = (id) => setState(s => {
    const it = s.items.find(x => x.id === id);
    if (!it) return s;
    let nm = `${it.name}_copy`;
    let idx = 2;
    while (s.items.some(x => x.name === nm)) { nm = `${it.name}_copy${idx++}`; }
    return { ...s, items: [...s.items, { ...it, id: uid("item"), name: nm }] };
  });

  // Drag & drop reordering in left list
  const [dragIndex, setDragIndex] = useS(null);
  const [dropIndex, setDropIndex] = useS(null);
  const onItemDragStart = (idx) => (e) => {
    setDragIndex(idx);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "item:" + idx);
  };
  const onItemDragOver = (idx) => (e) => {
    e.preventDefault();
    setDropIndex(idx);
  };
  const onItemDrop = (idx) => (e) => {
    e.preventDefault();
    if (dragIndex == null || dragIndex === idx) { setDragIndex(null); setDropIndex(null); return; }
    setState(s => {
      const arr = [...s.items];
      const [moved] = arr.splice(dragIndex, 1);
      const insertAt = dragIndex < idx ? idx - 1 : idx;
      arr.splice(insertAt, 0, moved);
      return { ...s, items: arr };
    });
    setDragIndex(null); setDropIndex(null);
  };

  // Drag from palette
  const onPaletteDragStart = (kind) => (e) => {
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("text/plain", "kind:" + kind);
  };
  const onBarDrop = (position, e) => {
    const data = e.dataTransfer.getData("text/plain");
    if (data && data.startsWith("kind:")) {
      addItem(data.slice(5), position);
    } else if (data && data.startsWith("item:")) {
      const idx = parseInt(data.slice(5));
      const it = state.items[idx];
      if (it) updateItem(it.id, { position });
    }
  };

  // Apply preset
  const applyPreset = (presetId) => {
    setState(buildInitialState(presetId));
    setTweak("presetId", presetId);
    setSelectedItemId(null);
    setShowPresets(false);
    setToast(`Applied "${SBPresets.find(p => p.id === presetId)?.name}"`);
    setTimeout(() => setToast(null), 1800);
  };

  // Export
  const handleExport = async () => setShowExport(true);
  const downloadZip = async () => {
    const { rc, plugins } = generateConfig(state);
    // Build a simple zip in-browser
    const zip = await buildZip(rc, plugins);
    const blob = new Blob([zip], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sketchybar.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast("Downloaded sketchybar.zip");
    setTimeout(() => setToast(null), 1800);
  };
  const copyRc = async () => {
    const { rc } = generateConfig(state);
    try {
      await navigator.clipboard.writeText(rc);
      setToast("Copied sketchybarrc to clipboard");
    } catch {
      setToast("Copy failed — select & copy manually");
    }
    setTimeout(() => setToast(null), 1800);
  };

  // Import parse
  const doImport = () => {
    try {
      const parsed = parseConfig(importText);
      parsed.items = ensureItemIds(parsed.items);
      setState(parsed);
      setShowImport(false);
      setImportText("");
      setToast(`Imported ${parsed.items.length} items`);
      setTimeout(() => setToast(null), 1800);
    } catch (err) {
      setToast("Import failed: " + err.message);
      setTimeout(() => setToast(null), 2400);
    }
  };

  // Generated config for export view
  const generated = useM(() => generateConfig(state), [state]);

  // Keyboard shortcuts
  useE(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
      if (e.key === "Backspace" || e.key === "Delete") {
        if (selectedItemId) {
          removeItem(selectedItemId);
          setSelectedItemId(null);
          e.preventDefault();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "d" && selectedItemId) {
        e.preventDefault();
        duplicateItem(selectedItemId);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "e") {
        e.preventDefault();
        setShowExport(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedItemId]);

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand">
          <div className="logo">SB</div>
          <span>SketchyBar Configurator</span>
          <span className="sub">v1.0</span>
          <span className="credit">
            by <a href="https://github.com/kiyanwang" target="_blank" rel="noopener noreferrer">Nadeem Shabir</a>
            {" · "}
            <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener noreferrer">MIT License</a>
          </span>
        </div>
        <div className="spacer" />
        <div className={`tab ${selectedTab === "design" ? "active" : ""}`} onClick={() => setSelectedTab("design")}>Design</div>
        <div className={`tab ${selectedTab === "presets" ? "active" : ""}`} onClick={() => setShowPresets(true)}>Presets</div>
        <div className={`tab ${selectedTab === "import" ? "active" : ""}`} onClick={() => setShowImport(true)}>Import</div>
        <div style={{ width: 8 }} />
        <button className="btn" onClick={copyRc}>Copy</button>
        <button className="btn primary" onClick={handleExport}>Export ZIP</button>
      </div>

      <div className={`workbench layout-${tweaks.layoutDensity || "normal"}`}>
        {/* LEFT — items list */}
        <div className="pane left">
          <div className="pane-h">
            <span>Bar Items</span>
            <div className="actions">
              <button className="icon-btn" title="Clear all" onClick={() => {
                if (confirm("Remove all items?")) setState(s => ({ ...s, items: [] }));
              }}>⌫</button>
            </div>
          </div>
          <div className="pane-body">
            <ItemsList state={state} selectedItemId={selectedItemId}
                       setSelectedItemId={setSelectedItemId}
                       onMove={moveItem} onRemove={removeItem} onDup={duplicateItem}
                       dragIndex={dragIndex} dropIndex={dropIndex}
                       onItemDragStart={onItemDragStart}
                       onItemDragOver={onItemDragOver}
                       onItemDrop={onItemDrop}
                       style={tweaks.itemListStyle} />
            <div className="section-header" style={{ marginTop: 12 }}>
              <span>Add Item</span>
            </div>
            <div className="palette">
              {Object.entries(TYPES).map(([k, t]) => (
                <div key={k} className="ptile" draggable
                     onDragStart={onPaletteDragStart(k)}
                     onClick={() => addItem(k)}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <ItemTypeIcon kind={k} size={11} />
                    <div className="pt-name">{t.label}</div>
                  </div>
                  <div className="pt-desc">{paletteDesc(k)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER — preview */}
        <div className="pane center">
          <div className="canvas-toolbar">
            <div className="grp">
              <span style={{ color: "var(--text-3)" }}>WALLPAPER</span>
              <div className="seg">
                {["light","dark","mojave","sequoia","grid","mesh"].map(w => (
                  <button key={w} className={tweaks.wallpaper === w ? "on" : ""}
                          onClick={() => setTweak("wallpaper", w)}>{w}</button>
                ))}
              </div>
              <div className="seg" style={{ marginLeft: 8 }}>
                <button className={tweaks.showMockWindows ? "on" : ""}
                        onClick={() => setTweak("showMockWindows", !tweaks.showMockWindows)}>Apps</button>
                <button className={tweaks.showNotch ? "on" : ""}
                        onClick={() => setTweak("showNotch", !tweaks.showNotch)}>Notch</button>
              </div>
            </div>
            <div className="grp">
              <span style={{ color: "var(--text-3)" }}>POSITION</span>
              <div className="seg">
                <button className={state.bar.position === "top" ? "on" : ""}
                        onClick={() => updateBar({ position: "top" })}>Top</button>
                <button className={state.bar.position === "bottom" ? "on" : ""}
                        onClick={() => updateBar({ position: "bottom" })}>Bottom</button>
              </div>
            </div>
          </div>
          <div className="stage">
            <div className="stage-inner">
              <div className={`desktop wp-${tweaks.wallpaper}`} />
              {tweaks.showMockWindows && <MockDesktop />}
              <BarPreview
                state={state}
                selectedItemId={selectedItemId}
                onSelectItem={setSelectedItemId}
                onBarClick={() => setSelectedItemId(null)}
                hasNotch={tweaks.showNotch}
                onItemDragOver={(pos, e) => { e.preventDefault(); }}
                onItemDrop={onBarDrop}
              />
            </div>
          </div>
        </div>

        {/* RIGHT — inspector */}
        <div className="pane right">
          <div className="pane-h">
            <span>{selectedItem ? `Item · ${selectedItem.name}` : "Bar Settings"}</span>
            <div className="actions">
              <div className="seg" style={{ padding: 1 }}>
                {["stepper","slider","input"].map(s => (
                  <button key={s} className={tweaks.inspectorStyle === s ? "on" : ""}
                          style={{ fontSize: 9, padding: "2px 4px" }}
                          onClick={() => setTweak("inspectorStyle", s)}>{s[0].toUpperCase()}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="pane-body inspector">
            {selectedItem ? (
              <ItemInspector item={selectedItem} updateItem={updateItem}
                             removeItem={() => { removeItem(selectedItemId); setSelectedItemId(null); }}
                             duplicate={() => duplicateItem(selectedItemId)} />
            ) : (
              <BarInspector bar={state.bar} updateBar={updateBar}
                            defaults={state.defaults} updateDefaults={updateDefaults} />
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showPresets && (
        <PresetGallery
          onClose={() => setShowPresets(false)}
          onPick={applyPreset}
          currentId={tweaks.presetId}
        />
      )}
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          generated={generated}
          state={state}
          downloadZip={downloadZip}
          copyRc={copyRc}
          activeTab={tweaks.exportTab || "rc"}
          setTab={(t) => setTweak("exportTab", t)}
        />
      )}
      {showImport && (
        <ImportModal
          onClose={() => setShowImport(false)}
          text={importText} setText={setImportText}
          onImport={doImport}
        />
      )}

      {toast && <div className="toast">{toast}</div>}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Layout">
          <TweakRadio label="Density" tweakKey="layoutDensity"
            options={[{value:"normal",label:"Normal"},{value:"wide",label:"Wide"}]} />
          <TweakRadio label="Items list" tweakKey="itemListStyle"
            options={[{value:"rows",label:"Rows"},{value:"compact",label:"Compact"}]} />
          <TweakRadio label="Inspector" tweakKey="inspectorStyle"
            options={[{value:"stepper",label:"Stepper"},{value:"slider",label:"Slider"},{value:"input",label:"Input"}]} />
        </TweakSection>
        <TweakSection label="Preview">
          <TweakSelect label="Wallpaper" tweakKey="wallpaper"
            options={[
              {value:"dark",label:"Dark gradient"},
              {value:"light",label:"Light gradient"},
              {value:"mojave",label:"Mojave-style"},
              {value:"sequoia",label:"Sequoia-style"},
              {value:"grid",label:"Grid"},
              {value:"mesh",label:"Color mesh"},
            ]} />
          <TweakToggle label="Show app windows" tweakKey="showMockWindows" />
          <TweakToggle label="Show notch" tweakKey="showNotch" />
        </TweakSection>
        <TweakSection label="Theme">
          <TweakButton onClick={() => setShowPresets(true)}>Browse presets…</TweakButton>
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

function paletteDesc(kind) {
  const m = {
    clock: "HH:MM",
    battery: "%, charging",
    wifi: "SSID",
    volume: "0–100",
    cpu: "% load",
    memory: "% used",
    spaces: "yabai/aerospace",
    front_app: "active app",
    media: "now playing",
    calendar: "Mon Apr 28",
    custom: "your script",
    static: "label/icon",
    separator: "│ divider",
  };
  return m[kind] || "";
}

// ───────── Items list ─────────
function ItemsList({ state, selectedItemId, setSelectedItemId, onMove, onRemove, onDup,
                    dragIndex, dropIndex, onItemDragStart, onItemDragOver, onItemDrop, style }) {
  // Group by position
  const groups = ["left", "center", "right"];
  let runningIdx = 0;
  return (
    <>
      {groups.map(pos => {
        const inGroup = state.items.map((it, idx) => ({ it, idx })).filter(x => x.it.position === pos);
        return (
          <div key={pos}>
            <div className="section-header">
              <span>{pos.toUpperCase()}</span>
              <span className="count">{inGroup.length}</span>
            </div>
            {inGroup.length === 0 && (
              <div className="empty-state" style={{ padding: "8px 12px", textAlign: "left" }}>
                Drop items here
              </div>
            )}
            {inGroup.map(({ it, idx }) => (
              <div key={it.id}
                   className={`item-row ${selectedItemId === it.id ? "selected" : ""} ${dragIndex === idx ? "dragging" : ""}`}
                   draggable
                   onDragStart={onItemDragStart(idx)}
                   onDragOver={onItemDragOver(idx)}
                   onDrop={onItemDrop(idx)}
                   onClick={() => setSelectedItemId(it.id)}>
                <span className="grip">⋮⋮</span>
                <span className="type-icon"><ItemTypeIcon kind={it.kind} size={10} /></span>
                <span className="item-name">{it.name}</span>
                <span className="item-pos">{it.kind}</span>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

// ───────── Bar inspector ─────────
function BarInspector({ bar, updateBar, defaults, updateDefaults }) {
  const I = Inspector;
  return (
    <>
      <I.InspectorSection title="Bar">
        <I.SegmentedField label="Position" value={bar.position}
          options={["top","bottom"]} onChange={v => updateBar({ position: v })} />
        <I.NumField label="Height" value={bar.height} min={20} max={80}
          onChange={v => updateBar({ height: v })} />
        <I.ColorField label="Color" value={bar.color}
          onChange={v => updateBar({ color: v })} />
        <I.NumField label="Blur radius" value={bar.blur_radius} min={0} max={50}
          onChange={v => updateBar({ blur_radius: v })} />
        <I.NumField label="Corner radius" value={bar.corner_radius} min={0} max={20}
          onChange={v => updateBar({ corner_radius: v })} />
        <I.NumField label="Margin" value={bar.margin} min={0} max={40}
          onChange={v => updateBar({ margin: v })} />
        <I.NumField label="Y offset" value={bar.y_offset} min={-20} max={40}
          onChange={v => updateBar({ y_offset: v })} />
        <I.NumField label="Padding L" value={bar.padding_left} min={0} max={40}
          onChange={v => updateBar({ padding_left: v })} />
        <I.NumField label="Padding R" value={bar.padding_right} min={0} max={40}
          onChange={v => updateBar({ padding_right: v })} />
      </I.InspectorSection>
      <I.InspectorSection title="Border">
        <I.NumField label="Border width" value={bar.border_width} min={0} max={6}
          onChange={v => updateBar({ border_width: v })} />
        <I.ColorField label="Border color" value={bar.border_color}
          onChange={v => updateBar({ border_color: v })} />
      </I.InspectorSection>
      <I.InspectorSection title="Behavior">
        <I.ToggleField label="Sticky" value={bar.sticky}
          onChange={v => updateBar({ sticky: v })} />
        <I.ToggleField label="Topmost" value={bar.topmost}
          onChange={v => updateBar({ topmost: v })} />
        <I.ToggleField label="Shadow" value={bar.shadow}
          onChange={v => updateBar({ shadow: v })} />
        <I.ToggleField label="Smooth font" value={bar.font_smoothing}
          onChange={v => updateBar({ font_smoothing: v })} />
      </I.InspectorSection>
      <I.InspectorSection title="Defaults — Fonts" defaultOpen={false}>
        <I.FontField label="Icon font" value={defaults.icon_font}
          onChange={v => updateDefaults({ icon_font: v })} />
        <I.FontField label="Label font" value={defaults.label_font}
          onChange={v => updateDefaults({ label_font: v })} />
        <I.ColorField label="Icon color" value={defaults.icon_color}
          onChange={v => updateDefaults({ icon_color: v })} />
        <I.ColorField label="Label color" value={defaults.label_color}
          onChange={v => updateDefaults({ label_color: v })} />
      </I.InspectorSection>
      <I.InspectorSection title="Defaults — Background" defaultOpen={false}>
        <I.ToggleField label="Drawing" value={defaults.bg_drawing}
          onChange={v => updateDefaults({ bg_drawing: v })} />
        <I.ColorField label="BG color" value={defaults.bg_color}
          onChange={v => updateDefaults({ bg_color: v })} />
        <I.NumField label="Corner radius" value={defaults.bg_corner_radius} min={0} max={20}
          onChange={v => updateDefaults({ bg_corner_radius: v })} />
        <I.NumField label="BG height" value={defaults.bg_height} min={10} max={60}
          onChange={v => updateDefaults({ bg_height: v })} />
      </I.InspectorSection>
      <I.InspectorSection title="Defaults — Padding" defaultOpen={false}>
        <I.NumField label="Pad left" value={defaults.padding_left} min={0} max={20}
          onChange={v => updateDefaults({ padding_left: v })} />
        <I.NumField label="Pad right" value={defaults.padding_right} min={0} max={20}
          onChange={v => updateDefaults({ padding_right: v })} />
        <I.NumField label="Icon pad L" value={defaults.icon_padding_left} min={0} max={20}
          onChange={v => updateDefaults({ icon_padding_left: v })} />
        <I.NumField label="Icon pad R" value={defaults.icon_padding_right} min={0} max={20}
          onChange={v => updateDefaults({ icon_padding_right: v })} />
        <I.NumField label="Label pad L" value={defaults.label_padding_left} min={0} max={20}
          onChange={v => updateDefaults({ label_padding_left: v })} />
        <I.NumField label="Label pad R" value={defaults.label_padding_right} min={0} max={20}
          onChange={v => updateDefaults({ label_padding_right: v })} />
      </I.InspectorSection>
    </>
  );
}

// ───────── Item inspector ─────────
function ItemInspector({ item, updateItem, removeItem, duplicate }) {
  const I = Inspector;
  const u = (patch) => updateItem(item.id, patch);

  return (
    <>
      <I.InspectorSection title="Identity">
        <I.TextField label="Name" value={item.name}
          onChange={v => u({ name: v.replace(/\s+/g, "_") })}
          placeholder="item_name" />
        <I.SelectField label="Type" value={item.kind}
          onChange={v => {
            const tdef = TYPES[v];
            if (!tdef) return;
            const def = tdef.defaults();
            u({ kind: v, type: def.type, icon: def.icon, label: def.label,
                previewLabel: def.previewLabel, script: def.script,
                subscribe: def.subscribe, update_freq: def.update_freq,
                showLabel: def.showLabel });
          }}
          options={Object.entries(TYPES).map(([k, t]) => ({ value: k, label: t.label }))} />
        <I.SegmentedField label="Position" value={item.position}
          options={["left","center","right"]}
          onChange={v => u({ position: v })} />
      </I.InspectorSection>

      {item.kind === "spaces" && (
        <I.InspectorSection title="Spaces">
          <I.NumField label="Count" value={item.spaceCount} min={1} max={10}
            onChange={v => {
              const icons = Array.from({ length: v }, (_, i) => item.icons[i] || String(i + 1));
              u({ spaceCount: v, icons, activeSpace: Math.min(item.activeSpace, v) });
            }} />
          <I.NumField label="Active" value={item.activeSpace} min={1} max={item.spaceCount}
            onChange={v => u({ activeSpace: v })} />
          <div className="field-stack">
            <label>Icons</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4 }}>
              {item.icons.map((icon, i) => (
                <input key={i} type="text" value={icon} maxLength={4}
                  style={{ textAlign: "center" }}
                  onChange={e => {
                    const next = [...item.icons];
                    next[i] = e.target.value;
                    u({ icons: next });
                  }} />
              ))}
            </div>
          </div>
        </I.InspectorSection>
      )}

      {item.kind !== "spaces" && (
        <I.InspectorSection title="Content">
          <I.TextField label="Icon" value={item.icon}
            onChange={v => u({ icon: v })}
            placeholder="Nerd Font glyph" />
          <I.TextField label="Label" value={item.label}
            onChange={v => u({ label: v })}
            placeholder="text" />
          <I.ToggleField label="Show label"
            value={item.showLabel !== false}
            onChange={v => u({ showLabel: v })} />
        </I.InspectorSection>
      )}

      <I.InspectorSection title="Colors">
        <I.ColorField label="Icon" value={item.icon_color}
          onChange={v => u({ icon_color: v })} />
        <I.ColorField label="Label" value={item.label_color}
          onChange={v => u({ label_color: v })} />
      </I.InspectorSection>

      <I.InspectorSection title="Background" defaultOpen={false}>
        <I.ToggleField label="Drawing"
          value={item.bg_drawing !== undefined ? item.bg_drawing : false}
          onChange={v => u({ bg_drawing: v })} />
        <I.ColorField label="Color" value={item.bg_color}
          onChange={v => u({ bg_color: v })} />
        <I.NumField label="Corner radius" value={item.bg_corner_radius ?? 4} min={0} max={20}
          onChange={v => u({ bg_corner_radius: v })} />
        <I.NumField label="Height" value={item.bg_height ?? 24} min={10} max={50}
          onChange={v => u({ bg_height: v })} />
      </I.InspectorSection>

      <I.InspectorSection title="Padding" defaultOpen={false}>
        <I.NumField label="Pad left" value={item.padding_left ?? 5} min={0} max={20}
          onChange={v => u({ padding_left: v })} />
        <I.NumField label="Pad right" value={item.padding_right ?? 5} min={0} max={20}
          onChange={v => u({ padding_right: v })} />
      </I.InspectorSection>

      {(item.update_freq !== undefined || item.script !== undefined) && (
        <I.InspectorSection title="Script" defaultOpen={false}>
          {item.update_freq !== undefined && (
            <I.NumField label="Update freq (s)" value={item.update_freq} min={0} max={3600}
              onChange={v => u({ update_freq: v })} />
          )}
          {item.subscribe && (
            <I.TextField label="Subscribe"
              value={(item.subscribe || []).join(" ")}
              onChange={v => u({ subscribe: v.split(/\s+/).filter(Boolean) })} />
          )}
          {item.script !== undefined && (
            <div className="field-stack">
              <label>Script (plugins/{item.name}.sh)</label>
              <textarea rows={6} value={item.script || ""}
                onChange={e => u({ script: e.target.value })}
                style={{ fontSize: 10, lineHeight: 1.4 }} />
            </div>
          )}
        </I.InspectorSection>
      )}

      <div style={{ padding: 12, display: "flex", gap: 6 }}>
        <button className="btn" style={{
          flex: 1, padding: "6px", border: "1px solid var(--line-2)",
          background: "var(--bg-2)", color: "var(--text)", borderRadius: 4,
          fontSize: 11, fontFamily: "var(--mono)", cursor: "pointer"
        }} onClick={duplicate}>Duplicate</button>
        <button className="btn" style={{
          flex: 1, padding: "6px", border: "1px solid var(--bad)",
          background: "transparent", color: "var(--bad)", borderRadius: 4,
          fontSize: 11, fontFamily: "var(--mono)", cursor: "pointer"
        }} onClick={removeItem}>Delete</button>
      </div>
    </>
  );
}

// ───────── Mock desktop ─────────
function MockDesktop() {
  return (
    <>
      <div className="mock-window" style={{
        left: "8%", top: "20%", width: "44%", height: "60%",
      }}>
        <div className="mw-titlebar">
          <div className="mw-dot r" /><div className="mw-dot y" /><div className="mw-dot g" />
          <div className="mw-title">README.md — Code</div>
        </div>
        <div style={{ padding: 16, fontFamily: "var(--mono)", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>
          <div style={{ color: "rgba(255,255,255,0.85)" }}># SketchyBar</div>
          <div>A highly customizable macOS status bar replacement.</div>
          <div style={{ marginTop: 12, color: "#86efac" }}>function configure() {`{`}</div>
          <div style={{ paddingLeft: 16 }}>const bar = new Bar()</div>
          <div style={{ paddingLeft: 16 }}>bar.setHeight(32)</div>
          <div style={{ paddingLeft: 16 }}>return bar</div>
          <div style={{ color: "#86efac" }}>{`}`}</div>
        </div>
      </div>
      <div className="mock-window" style={{
        left: "55%", top: "30%", width: "38%", height: "50%",
      }}>
        <div className="mw-titlebar">
          <div className="mw-dot r" /><div className="mw-dot y" /><div className="mw-dot g" />
          <div className="mw-title">Terminal</div>
        </div>
        <div style={{ padding: 12, fontFamily: "var(--mono)", fontSize: 10, color: "rgba(255,255,255,0.7)", lineHeight: 1.7 }}>
          <div><span style={{ color: "#86efac" }}>$</span> brew install felixkratz/formulae/sketchybar</div>
          <div style={{ color: "rgba(255,255,255,0.4)" }}>==&gt; Downloading...</div>
          <div style={{ color: "rgba(255,255,255,0.4)" }}>==&gt; Installing sketchybar</div>
          <div style={{ color: "#86efac" }}>🍺 /opt/homebrew/Cellar/sketchybar/2.21.0</div>
          <div><span style={{ color: "#86efac" }}>$</span> brew services start sketchybar</div>
          <div style={{ color: "#86efac" }}>==&gt; Successfully started!</div>
          <div><span style={{ color: "#86efac" }}>$</span> _</div>
        </div>
      </div>
    </>
  );
}

// ───────── Preset Gallery ─────────
function PresetGallery({ onClose, onPick, currentId }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-h">
          <div>
            <h2>Preset Gallery</h2>
            <div className="sub">Pick a starting point — fully editable after</div>
          </div>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        <div className="modal-body">
          <div className="preset-grid">
            {SBPresets.map(p => {
              const s = p.build();
              return (
                <div key={p.id} className="preset-card"
                     style={{ borderColor: currentId === p.id ? "var(--accent)" : undefined }}
                     onClick={() => onPick(p.id)}>
                  <div className="pc-preview" style={{
                    background: argbHexToCss("0xff111316"),
                    position: "relative",
                  }}>
                    <div style={{ position: "absolute", inset: 0, background:
                      "radial-gradient(ellipse at 30% 40%, rgba(124,92,255,0.25), transparent 50%), radial-gradient(ellipse at 70% 70%, rgba(93,212,255,0.18), transparent 50%)"
                    }} />
                    <div style={{ position: "absolute", left: 8, right: 8, top: 8 }}>
                      <PresetMiniBar state={s} />
                    </div>
                  </div>
                  <div className="pc-meta">
                    <div className="pc-name">{p.name}</div>
                    <div className="pc-desc">{p.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function PresetMiniBar({ state }) {
  // Render a scaled-down preview of the bar
  const { bar, defaults, items } = state;
  const left = items.filter(i => i.position === "left");
  const center = items.filter(i => i.position === "center");
  const right = items.filter(i => i.position === "right");

  return (
    <div style={{
      height: bar.height + "px",
      background: argbHexToCss(bar.color),
      borderRadius: (bar.corner_radius || 0) + "px",
      border: bar.border_width ? `${bar.border_width}px solid ${argbHexToCss(bar.border_color || "0xff000000")}` : "0",
      display: "flex",
      alignItems: "center",
      paddingLeft: (bar.padding_left || 0) + "px",
      paddingRight: (bar.padding_right || 0) + "px",
      transform: "scale(0.85)",
      transformOrigin: "left top",
      width: "118%",
    }}>
      <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
        {left.slice(0, 3).map(it => <BarItemView key={it.id} item={it} defaults={defaults} />)}
      </div>
      <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
        {center.slice(0, 1).map(it => <BarItemView key={it.id} item={it} defaults={defaults} />)}
      </div>
      <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
        {right.slice(0, 4).map(it => <BarItemView key={it.id} item={it} defaults={defaults} />)}
      </div>
    </div>
  );
}

// ───────── Export Modal ─────────
function ExportModal({ onClose, generated, state, downloadZip, copyRc, activeTab, setTab }) {
  const { rc, plugins } = generated;
  const [shownPlugin, setShownPlugin] = useS(Object.keys(plugins)[0] || null);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-h">
          <div>
            <h2>Export Configuration</h2>
            <div className="sub">~/.config/sketchybar/ — drop in &amp; reload</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn" onClick={copyRc}>Copy rc</button>
            <button className="btn primary" onClick={downloadZip}>Download .zip</button>
            <button className="btn" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="modal-body">
          <div className="tabs-row">
            <div className={`tab ${activeTab === "rc" ? "on" : ""}`} onClick={() => setTab("rc")}>sketchybarrc</div>
            <div className={`tab ${activeTab === "plugins" ? "on" : ""}`} onClick={() => setTab("plugins")}>plugins/ ({Object.keys(plugins).length})</div>
            <div className={`tab ${activeTab === "tree" ? "on" : ""}`} onClick={() => setTab("tree")}>file tree</div>
            <div className={`tab ${activeTab === "install" ? "on" : ""}`} onClick={() => setTab("install")}>install</div>
          </div>
          {activeTab === "rc" && (
            <pre className="code-block" dangerouslySetInnerHTML={{ __html: highlight(rc) }} />
          )}
          {activeTab === "plugins" && (
            <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 8 }}>
              <div>
                {Object.keys(plugins).map(k => (
                  <div key={k} className="item-row"
                       onClick={() => setShownPlugin(k)}
                       style={{ background: shownPlugin === k ? "var(--bg-2)" : undefined }}>
                    <span className="item-name">{k}</span>
                  </div>
                ))}
                {Object.keys(plugins).length === 0 && (
                  <div className="empty-state">No plugin scripts</div>
                )}
              </div>
              <pre className="code-block" dangerouslySetInnerHTML={{
                __html: shownPlugin ? highlight(plugins[shownPlugin]) : ""
              }} />
            </div>
          )}
          {activeTab === "tree" && (
            <pre className="code-block">
{`~/.config/sketchybar/
├── sketchybarrc          ${rc.split("\n").length} lines
└── plugins/
${Object.keys(plugins).map((k, i, arr) => `    ${i === arr.length - 1 ? "└──" : "├──"} ${k}`).join("\n")}`}
            </pre>
          )}
          {activeTab === "install" && (
            <pre className="code-block">
{`# 1. Install SketchyBar (if needed)
brew tap FelixKratz/formulae
brew install sketchybar

# 2. Get a Nerd Font (used by default)
brew install --cask sf-symbols
brew install --cask font-hack-nerd-font

# 3. Unzip the exported config to:
~/.config/sketchybar/

# 4. Make scripts executable
chmod +x ~/.config/sketchybar/sketchybarrc
chmod +x ~/.config/sketchybar/plugins/*.sh

# 5. Start SketchyBar
brew services start sketchybar
# or run in foreground:
sketchybar`}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}

function highlight(code) {
  if (!code) return "";
  return code
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/(^|\n)(#.*)/g, '$1<span class="cmt">$2</span>')
    .replace(/(sketchybar|--bar|--default|--add|--set|--subscribe|--update|--remove|for|do|done|if|then|fi|case|esac)\b/g, '<span class="kw">$1</span>')
    .replace(/("(?:[^"\\\n]|\\.)*")/g, '<span class="str">$1</span>')
    .replace(/\b(0x[0-9a-fA-F]+)\b/g, '<span class="num">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="num">$1</span>')
    .replace(/(\$[A-Z_]+|\$\{[^}]+\})/g, '<span class="arg">$1</span>');
}

// ───────── Import Modal ─────────
function ImportModal({ onClose, text, setText, onImport }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 720 }}>
        <div className="modal-h">
          <div>
            <h2>Import sketchybarrc</h2>
            <div className="sub">Paste your existing config — items will be parsed back</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn primary" onClick={onImport} disabled={!text.trim()}>Import</button>
            <button className="btn" onClick={onClose}>Close</button>
          </div>
        </div>
        <div className="modal-body">
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={20}
            placeholder={`#!/bin/bash\n\nsketchybar --bar height=32 position=top color=0xff000000\n\nsketchybar --default ...\n\nsketchybar --add item clock right --set clock ...`}
            style={{ fontFamily: "var(--mono)", fontSize: 11, lineHeight: 1.5, minHeight: 340 }}
          />
          <div style={{ marginTop: 8, fontSize: 11, color: "var(--text-3)", fontFamily: "var(--mono)" }}>
            Best-effort parsing: bar/default props, item names, positions, icons, labels, colors, padding, update_freq.
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
