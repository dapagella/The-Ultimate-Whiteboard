import {
  getToolbarState,
  registerToolbarItems,
  setPinned,
} from "@excalidraw/excalidraw";
import { useEffect } from "react";

import type { HostToolbarItem } from "@excalidraw/excalidraw";

import { appJotaiStore, useAtom } from "../../app-jotai";
import { axesModeAtom } from "../axes/axesState";
import {
  beautifyOpenAtom,
  imageUrlDialogOpenAtom,
  latexDialogAtom,
} from "../content/contentState";
import { penSettingsAtom, savePenSettings } from "../pen/penState";
import { isDesktop } from "../workspace/desktopApi";

const svg = (children: React.ReactNode) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const AXES_2D = svg(
  <>
    <path d="M5 19V4M5 19h15" />
    <path d="M2.5 6.5 5 4l2.5 2.5M17.5 16.5 20 19l-2.5 2.5" />
  </>,
);
const AXES_3D = svg(
  <>
    <path d="M12 12V3M12 12h9M12 12l-7 7" />
    <path d="M9.5 5.5 12 3l2.5 2.5M18.5 9.5 21 12l-2.5 2.5M5 14.5V19h4.5" />
  </>,
);
const STABILIZER = svg(<path d="M3 15c3-8 5 6 9-2s6 2 9-5" />);
const FORMULA = svg(<path d="M18 5H7l6 7-6 7h11" />);
const IMAGE_URL = svg(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </>,
);

const BEAUTIFY = svg(
  <>
    <path d="M4 20l11-11 3 3L7 23H4z" transform="translate(0 -3)" />
    <path d="M18 3v4M16 5h4M7 4v3M5.5 5.5h3" />
  </>,
);

/** A quien ya había acomodado su barra, la función nueva le aparece una vez (después la puede sacar). */
const pinOnce = (id: string) => {
  const key = `tuw.pinned.${id}`;
  const { pinned } = getToolbarState();
  if (!localStorage.getItem(key) && isDesktop()) {
    localStorage.setItem(key, "1");
    if (pinned && !pinned.includes(id)) {
      setPinned([...pinned, id]);
    }
  }
};

/** Registra en la barra de funciones las herramientas propias: ejes, fórmula e imagen por URL. */
export const ToolbarItems = () => {
  const [axes, setAxes] = useAtom(axesModeAtom);
  const [pen] = useAtom(penSettingsAtom);

  useEffect(() => {
    const items: HostToolbarItem[] = [
      {
        id: "axes2d",
        label: "Eje 2D",
        icon: AXES_2D,
        active: axes === 2,
        onSelect: () => setAxes(axes === 2 ? null : 2),
      },
      {
        id: "axes3d",
        label: "Eje 3D",
        icon: AXES_3D,
        active: axes === 3,
        onSelect: () => setAxes(axes === 3 ? null : 3),
      },
      {
        id: "latex",
        label: "Fórmula",
        icon: FORMULA,
        onSelect: () => appJotaiStore.set(latexDialogAtom, { mode: "new" }),
      },
      {
        id: "stabilizer",
        label: "Estabilizador de trazo",
        icon: STABILIZER,
        active: pen.stabilizer,
        onSelect: () =>
          savePenSettings({ ...pen, stabilizer: !pen.stabilizer }),
      },
    ];
    if (isDesktop()) {
      items.push({
        id: "beautify",
        label: "Embellecedor",
        icon: BEAUTIFY,
        onSelect: () => appJotaiStore.set(beautifyOpenAtom, true),
      });
      items.push({
        id: "imageurl",
        label: "Imagen desde URL",
        icon: IMAGE_URL,
        onSelect: () => appJotaiStore.set(imageUrlDialogOpenAtom, true),
      });
    }
    registerToolbarItems(items);
    pinOnce("beautify");
  }, [axes, setAxes, pen]);

  return null;
};
