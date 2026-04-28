/* Preset gallery — curated SketchyBar themes.
 * SBPresets: array of {id, name, desc, build()} where build() returns full state.
 */

// Common defaults used across presets
const baseDefaults = (over = {}) => ({
  icon_font: "Hack Nerd Font:Bold:15.0",
  icon_color: "0xffffffff",
  icon_padding_left: 6,
  icon_padding_right: 4,
  label_font: "Hack Nerd Font:Semibold:13.0",
  label_color: "0xffffffff",
  label_padding_left: 4,
  label_padding_right: 6,
  padding_left: 4,
  padding_right: 4,
  bg_color: "0x00000000",
  bg_corner_radius: 4,
  bg_height: 24,
  bg_drawing: false,
  ...over,
});

function clockItem(over = {}) {
  return {
    id: "clock",
    kind: "clock",
    name: "clock",
    type: "item",
    position: "right",
    icon: "",
    label: "12:34",
    showLabel: true,
    update_freq: 10,
    previewLabel: () => {
      const d = new Date();
      return `${d.getHours().toString().padStart(2,"0")}:${d.getMinutes().toString().padStart(2,"0")}`;
    },
    ...over,
  };
}
function batteryItem(over = {}) {
  return {
    id: "battery",
    kind: "battery",
    name: "battery",
    type: "item",
    position: "right",
    icon: "",
    label: "84%",
    showLabel: true,
    previewLabel: () => "84%",
    subscribe: ["system_woke", "power_source_change"],
    ...over,
  };
}
function wifiItem(over = {}) {
  return {
    id: "wifi",
    kind: "wifi",
    name: "wifi",
    type: "item",
    position: "right",
    icon: "",
    label: "MyNet",
    showLabel: true,
    previewLabel: () => "MyNet",
    subscribe: ["wifi_change"],
    ...over,
  };
}
function volumeItem(over = {}) {
  return {
    id: "volume",
    kind: "volume",
    name: "volume",
    type: "item",
    position: "right",
    icon: "",
    label: "60",
    showLabel: true,
    previewLabel: () => "60",
    subscribe: ["volume_change"],
    ...over,
  };
}
function cpuItem(over = {}) {
  return {
    id: "cpu",
    kind: "cpu",
    name: "cpu",
    type: "item",
    position: "right",
    icon: "",
    label: "12%",
    showLabel: true,
    update_freq: 2,
    previewLabel: () => "12%",
    ...over,
  };
}
function spacesItem(over = {}) {
  return {
    id: "spaces",
    kind: "spaces",
    name: "spaces",
    type: "spaces",
    position: "left",
    spaceCount: 5,
    activeSpace: 1,
    icons: ["1", "2", "3", "4", "5"],
    bg_color: "0x44ffffff",
    bg_corner_radius: 5,
    bg_height: 22,
    ...over,
  };
}
function frontAppItem(over = {}) {
  return {
    id: "front_app",
    kind: "front_app",
    name: "front_app",
    type: "item",
    position: "left",
    icon: "",
    label: "Finder",
    showLabel: true,
    subscribe: ["front_app_switched"],
    previewLabel: () => "Finder",
    ...over,
  };
}
function mediaItem(over = {}) {
  return {
    id: "media",
    kind: "media",
    name: "media",
    type: "item",
    position: "center",
    icon: "",
    label: "Midnight City",
    showLabel: true,
    subscribe: ["media_change"],
    previewLabel: () => "Midnight City — M83",
    ...over,
  };
}
function calendarItem(over = {}) {
  return {
    id: "calendar",
    kind: "calendar",
    name: "calendar",
    type: "item",
    position: "right",
    icon: "",
    label: "Apr 28",
    showLabel: true,
    update_freq: 30,
    previewLabel: () => "Mon Apr 28",
    ...over,
  };
}
function sepItem(name, over = {}) {
  return {
    id: name,
    kind: "separator",
    name,
    type: "item",
    position: "right",
    icon: "│",
    showLabel: false,
    icon_color: "0x44ffffff",
    ...over,
  };
}

export const SBPresets = [
  {
    id: "blank",
    name: "Blank",
    desc: "Empty bar — start from zero",
    build: () => ({
      bar: {
        height: 32, position: "top", color: "0xff15171a",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: false,
        border_color: "0xff000000",
      },
      defaults: baseDefaults(),
      items: [],
    }),
  },
  {
    id: "minimal",
    name: "Minimal Dark",
    desc: "Solid black, just clock & battery",
    build: () => ({
      bar: {
        height: 28, position: "top", color: "0xff000000",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 12, padding_right: 12,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults(),
      items: [
        frontAppItem(),
        clockItem(),
        batteryItem(),
      ],
    }),
  },
  {
    id: "felix-default",
    name: "FelixKratz Default",
    desc: "The classic — translucent, blurred",
    build: () => ({
      bar: {
        height: 40, position: "top", color: "0x40000000",
        border_width: 0, corner_radius: 0, blur_radius: 30,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_font: "Hack Nerd Font:Bold:17.0",
        label_font: "Hack Nerd Font:Bold:14.0",
      }),
      items: [
        spacesItem(),
        frontAppItem(),
        mediaItem({ position: "center" }),
        volumeItem(),
        batteryItem(),
        clockItem(),
      ],
    }),
  },
  {
    id: "teal",
    name: "Josean Teal",
    desc: "Pill items, deep teal accent",
    build: () => ({
      bar: {
        height: 37, position: "top", color: "0xff001f30",
        border_width: 0, corner_radius: 0, blur_radius: 30,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        bg_color: "0xff003547",
        bg_corner_radius: 5,
        bg_height: 24,
        bg_drawing: true,
        icon_padding_left: 10,
        icon_padding_right: 4,
        label_padding_left: 4,
        label_padding_right: 10,
      }),
      items: [
        spacesItem({ bg_color: "0xff2cf9ed", icon_color: "0xff001f30" }),
        frontAppItem(),
        mediaItem({ position: "center" }),
        volumeItem(),
        wifiItem(),
        batteryItem(),
        clockItem(),
      ],
    }),
  },
  {
    id: "floating",
    name: "Floating Pill",
    desc: "Detached bar w/ rounded corners",
    build: () => ({
      bar: {
        height: 32, position: "top", color: "0xcc1a1b26",
        border_width: 1, corner_radius: 12, blur_radius: 30,
        margin: 12, y_offset: 8, padding_left: 8, padding_right: 8,
        sticky: true, topmost: false, shadow: true, font_smoothing: true,
        border_color: "0x33ffffff",
      },
      defaults: baseDefaults({
        icon_font: "SF Pro:Semibold:14.0",
        label_font: "SF Pro:Semibold:13.0",
        bg_color: "0x33ffffff",
        bg_corner_radius: 8,
        bg_height: 22,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0x33ffffff" }),
        frontAppItem(),
        mediaItem({ position: "center" }),
        cpuItem(),
        batteryItem(),
        clockItem(),
      ],
    }),
  },
  {
    id: "catppuccin",
    name: "Catppuccin Mocha",
    desc: "Mauve & lavender on base",
    build: () => ({
      bar: {
        height: 34, position: "top", color: "0xff1e1e2e",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 8, padding_right: 8,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_color: "0xffcdd6f4",
        label_color: "0xffcdd6f4",
        bg_color: "0xff313244",
        bg_corner_radius: 6,
        bg_height: 24,
        bg_drawing: true,
        icon_padding_left: 8,
        label_padding_right: 8,
      }),
      items: [
        spacesItem({ bg_color: "0xffcba6f7", icon_color: "0xff1e1e2e" }),
        frontAppItem({ icon_color: "0xfff5c2e7" }),
        mediaItem({ position: "center", icon_color: "0xffa6e3a1" }),
        cpuItem({ icon_color: "0xfff9e2af" }),
        volumeItem({ icon_color: "0xff89b4fa" }),
        batteryItem({ icon_color: "0xffa6e3a1" }),
        clockItem({ icon_color: "0xff89dceb" }),
      ],
    }),
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    desc: "Indigo, magenta, electric blue",
    build: () => ({
      bar: {
        height: 36, position: "top", color: "0xff1a1b26",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_color: "0xffc0caf5",
        label_color: "0xffc0caf5",
        bg_color: "0xff24283b",
        bg_corner_radius: 4,
        bg_height: 24,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0xff7aa2f7", icon_color: "0xff1a1b26" }),
        frontAppItem({ icon_color: "0xffbb9af7" }),
        mediaItem({ position: "center" }),
        cpuItem({ icon_color: "0xfff7768e" }),
        wifiItem({ icon_color: "0xff7dcfff" }),
        batteryItem({ icon_color: "0xff9ece6a" }),
        calendarItem({ icon_color: "0xffe0af68" }),
        clockItem({ icon_color: "0xff7dcfff" }),
      ],
    }),
  },
  {
    id: "gruvbox",
    name: "Gruvbox Dark",
    desc: "Warm earth tones, retro feel",
    build: () => ({
      bar: {
        height: 32, position: "top", color: "0xff282828",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 8, padding_right: 8,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_color: "0xffebdbb2",
        label_color: "0xffebdbb2",
        bg_color: "0xff3c3836",
        bg_corner_radius: 3,
        bg_height: 22,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0xfffabd2f", icon_color: "0xff282828" }),
        frontAppItem({ icon_color: "0xff8ec07c" }),
        cpuItem({ icon_color: "0xfffe8019" }),
        batteryItem({ icon_color: "0xffb8bb26" }),
        clockItem({ icon_color: "0xff83a598" }),
      ],
    }),
  },
  {
    id: "monochrome",
    name: "Monochrome",
    desc: "Pure white-on-black, brutalist",
    build: () => ({
      bar: {
        height: 24, position: "top", color: "0xff000000",
        border_width: 1, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 16, padding_right: 16,
        sticky: true, topmost: false, shadow: false, font_smoothing: false,
        border_color: "0xffffffff",
      },
      defaults: baseDefaults({
        icon_font: "JetBrains Mono:Bold:11.0",
        label_font: "JetBrains Mono:Regular:11.0",
      }),
      items: [
        frontAppItem({ icon: "▸" }),
        sepItem("sep1", { position: "right" }),
        cpuItem({ icon: "CPU", showLabel: true }),
        sepItem("sep2", { position: "right" }),
        batteryItem({ icon: "BAT" }),
        sepItem("sep3", { position: "right" }),
        clockItem({ icon: "" }),
      ],
    }),
  },
  {
    id: "neon",
    name: "Neon Cyber",
    desc: "Magenta + cyan, glowing accents",
    build: () => ({
      bar: {
        height: 36, position: "top", color: "0xff0a0014",
        border_width: 1, corner_radius: 8, blur_radius: 20,
        margin: 8, y_offset: 6, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: true, font_smoothing: true,
        border_color: "0xffff00ff",
      },
      defaults: baseDefaults({
        icon_color: "0xff00ffff",
        label_color: "0xffff00ff",
        bg_color: "0x33ff00ff",
        bg_corner_radius: 6,
        bg_height: 24,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0xff00ffff", icon_color: "0xff0a0014" }),
        frontAppItem(),
        mediaItem({ position: "center" }),
        cpuItem(),
        volumeItem(),
        batteryItem(),
        clockItem(),
      ],
    }),
  },
  {
    id: "nord",
    name: "Nord Polar",
    desc: "Cool, calm, arctic blues",
    build: () => ({
      bar: {
        height: 32, position: "top", color: "0xff2e3440",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_color: "0xffd8dee9",
        label_color: "0xffd8dee9",
        bg_color: "0xff3b4252",
        bg_corner_radius: 4,
        bg_height: 22,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0xff88c0d0", icon_color: "0xff2e3440" }),
        frontAppItem({ icon_color: "0xff8fbcbb" }),
        mediaItem({ position: "center" }),
        cpuItem({ icon_color: "0xffbf616a" }),
        batteryItem({ icon_color: "0xffa3be8c" }),
        clockItem({ icon_color: "0xff81a1c1" }),
      ],
    }),
  },
  {
    id: "rose-pine",
    name: "Rosé Pine",
    desc: "Soft mauve and rose petals",
    build: () => ({
      bar: {
        height: 30, position: "top", color: "0xff191724",
        border_width: 0, corner_radius: 0, blur_radius: 0,
        margin: 0, y_offset: 0, padding_left: 10, padding_right: 10,
        sticky: true, topmost: false, shadow: false, font_smoothing: true,
        border_color: "0xff000000",
      },
      defaults: baseDefaults({
        icon_color: "0xffe0def4",
        label_color: "0xffe0def4",
        bg_color: "0xff26233a",
        bg_corner_radius: 6,
        bg_height: 22,
        bg_drawing: true,
      }),
      items: [
        spacesItem({ bg_color: "0xffeb6f92", icon_color: "0xff191724" }),
        frontAppItem({ icon_color: "0xffc4a7e7" }),
        mediaItem({ position: "center", icon_color: "0xffebbcba" }),
        batteryItem({ icon_color: "0xff9ccfd8" }),
        clockItem({ icon_color: "0xfff6c177" }),
      ],
    }),
  },
];
