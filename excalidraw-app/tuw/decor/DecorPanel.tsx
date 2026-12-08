import { CaptureUpdateAction, useExcalidrawAPI } from "@excalidraw/excalidraw";
import { MOTIFS } from "@excalidraw/element";
import { useState } from "react";

import type { Motif } from "@excalidraw/element";

import { useAtom } from "../../app-jotai";
import { insertBackground, insertSticker } from "../content/insertImage";
import { appModeAtom } from "../mode/modeState";
import { presetToAppState } from "../strokes/presets";

import {
  BACKGROUND_PATTERNS,
  BACKGROUND_SIZE,
  buildBackgroundSvg,
} from "./backgrounds";
import { DecorButton } from "./DecorButton";
import {
  decorPanelOpenAtom,
  stampBrushAtom,
  stampSizeAtom,
} from "./decorState";
import { MAX_STAMP_SIZE, MIN_STAMP_SIZE, STAMP_BRUSHES } from "./stamps";
import {
  MAX_STICKER_TEXT,
  STICKER_DESIGNS,
  STICKER_PALETTES,
  STICKER_PHRASES,
  buildStickerSvg,
  normalizeStickerText,
  stickerSize,
} from "./stickers";

import "./decor.scss";

import type { StickerDesign } from "./stickers";

type Tab = "stickers" | "backgrounds" | "stamps" | "highlighters";

const PASTELS = [
  { id: "rosa", color: "#ff8fb8" },
  { id: "durazno", color: "#ffb37a" },
  { id: "limon", color: "#ffe066" },
  { id: "menta", color: "#69db7c" },
  { id: "celeste", color: "#74c0fc" },
  { id: "lila", color: "#b197fc" },
];

const WIDTHS = [
  { id: "fino", label: "Fino", width: 5 },
  { id: "medio", label: "Medio", width: 10 },
  { id: "ancho", label: "Ancho", width: 18 },
  { id: "extra", label: "Extra", width: 28 },
];

/** Panel de decoración del modo Tablet: stickers con texto, sellos y resaltadores lindos. */
export const DecorPanel = () => {
  const [mode] = useAtom(appModeAtom);
  const [open, setOpen] = useAtom(decorPanelOpenAtom);
  const [tab, setTab] = useState<Tab>("stickers");
  const api = useExcalidrawAPI();

  const [design, setDesign] = useState<StickerDesign>("banner");
  const [palette, setPalette] = useState(STICKER_PALETTES[0].id);
  const [text, setText] = useState("Importante");
  const [motif, setMotif] = useState<Motif>();

  const [brush, setBrush] = useAtom(stampBrushAtom);
  const [stampSize, setStampSize] = useAtom(stampSizeAtom);

  const [hlColor, setHlColor] = useState(PASTELS[0].color);
  const [hlWidth, setHlWidth] = useState(WIDTHS[1].width);

  if (mode !== "tablet" || !api) {
    return null;
  }

  const spec = { design, palette, motif, text: normalizeStickerText(text) };

  const applyHighlighter = (color: string, width: number) => {
    setBrush(null);
    api.setActiveTool({ type: "freedraw" });
    api.updateScene({
      appState: presetToAppState({
        id: "hl-decor",
        name: "Resaltador",
        builtin: false,
        color,
        strokeWidth: width,
        opacity: 45,
        variability: "constant",
        blendMode: "multiply",
      }) as any,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  };

  return (
    <>
      <DecorButton
        open={open}
        onToggle={() => {
          // que no quede un desplegable de colores o letras encima del panel
          api.updateScene({ appState: { openPopup: null } });
          setOpen(!open);
        }}
      />
      {open && (
        <div
          className="tuw-decor"
          data-testid="tuw-decor"
          role="dialog"
          aria-label="Decorar"
        >
          <div className="tuw-decor__tabs" role="tablist">
            {(
              [
                ["stickers", "Stickers"],
                ["backgrounds", "Fondos"],
                ["stamps", "Sellos"],
                ["highlighters", "Resaltadores"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? "is-on" : ""}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
            <button
              className="tuw-decor__x"
              aria-label="Cerrar"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          {tab === "stickers" && (
            <div className="tuw-decor__body">
              <div
                className="tuw-decor__preview"
                dangerouslySetInnerHTML={{ __html: buildStickerSvg(spec) }}
              />
              <input
                className="tuw-decor__text"
                value={text}
                maxLength={MAX_STICKER_TEXT}
                placeholder="Escribí lo que dice el sticker"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
              />
              <div className="tuw-decor__chips">
                {STICKER_PHRASES.map((p) => (
                  <button key={p} onClick={() => setText(p)}>
                    {p}
                  </button>
                ))}
              </div>
              <div className="tuw-decor__row">
                {STICKER_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    className={design === d.id ? "is-on" : ""}
                    onClick={() => setDesign(d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="tuw-decor__row">
                {STICKER_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    className={`tuw-decor__dot${
                      palette === p.id ? " is-on" : ""
                    }`}
                    style={{ background: p.fill, borderColor: p.stroke }}
                    aria-label={p.label}
                    title={p.label}
                    onClick={() => setPalette(p.id)}
                  />
                ))}
              </div>
              <div className="tuw-decor__row" aria-label="Adorno">
                <button
                  className={motif ? "" : "is-on"}
                  onClick={() => setMotif(undefined)}
                >
                  Sin adorno
                </button>
                {(Object.keys(MOTIFS) as Motif[]).map((m) => (
                  <button
                    key={m}
                    className={motif === m ? "is-on" : ""}
                    aria-label={`Adorno ${m}`}
                    onClick={() => setMotif(m)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24">
                      <path d={MOTIFS[m]} fill="currentColor" />
                    </svg>
                  </button>
                ))}
              </div>
              <button
                className="tuw-decor__go"
                data-testid="tuw-decor-paste"
                onClick={() =>
                  insertSticker(
                    api,
                    buildStickerSvg(spec),
                    stickerSize(design),
                    false,
                    {
                      kind: "sticker",
                      spec,
                    },
                  )
                }
              >
                Pegar en la hoja
              </button>
            </div>
          )}

          {tab === "backgrounds" && (
            <div className="tuw-decor__body">
              <p>Tocá un fondo: se pega detrás de lo que ya escribiste.</p>
              <div className="tuw-decor__row">
                {STICKER_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    className={`tuw-decor__dot${
                      palette === p.id ? " is-on" : ""
                    }`}
                    style={{ background: p.fill, borderColor: p.stroke }}
                    aria-label={p.label}
                    title={p.label}
                    onClick={() => setPalette(p.id)}
                  />
                ))}
              </div>
              <div className="tuw-decor__grid">
                {BACKGROUND_PATTERNS.map((b) => {
                  const svg = buildBackgroundSvg(b.id, palette);
                  return (
                    <button
                      key={b.id}
                      onClick={() =>
                        insertBackground(api, svg, BACKGROUND_SIZE, {
                          kind: "background",
                          pattern: b.id,
                          palette,
                        })
                      }
                    >
                      <img
                        src={`data:image/svg+xml;utf8,${encodeURIComponent(
                          svg,
                        )}`}
                        alt=""
                      />
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "stamps" && (
            <div className="tuw-decor__body">
              <p>Dibujá con el lápiz y el trazo se llena de sellos.</p>
              <div className="tuw-decor__row">
                {STAMP_BRUSHES.map((b) => (
                  <button
                    key={b.id}
                    className={brush?.glyph === b.glyph ? "is-on" : ""}
                    data-testid={`tuw-stamp-${b.id}`}
                    onClick={() => {
                      api.setActiveTool({ type: "freedraw" });
                      setBrush({ glyph: b.glyph, size: stampSize });
                    }}
                  >
                    <span className="tuw-decor__glyph">{b.glyph}</span>
                    {b.label}
                  </button>
                ))}
              </div>
              <label>
                Tamaño
                <input
                  type="range"
                  min={MIN_STAMP_SIZE}
                  max={MAX_STAMP_SIZE}
                  value={stampSize}
                  onChange={(e) => {
                    const size = Number(e.target.value);
                    setStampSize(size);
                    if (brush) {
                      setBrush({ ...brush, size });
                    }
                  }}
                />
              </label>
              {brush && (
                <button
                  className="tuw-decor__go"
                  onClick={() => setBrush(null)}
                >
                  Volver al lápiz normal
                </button>
              )}
            </div>
          )}

          {tab === "highlighters" && (
            <div className="tuw-decor__body">
              <p>Resaltadores pastel: se pueden pisar sin tapar la letra.</p>
              <div className="tuw-decor__row">
                {PASTELS.map((c) => (
                  <button
                    key={c.id}
                    className={`tuw-decor__dot${
                      hlColor === c.color ? " is-on" : ""
                    }`}
                    style={{ background: c.color }}
                    aria-label={c.id}
                    onClick={() => {
                      setHlColor(c.color);
                      applyHighlighter(c.color, hlWidth);
                    }}
                  />
                ))}
              </div>
              <div className="tuw-decor__row">
                {WIDTHS.map((w) => (
                  <button
                    key={w.id}
                    className={hlWidth === w.width ? "is-on" : ""}
                    onClick={() => {
                      setHlWidth(w.width);
                      applyHighlighter(hlColor, w.width);
                    }}
                  >
                    <span
                      className="tuw-decor__bar"
                      style={{
                        height: Math.max(3, w.width / 2),
                        background: hlColor,
                      }}
                    />
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
