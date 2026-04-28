/* Bar renderer + preview components. */
import React from 'react';
import { argbHexToCss } from '../lib/sb-types';

const argbToCss = (hex) => argbHexToCss(hex);

export function ItemTypeIcon({ kind, size = 12 }) {
  const map = {
    clock: "🕐",
    battery: "🔋",
    wifi: "📶",
    volume: "🔊",
    cpu: "🖥",
    memory: "▦",
    spaces: "⊟",
    front_app: "▢",
    media: "♪",
    calendar: "📅",
    custom: "⚙",
    static: "•",
    separator: "│",
  };
  return <span style={{ fontSize: size, lineHeight: 1 }}>{map[kind] || "?"}</span>;
}

// Render a single item inside the bar
export function BarItemView({ item, defaults, selected, onSelect, onDoubleClick }) {
  if (item.kind === "spaces") {
    return (
      <div className={`sb-item sb-spaces ${selected ? "selected" : ""}`}
           onClick={(e) => { e.stopPropagation(); onSelect && onSelect(item.id); }}>
        {item.icons.map((icon, i) => {
          const active = (i + 1) === item.activeSpace;
          const bgC = item.bg_color || defaults.bg_color;
          const bgDrawing = active;
          return (
            <span key={i} className="sb-bg" style={{
              background: bgDrawing ? argbToCss(bgC) : "transparent",
              borderRadius: (item.bg_corner_radius ?? defaults.bg_corner_radius) + "px",
              height: (item.bg_height ?? defaults.bg_height) + "px",
              padding: "0 8px",
              marginRight: "2px",
            }}>
              <span style={{
                color: active ? argbToCss(item.icon_color || "0xff000000") : argbToCss(defaults.icon_color),
                fontSize: parseFontSize(defaults.icon_font),
                fontWeight: 600,
              }}>{icon}</span>
            </span>
          );
        })}
      </div>
    );
  }

  if (item.kind === "separator") {
    return (
      <div className={`sb-item ${selected ? "selected" : ""}`}
           onClick={(e) => { e.stopPropagation(); onSelect && onSelect(item.id); }}
           onDoubleClick={onDoubleClick}>
        <span style={{
          color: argbToCss(item.icon_color || defaults.icon_color),
          padding: "0 6px",
          fontSize: parseFontSize(defaults.icon_font),
          opacity: 0.5,
        }}>{item.icon || "│"}</span>
      </div>
    );
  }

  // Standard item: icon + label optionally wrapped in background
  const showLabel = item.showLabel !== false && item.label;
  const showIcon = !!item.icon;
  const bgDraws = item.bg_drawing !== undefined ? item.bg_drawing : defaults.bg_drawing;
  const bgColor = item.bg_color || defaults.bg_color;
  const bgRadius = item.bg_corner_radius ?? defaults.bg_corner_radius;
  const bgHeight = item.bg_height ?? defaults.bg_height;
  const padL = item.padding_left ?? defaults.padding_left;
  const padR = item.padding_right ?? defaults.padding_right;

  const iconColor = item.icon_color || defaults.icon_color;
  const labelColor = item.label_color || defaults.label_color;

  const labelText = item.previewLabel ? item.previewLabel() : item.label;

  return (
    <div className={`sb-item ${selected ? "selected" : ""}`}
         style={{ paddingLeft: padL + "px", paddingRight: padR + "px" }}
         onClick={(e) => { e.stopPropagation(); onSelect && onSelect(item.id); }}
         onDoubleClick={onDoubleClick}>
      <span className="sb-bg" style={{
        background: bgDraws ? argbToCss(bgColor) : "transparent",
        borderRadius: bgRadius + "px",
        height: bgHeight + "px",
        padding: "0",
        display: "inline-flex",
        alignItems: "center",
      }}>
        {showIcon && (
          <span className="sb-icon" style={{
            color: argbToCss(iconColor),
            paddingLeft: defaults.icon_padding_left + "px",
            paddingRight: defaults.icon_padding_right + "px",
            fontSize: parseFontSize(defaults.icon_font),
            fontWeight: parseFontWeight(defaults.icon_font),
          }}>{item.icon}</span>
        )}
        {showLabel && (
          <span className="sb-label" style={{
            color: argbToCss(labelColor),
            paddingLeft: (showIcon ? defaults.label_padding_left : Math.max(defaults.label_padding_left, 8)) + "px",
            paddingRight: defaults.label_padding_right + "px",
            fontSize: parseFontSize(defaults.label_font),
            fontWeight: parseFontWeight(defaults.label_font),
          }}>{labelText}</span>
        )}
      </span>
    </div>
  );
}

export function parseFontSize(font) {
  if (!font) return 13;
  const m = String(font).match(/:([\d.]+)$/);
  return m ? parseFloat(m[1]) : 13;
}
function parseFontWeight(font) {
  if (!font) return 500;
  const f = String(font).toLowerCase();
  if (f.includes("bold")) return 700;
  if (f.includes("semibold")) return 600;
  if (f.includes("medium")) return 500;
  if (f.includes("light")) return 300;
  return 400;
}

export function BarPreview({ state, selectedItemId, onSelectItem, onItemDoubleClick, onBarClick, hasNotch, dropTarget, onItemDragOver, onItemDrop }) {
  const { bar, defaults, items } = state;
  const left = items.filter(i => i.position === "left");
  const center = items.filter(i => i.position === "center");
  const right = items.filter(i => i.position === "right");

  // Bar style
  const barStyle = {
    height: bar.height + "px",
    background: argbToCss(bar.color),
    borderRadius: (bar.corner_radius || 0) + "px",
    border: bar.border_width ? `${bar.border_width}px solid ${argbToCss(bar.border_color || "0xff000000")}` : "0",
    marginLeft: (bar.margin || 0) + "px",
    marginRight: (bar.margin || 0) + "px",
    marginTop: (bar.y_offset || 0) + "px",
    paddingLeft: (bar.padding_left || 0) + "px",
    paddingRight: (bar.padding_right || 0) + "px",
    backdropFilter: bar.blur_radius ? `blur(${bar.blur_radius / 2}px)` : "none",
    WebkitBackdropFilter: bar.blur_radius ? `blur(${bar.blur_radius / 2}px)` : "none",
    boxShadow: bar.shadow ? "0 6px 20px rgba(0,0,0,0.4)" : "none",
    width: bar.margin ? `calc(100% - ${bar.margin * 2}px)` : "100%",
  };

  const renderSide = (label, list) => (
    <div className={`sb-side ${label}`}
         onDragOver={(e) => { e.preventDefault(); onItemDragOver && onItemDragOver(label, e); }}
         onDrop={(e) => { e.preventDefault(); onItemDrop && onItemDrop(label, e); }}
         onClick={(e) => { e.stopPropagation(); onBarClick && onBarClick(label); }}>
      {list.length === 0 && (
        <span style={{
          fontSize: 9, color: "rgba(255,255,255,0.25)", fontFamily: "var(--mono)",
          padding: "0 8px", letterSpacing: "0.05em", textTransform: "uppercase"
        }}>{label}</span>
      )}
      {list.map(item => (
        <BarItemView
          key={item.id}
          item={item}
          defaults={defaults}
          selected={selectedItemId === item.id}
          onSelect={onSelectItem}
          onDoubleClick={(e) => { e.stopPropagation(); onItemDoubleClick && onItemDoubleClick(item.id); }}
        />
      ))}
    </div>
  );

  return (
    <div className={`bar-layer ${bar.position === "bottom" ? "bottom" : "top"}`}>
      <div className={`sb-bar ${hasNotch ? "notched" : ""}`} style={barStyle}>
        {hasNotch ? (
          <>
            {renderSide("left", left)}
            <div className="sb-notch" />
            {renderSide("right", [...center, ...right])}
          </>
        ) : (
          <>
            {renderSide("left", left)}
            {renderSide("center", center)}
            {renderSide("right", right)}
          </>
        )}
      </div>
    </div>
  );
}
