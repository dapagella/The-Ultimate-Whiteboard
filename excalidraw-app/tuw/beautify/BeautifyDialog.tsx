import { FONT_FAMILY } from "@excalidraw/common";
import {
  isFreeDrawElement,
  isMultiplyStroke,
  newElementWith,
} from "@excalidraw/element";
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  Fonts,
  useExcalidrawAPI,
} from "@excalidraw/excalidraw";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import { useEffect, useState } from "react";

import type { ExcalidrawFreeDrawElement } from "@excalidraw/element/types";

import { useAtom } from "../../app-jotai";
import { beautifyOpenAtom } from "../content/contentState";
import { pickFontFiles } from "../fonts/customFonts";
import { getTuw } from "../workspace/desktopApi";

import "../content/content.scss";

import { toInkLines } from "./ink";

// las mismas que ofrece el selector del texto escrito con teclado
const listFonts = () =>
  Array.from(Fonts.registered.entries())
    .filter(
      ([, { metadata }]) =>
        !metadata.private && !metadata.fallback && !metadata.deprecated,
    )
    .map(([id, { fontFaces }]) => ({
      id,
      name:
        Object.entries(FONT_FAMILY).find(([, value]) => value === id)?.[0] ??
        fontFaces[0].fontFace.family,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
const COLORS = [
  "#1e1e1e",
  "#e03131",
  "#e8590c",
  "#2f9e44",
  "#1971c2",
  "#9c36b5",
  "#c2255c",
];
const STYLE_KEY = "tuw.beautify";

type Style = {
  font: string;
  align: "left" | "center" | "right";
  opacity: number;
  keep: boolean;
};

const loadStyle = (): Style => {
  const base: Style = {
    font: "Caveat",
    align: "left",
    opacity: 100,
    keep: false,
  };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(STYLE_KEY) ?? "{}") };
  } catch {
    return base;
  }
};

type Job = {
  strokes: ExcalidrawFreeDrawElement[];
  x: number;
  y: number;
  width: number;
};

export const BeautifyDialog = () => {
  const [open, setOpen] = useAtom(beautifyOpenAtom);
  const api = useExcalidrawAPI();
  const [job, setJob] = useState<Job | null>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [style, setStyle] = useState(loadStyle);
  const [size, setSize] = useState(36);
  const [color, setColor] = useState(COLORS[0]);

  useEffect(() => {
    const tuw = getTuw();
    if (!open || !api || !tuw) {
      return;
    }
    const selected = api.getAppState().selectedElementIds;
    const strokes = api
      .getSceneElements()
      .filter(isFreeDrawElement)
      .filter((el) => !!selected[el.id] && !isMultiplyStroke(el));
    if (!strokes.length) {
      setOpen(false);
      api.setActiveTool({ type: "lasso" });
      api.setToast({
        message: "Rodeá la letra escrita a mano y tocá Embellecedor otra vez",
        duration: 5000,
      });
      return;
    }
    const x = Math.min(...strokes.map((s) => s.x));
    const { lines, lineHeight } = toInkLines(strokes);
    setJob({
      strokes,
      x,
      y: Math.min(...strokes.map((s) => s.y)),
      width: Math.max(...strokes.map((s) => s.x + s.width)) - x,
    });
    setSize(Math.round(Math.min(160, Math.max(12, lineHeight * 0.8))));
    setColor(strokes[0].strokeColor);
    setText("");
    setStatus("Leyendo tu letra…");
    let cancelled = false;
    tuw.recognizeHandwriting(lines).then(
      (result) => {
        if (cancelled) {
          return;
        }
        if (result.ok) {
          setText(result.value.join("\n"));
          setStatus("");
        } else {
          setStatus(result.error.message);
        }
      },
      () => !cancelled && setStatus("No se pudo reconocer la letra."),
    );
    return () => {
      cancelled = true;
    };
  }, [open, api, setOpen]);

  if (!open || !api || !job) {
    return null;
  }

  const close = () => {
    setOpen(false);
    setJob(null);
  };
  const patch = (p: Partial<Style>) => {
    const next = { ...style, ...p };
    setStyle(next);
    localStorage.setItem(STYLE_KEY, JSON.stringify(next));
  };

  const accept = async () => {
    const fontFamily =
      FONT_FAMILY[style.font as keyof typeof FONT_FAMILY] ?? FONT_FAMILY.Caveat;
    // sin la fuente cargada el texto se mide con otra y queda cortado
    await document.fonts
      .load(`${size}px "${style.font}"`, text)
      .catch(() => {});
    const anchor = { left: 0, center: 0.5, right: 1 }[style.align];
    const [created] = convertToExcalidrawElements([
      {
        type: "text",
        x: job.x + job.width * anchor,
        y: job.y,
        text,
        fontSize: size,
        fontFamily,
        textAlign: style.align,
        strokeColor: color,
        opacity: style.opacity,
      },
    ]);
    const used = new Set(job.strokes.map((s) => s.id));
    const all = api.getSceneElementsIncludingDeleted();
    api.updateScene({
      elements: [
        ...(style.keep
          ? all
          : all.map((el) =>
              used.has(el.id) ? newElementWith(el, { isDeleted: true }) : el,
            )),
        // el centrado/derecha se miden desde el borde izquierdo del elemento
        { ...created, x: job.x + (job.width - created.width) * anchor },
      ],
      appState: { selectedElementIds: { [created.id]: true } } as any,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    api.setActiveTool({ type: "selection" });
    close();
  };

  return (
    <Dialog size="regular" title="Embellecedor" onCloseRequest={close}>
      <div className="tuw-content" data-testid="tuw-beautify">
        <label className="tuw-content__label" htmlFor="tuw-beautify-text">
          Texto (podés corregirlo)
        </label>
        <textarea
          id="tuw-beautify-text"
          className="tuw-content__input"
          rows={3}
          value={text}
          placeholder={status}
          onChange={(e) => setText(e.target.value)}
          style={{
            fontFamily: `"${style.font}"`,
            fontSize: Math.min(size, 40),
            color,
            textAlign: style.align,
          }}
        />
        {status && <p className="tuw-content__hint">{status}</p>}

        <span className="tuw-content__label">Tipo de letra: {style.font}</span>
        <div className="tuw-content__fonts" role="listbox">
          {listFonts().map(({ id, name }) => (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={name === style.font}
              className="tuw-content__option"
              style={{ fontFamily: `"${name}"` }}
              onClick={() => patch({ font: name })}
            >
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="tuw-content__option"
          onClick={() => pickFontFiles((message) => setStatus(message))}
        >
          ＋ Agregar letra desde archivo
        </button>

        <label className="tuw-content__label">
          Tamaño: {size}
          <input
            type="range"
            min={12}
            max={160}
            value={size}
            className="tuw-content__input"
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>

        <div className="tuw-content__row">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              aria-pressed={c === color}
              className="tuw-content__swatch"
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
          <input
            type="color"
            aria-label="Otro color"
            value={/^#[0-9a-f]{6}$/i.test(color) ? color : "#000000"}
            onChange={(e) => setColor(e.target.value)}
          />
        </div>

        <div className="tuw-content__row">
          {(
            [
              ["left", "Izquierda"],
              ["center", "Centro"],
              ["right", "Derecha"],
            ] as const
          ).map(([align, label]) => (
            <button
              key={align}
              type="button"
              aria-pressed={style.align === align}
              className="tuw-content__option"
              onClick={() => patch({ align })}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="tuw-content__label">
          Opacidad: {style.opacity}%
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={style.opacity}
            className="tuw-content__input"
            onChange={(e) => patch({ opacity: Number(e.target.value) })}
          />
        </label>

        <label>
          <input
            type="checkbox"
            checked={style.keep}
            onChange={(e) => patch({ keep: e.target.checked })}
          />{" "}
          Dejar también la letra a mano
        </label>

        <div className="tuw-content__row">
          <button
            type="button"
            className="tuw-content__option"
            disabled={!text.trim()}
            onClick={() => void accept()}
          >
            Convertir
          </button>
          <button type="button" className="tuw-content__option" onClick={close}>
            Cancelar
          </button>
        </div>
      </div>
    </Dialog>
  );
};
