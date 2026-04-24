/**
 * Shiki TextMate theme tuned to the Godot VFX Field Guide palette.
 * JSON-serializable so it survives the Turbopack → Rust bridge.
 *
 * Palette mapping (from globals.css tokens):
 *   keywords, storage, control  → violet #c4b5fd
 *   types, class names          → sky    #7dd3fc
 *   fn names, support fns       → pink   #fda4af
 *   strings                     → green  #86efac
 *   numbers                     → amber  #fcd34d
 *   constants (TRANS_ELASTIC)   → cyan   #22d3ee
 *   comments                    → fade   #363a52 italic
 */

export const mdxTheme = {
  name: "godot-vfx",
  type: "dark",
  colors: {
    "editor.background": "#030308",
    "editor.foreground": "#eaecf5",
  },
  tokenColors: [
    {
      scope: [
        "comment",
        "punctuation.definition.comment",
        "string.comment",
      ],
      settings: { foreground: "#363a52", fontStyle: "italic" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
      ],
      settings: { foreground: "#86efac" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.numeric.integer",
        "constant.numeric.float",
      ],
      settings: { foreground: "#fcd34d" },
    },
    {
      scope: [
        "constant.language",
        "constant.language.boolean",
        "constant.language.null",
      ],
      settings: { foreground: "#fcd34d" },
    },
    {
      scope: [
        "constant.other",
        "constant.other.caps",
        "variable.other.constant",
        "variable.other.enummember",
        "entity.name.constant",
        "meta.enum constant.other",
      ],
      settings: { foreground: "#22d3ee" },
    },
    {
      scope: [
        "keyword",
        "keyword.control",
        "keyword.control.flow",
        "keyword.control.import",
        "keyword.control.conditional",
        "keyword.control.loop",
        "keyword.operator.new",
        "keyword.operator.expression",
        "keyword.operator.logical",
        "storage",
        "storage.type",
        "storage.modifier",
        "storage.type.function",
        "storage.type.class",
        "storage.type.extends",
      ],
      settings: { foreground: "#c4b5fd" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "entity.other.inherited-class",
        "support.type",
        "support.class",
        "support.type.primitive",
        "support.type.builtin",
        "meta.type.annotation support.type",
      ],
      settings: { foreground: "#7dd3fc" },
    },
    {
      scope: [
        "entity.name.function",
        "entity.name.function.call",
        "support.function",
        "support.function.builtin",
        "meta.function-call entity.name.function",
        "variable.function",
      ],
      settings: { foreground: "#fda4af" },
    },
    {
      scope: [
        "variable.language",
        "variable.language.self",
        "variable.language.super",
        "variable.language.this",
      ],
      settings: { foreground: "#c4b5fd" },
    },
    {
      scope: [
        "variable",
        "variable.parameter",
        "variable.other",
        "variable.other.readwrite",
        "meta.definition.variable",
      ],
      settings: { foreground: "#eaecf5" },
    },
    {
      scope: [
        "entity.name.tag.preprocessor",
        "meta.preprocessor",
        "keyword.control.preprocessor",
      ],
      settings: { foreground: "#c4b5fd" },
    },
    {
      scope: ["punctuation", "meta.brace", "keyword.operator"],
      settings: { foreground: "#8b8fa6" },
    },
    {
      scope: ["entity.name.function.decorator", "meta.decorator"],
      settings: { foreground: "#bef264" },
    },
  ],
};
