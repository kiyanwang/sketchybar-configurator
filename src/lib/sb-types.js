/* SketchyBar item type catalog + defaults + script generators */

// ARGB hex helpers
export function rgbaToArgbHex({ r, g, b, a }) {
  const to2 = (n) => Math.round(n).toString(16).padStart(2, "0");
  return "0x" + to2(a * 255) + to2(r) + to2(g) + to2(b);
}
export function argbHexToCss(hex) {
  if (!hex || typeof hex !== "string") return "rgba(0,0,0,0)";
  let h = hex.replace(/^0x/i, "").replace(/^#/, "");
  if (h.length === 6) h = "ff" + h;
  if (h.length !== 8) return "rgba(0,0,0,0)";
  const a = parseInt(h.slice(0, 2), 16) / 255;
  const r = parseInt(h.slice(2, 4), 16);
  const g = parseInt(h.slice(4, 6), 16);
  const b = parseInt(h.slice(6, 8), 16);
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}
export function cssToArgb(css) {
  // accepts #rrggbb or rgba()
  if (css.startsWith("#")) {
    const h = css.slice(1);
    return "0xff" + h.toLowerCase();
  }
  const m = css.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const parts = m[1].split(",").map((s) => parseFloat(s.trim()));
    const [r, g, b, a = 1] = parts;
    return rgbaToArgbHex({ r, g, b, a });
  }
  return "0xff000000";
}

// Sketchybar item types catalog
export const TYPES = {
  clock: {
    label: "Clock",
    glyph: "",
    defaults: () => ({
      name: "clock",
      type: "item",
      position: "right",
      icon: "",
      label: "12:34",
      update_freq: 10,
      previewLabel: () => {
        const d = new Date();
        return `${d.getHours().toString().padStart(2,"0")}:${d.getMinutes().toString().padStart(2,"0")}`;
      },
      script: `#!/bin/bash\nsketchybar --set $NAME label="$(date '+%H:%M')"\n`,
    }),
  },
  battery: {
    label: "Battery",
    glyph: "",
    defaults: () => ({
      name: "battery",
      type: "item",
      position: "right",
      icon: "",
      label: "84%",
      update_freq: 120,
      subscribe: ["system_woke", "power_source_change"],
      previewLabel: () => "84%",
      script: `#!/bin/bash\nPERCENTAGE=$(pmset -g batt | grep -Eo "\\d+%" | cut -d% -f1)\nCHARGING=$(pmset -g batt | grep 'AC Power')\n\nif [ "$PERCENTAGE" = "" ]; then exit 0; fi\n\ncase "\${PERCENTAGE}" in\n  9[0-9]|100) ICON="" ;;\n  [6-8][0-9]) ICON="" ;;\n  [3-5][0-9]) ICON="" ;;\n  [1-2][0-9])  ICON="" ;;\n  *)           ICON="" ;;\nesac\n\nif [[ "$CHARGING" != "" ]]; then ICON=""; fi\n\nsketchybar --set $NAME icon="$ICON" label="\${PERCENTAGE}%"\n`,
    }),
  },
  wifi: {
    label: "Wi-Fi",
    glyph: "",
    defaults: () => ({
      name: "wifi",
      type: "item",
      position: "right",
      icon: "",
      label: "Network",
      subscribe: ["wifi_change"],
      previewLabel: () => "MyNetwork",
      script: `#!/bin/bash\nSSID=$(networksetup -getairportnetwork en0 | awk -F': ' '{print $2}')\nif [ "$SSID" = "" ] || [ "$SSID" = "You are not associated with an AirPort network." ]; then\n  sketchybar --set $NAME icon="" label="Off"\nelse\n  sketchybar --set $NAME icon="" label="$SSID"\nfi\n`,
    }),
  },
  volume: {
    label: "Volume",
    glyph: "",
    defaults: () => ({
      name: "volume",
      type: "item",
      position: "right",
      icon: "",
      label: "60",
      subscribe: ["volume_change"],
      previewLabel: () => "60",
      script: `#!/bin/bash\nVOLUME="$INFO"\ncase $VOLUME in\n  [6-9][0-9]|100) ICON="" ;;\n  [3-5][0-9]) ICON="" ;;\n  [1-9]|[1-2][0-9]) ICON="" ;;\n  *) ICON="" ;;\nesac\nsketchybar --set $NAME icon="$ICON" label="$VOLUME"\n`,
    }),
  },
  cpu: {
    label: "CPU",
    glyph: "",
    defaults: () => ({
      name: "cpu",
      type: "item",
      position: "right",
      icon: "",
      label: "12%",
      update_freq: 2,
      previewLabel: () => "12%",
      script: `#!/bin/bash\nCORE_COUNT=$(sysctl -n machdep.cpu.thread_count)\nCPU_INFO=$(ps -eo pcpu,user)\nCPU_SYS=$(echo "$CPU_INFO" | grep -v $(whoami) | sed "s/[^ 0-9\\.]//g" | awk "{sum+=\\$1} END {print sum/(100.0 * $CORE_COUNT)}")\nCPU_USER=$(echo "$CPU_INFO" | grep $(whoami) | sed "s/[^ 0-9\\.]//g" | awk "{sum+=\\$1} END {print sum/(100.0 * $CORE_COUNT)}")\nCPU_TOTAL=$(echo "$CPU_USER $CPU_SYS" | awk "{printf \\"%.0f\\", (\\$1 + \\$2)*100}")\nsketchybar --set $NAME label="\${CPU_TOTAL}%"\n`,
    }),
  },
  memory: {
    label: "Memory",
    glyph: "",
    defaults: () => ({
      name: "memory",
      type: "item",
      position: "right",
      icon: "",
      label: "8.4G",
      update_freq: 5,
      previewLabel: () => "8.4G",
      script: `#!/bin/bash\nMEM=$(memory_pressure | grep "System-wide memory free percentage:" | awk '{print 100 - $5}')\nsketchybar --set $NAME label="\${MEM}%"\n`,
    }),
  },
  spaces: {
    label: "Spaces",
    glyph: "",
    isMultiple: true,
    defaults: () => ({
      name: "spaces",
      type: "spaces",
      position: "left",
      spaceCount: 5,
      activeSpace: 1,
      icons: ["1", "2", "3", "4", "5"],
      script: `#!/bin/bash\nif [ "$SELECTED" = "true" ]; then\n  sketchybar --set $NAME background.drawing=on icon.color=0xff000000\nelse\n  sketchybar --set $NAME background.drawing=off icon.color=0xffffffff\nfi\n`,
    }),
  },
  front_app: {
    label: "Front App",
    glyph: "",
    defaults: () => ({
      name: "front_app",
      type: "item",
      position: "left",
      icon: "",
      label: "Finder",
      subscribe: ["front_app_switched"],
      previewLabel: () => "Finder",
      script: `#!/bin/bash\nif [ "$SENDER" = "front_app_switched" ]; then\n  sketchybar --set $NAME label="$INFO"\nfi\n`,
    }),
  },
  media: {
    label: "Media",
    glyph: "",
    defaults: () => ({
      name: "media",
      type: "item",
      position: "center",
      icon: "",
      label: "Now Playing",
      subscribe: ["media_change"],
      previewLabel: () => "Midnight City — M83",
      script: `#!/bin/bash\nif [ "$SENDER" = "media_change" ]; then\n  STATE=$(echo "$INFO" | jq -r '.state')\n  if [ "$STATE" = "playing" ]; then\n    TITLE=$(echo "$INFO" | jq -r '.title')\n    ARTIST=$(echo "$INFO" | jq -r '.artist')\n    sketchybar --set $NAME label="$TITLE — $ARTIST" drawing=on\n  else\n    sketchybar --set $NAME drawing=off\n  fi\nfi\n`,
    }),
  },
  calendar: {
    label: "Calendar",
    glyph: "",
    defaults: () => ({
      name: "calendar",
      type: "item",
      position: "right",
      icon: "",
      label: "Mon Apr 28",
      update_freq: 30,
      previewLabel: () => "Mon Apr 28",
      script: `#!/bin/bash\nsketchybar --set $NAME label="$(date '+%a %b %d')"\n`,
    }),
  },
  custom: {
    label: "Custom Script",
    glyph: "",
    defaults: () => ({
      name: "custom",
      type: "item",
      position: "right",
      icon: "",
      label: "value",
      update_freq: 30,
      previewLabel: () => "value",
      script: `#!/bin/bash\n# Replace this with your own logic. Output is set as label.\nsketchybar --set $NAME label="$(echo hello)"\n`,
    }),
  },
  static: {
    label: "Static",
    glyph: "",
    defaults: () => ({
      name: "label",
      type: "item",
      position: "left",
      icon: "",
      label: "•",
      showLabel: false,
      previewLabel: () => "•",
    }),
  },
  separator: {
    label: "Separator",
    glyph: "│",
    defaults: () => ({
      name: "separator",
      type: "item",
      position: "left",
      icon: "│",
      showLabel: false,
      previewLabel: () => "",
    }),
  },
};

// Generate a sketchybarrc + per-item plugin scripts
export function generateConfig(state) {
  const { bar, defaults, items } = state;
  const lines = [];
  lines.push("#!/bin/bash");
  lines.push("");
  lines.push("# SketchyBar configuration generated by SketchyBar Configurator");
  lines.push("PLUGIN_DIR=\"$CONFIG_DIR/plugins\"");
  lines.push("");
  lines.push("##### Bar Appearance #####");
  lines.push("sketchybar --bar \\");
  const barProps = [
    ["height", bar.height],
    ["position", bar.position],
    ["color", bar.color],
    ["border_color", bar.border_color],
    ["border_width", bar.border_width],
    ["corner_radius", bar.corner_radius],
    ["blur_radius", bar.blur_radius],
    ["margin", bar.margin],
    ["y_offset", bar.y_offset],
    ["padding_left", bar.padding_left],
    ["padding_right", bar.padding_right],
    ["sticky", bar.sticky ? "on" : "off"],
    ["topmost", bar.topmost ? "on" : "off"],
    ["shadow", bar.shadow ? "on" : "off"],
    ["font_smoothing", bar.font_smoothing ? "on" : "off"],
  ].filter(([, v]) => v !== undefined && v !== "");
  barProps.forEach(([k, v], i) => {
    const last = i === barProps.length - 1;
    lines.push(`           ${k}=${v}${last ? "" : " \\"}`);
  });
  lines.push("");
  lines.push("##### Defaults #####");
  lines.push("sketchybar --default \\");
  const defaultProps = [
    ["icon.font", `"${defaults.icon_font}"`],
    ["icon.color", defaults.icon_color],
    ["icon.padding_left", defaults.icon_padding_left],
    ["icon.padding_right", defaults.icon_padding_right],
    ["label.font", `"${defaults.label_font}"`],
    ["label.color", defaults.label_color],
    ["label.padding_left", defaults.label_padding_left],
    ["label.padding_right", defaults.label_padding_right],
    ["padding_left", defaults.padding_left],
    ["padding_right", defaults.padding_right],
    ["background.color", defaults.bg_color],
    ["background.corner_radius", defaults.bg_corner_radius],
    ["background.height", defaults.bg_height],
    ["background.drawing", defaults.bg_drawing ? "on" : "off"],
  ].filter(([, v]) => v !== undefined && v !== "");
  defaultProps.forEach(([k, v], i) => {
    const last = i === defaultProps.length - 1;
    lines.push(`           ${k}=${v}${last ? "" : " \\"}`);
  });
  lines.push("");

  // Per-item commands
  const pluginFiles = {}; // name -> script content

  items.forEach((it) => {
    const t = TYPES[it.kind];
    if (!t) return;
    lines.push(`##### ${t.label}: ${it.name} #####`);
    if (it.kind === "spaces") {
      lines.push(`SPACE_ICONS=(${it.icons.map((s) => `"${s}"`).join(" ")})`);
      lines.push(`for i in "\${!SPACE_ICONS[@]}"`);
      lines.push(`do`);
      lines.push(`  sid=$(($i+1))`);
      lines.push(`  sketchybar --add space space.$sid ${it.position} \\`);
      lines.push(`             --set space.$sid space=$sid \\`);
      lines.push(`                              icon=\${SPACE_ICONS[i]} \\`);
      if (it.bg_color) lines.push(`                              background.color=${it.bg_color} \\`);
      if (it.bg_corner_radius != null) lines.push(`                              background.corner_radius=${it.bg_corner_radius} \\`);
      if (it.bg_height != null) lines.push(`                              background.height=${it.bg_height} \\`);
      lines.push(`                              label.drawing=off \\`);
      lines.push(`                              script="$PLUGIN_DIR/space.sh" \\`);
      lines.push(`                              click_script="yabai -m space --focus $sid"`);
      lines.push(`done`);
      lines.push("");
      if (it.script) pluginFiles["space.sh"] = it.script;
    } else {
      const itemKind = it.type || "item";
      lines.push(`sketchybar --add ${itemKind} ${it.name} ${it.position} \\`);
      const props = [];
      if (it.icon !== undefined && it.icon !== "") props.push(["icon", `"${it.icon}"`]);
      if (it.label !== undefined && it.showLabel !== false && it.label !== "") props.push(["label", `"${it.label}"`]);
      if (it.showLabel === false) props.push(["label.drawing", "off"]);
      if (it.icon_color) props.push(["icon.color", it.icon_color]);
      if (it.label_color) props.push(["label.color", it.label_color]);
      if (it.bg_color) props.push(["background.color", it.bg_color]);
      if (it.bg_corner_radius != null) props.push(["background.corner_radius", it.bg_corner_radius]);
      if (it.bg_height != null) props.push(["background.height", it.bg_height]);
      if (it.bg_drawing !== undefined) props.push(["background.drawing", it.bg_drawing ? "on" : "off"]);
      if (it.padding_left != null) props.push(["padding_left", it.padding_left]);
      if (it.padding_right != null) props.push(["padding_right", it.padding_right]);
      if (it.update_freq) props.push(["update_freq", it.update_freq]);
      if (it.script) props.push(["script", `"$PLUGIN_DIR/${it.name}.sh"`]);
      if (it.click_script) props.push(["click_script", `"${it.click_script}"`]);
      props.forEach(([k, v], i) => {
        const last = i === props.length - 1 && !(it.subscribe && it.subscribe.length);
        lines.push(`           --set ${i === 0 ? "" : "      "}${k}=${v}${last ? "" : " \\"}`);
      });
      if (it.subscribe && it.subscribe.length) {
        lines.push(`           --subscribe ${it.name} ${it.subscribe.join(" ")}`);
      }
      lines.push("");
      if (it.script) pluginFiles[`${it.name}.sh`] = it.script;
    }
  });

  lines.push("##### Force update #####");
  lines.push("sketchybar --update");
  lines.push("");

  return { rc: lines.join("\n"), plugins: pluginFiles };
}

// Parse an existing sketchybarrc back into state (best-effort)
export function parseConfig(text) {
  const items = [];
  let bar = {};
  let defaults = {};

  // Normalize line continuations
  const compact = text.replace(/\\\s*\n\s*/g, " ");
  const cmds = compact.split(/\n+/).map((s) => s.trim()).filter(Boolean);

  const parseProps = (str) => {
    // tokenize: handle key=value with optional quoted value
    const out = {};
    const re = /([\w\.]+)=("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\S+)/g;
    let m;
    while ((m = re.exec(str))) {
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      out[m[1]] = v;
    }
    return out;
  };

  cmds.forEach((cmd) => {
    if (!cmd.startsWith("sketchybar")) return;
    // bar
    let m;
    if ((m = cmd.match(/--bar\s+(.+?)(?:--|\s*$)/))) {
      Object.assign(bar, parseProps(m[1]));
    }
    if ((m = cmd.match(/--default\s+(.+?)(?:--|\s*$)/))) {
      Object.assign(defaults, parseProps(m[1]));
    }
    const adds = [...cmd.matchAll(/--add\s+(item|space|alias|graph|slider|bracket)\s+(\S+)\s+(\S+)/g)];
    adds.forEach((a) => {
      const [, kind, name, position] = a;
      // find a --set <name> ... block in the same cmd
      const setRe = new RegExp(`--set\\s+${name.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\s+([^]+?)(?=--add|--set|--subscribe|$)`);
      const sm = cmd.match(setRe);
      const props = sm ? parseProps(sm[1]) : {};
      // best-effort: detect kind from props/name
      const inferred = inferKind(name, props);
      items.push({
        name,
        position,
        type: kind,
        kind: inferred,
        icon: props.icon || "",
        label: props.label || "",
        showLabel: props["label.drawing"] !== "off",
        icon_color: props["icon.color"],
        label_color: props["label.color"],
        bg_color: props["background.color"],
        bg_corner_radius: props["background.corner_radius"] ? +props["background.corner_radius"] : undefined,
        bg_height: props["background.height"] ? +props["background.height"] : undefined,
        bg_drawing: props["background.drawing"] !== "off",
        padding_left: props.padding_left ? +props.padding_left : undefined,
        padding_right: props.padding_right ? +props.padding_right : undefined,
        update_freq: props.update_freq ? +props.update_freq : undefined,
        previewLabel: () => props.label || "—",
      });
    });
  });

  return {
    bar: {
      height: bar.height ? +bar.height : 32,
      position: bar.position || "top",
      color: bar.color || "0xff000000",
      border_color: bar.border_color,
      border_width: bar.border_width ? +bar.border_width : 0,
      corner_radius: bar.corner_radius ? +bar.corner_radius : 0,
      blur_radius: bar.blur_radius ? +bar.blur_radius : 0,
      margin: bar.margin ? +bar.margin : 0,
      y_offset: bar.y_offset ? +bar.y_offset : 0,
      padding_left: bar.padding_left ? +bar.padding_left : 10,
      padding_right: bar.padding_right ? +bar.padding_right : 10,
      sticky: bar.sticky === "on",
      topmost: bar.topmost === "on",
      shadow: bar.shadow !== "off",
      font_smoothing: bar.font_smoothing === "on",
    },
    defaults: {
      icon_font: defaults["icon.font"] || "Hack Nerd Font:Bold:14.0",
      icon_color: defaults["icon.color"] || "0xffffffff",
      icon_padding_left: defaults["icon.padding_left"] ? +defaults["icon.padding_left"] : 4,
      icon_padding_right: defaults["icon.padding_right"] ? +defaults["icon.padding_right"] : 4,
      label_font: defaults["label.font"] || "Hack Nerd Font:Bold:13.0",
      label_color: defaults["label.color"] || "0xffffffff",
      label_padding_left: defaults["label.padding_left"] ? +defaults["label.padding_left"] : 4,
      label_padding_right: defaults["label.padding_right"] ? +defaults["label.padding_right"] : 4,
      padding_left: defaults.padding_left ? +defaults.padding_left : 5,
      padding_right: defaults.padding_right ? +defaults.padding_right : 5,
      bg_color: defaults["background.color"] || "0x00000000",
      bg_corner_radius: defaults["background.corner_radius"] ? +defaults["background.corner_radius"] : 4,
      bg_height: defaults["background.height"] ? +defaults["background.height"] : 24,
      bg_drawing: defaults["background.drawing"] !== "off",
    },
    items,
  };
}

function inferKind(name, props) {
  const n = name.toLowerCase();
  if (n.includes("clock")) return "clock";
  if (n.includes("battery")) return "battery";
  if (n.includes("wifi") || n.includes("network")) return "wifi";
  if (n.includes("volume")) return "volume";
  if (n.includes("cpu")) return "cpu";
  if (n.includes("mem")) return "memory";
  if (n.includes("space")) return "spaces";
  if (n.includes("front_app") || n.includes("frontapp") || n.includes("app")) return "front_app";
  if (n.includes("media") || n.includes("spotify") || n.includes("music")) return "media";
  if (n.includes("calendar") || n.includes("date")) return "calendar";
  if (n.includes("separator") || n.includes("sep") || n.includes("chevron")) return "separator";
  return "custom";
}
