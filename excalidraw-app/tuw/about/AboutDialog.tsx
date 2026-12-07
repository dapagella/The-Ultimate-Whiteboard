import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import { useAtom } from "../../app-jotai";

import { aboutDialogOpenAtom } from "./aboutState";
import { UpdateSection } from "./UpdateSection";

export const AboutDialog = () => {
  const [isOpen, setIsOpen] = useAtom(aboutDialogOpenAtom);

  if (!isOpen) {
    return null;
  }

  return (
    <Dialog
      size="small"
      title="Acerca de The Ultimate Whiteboard"
      onCloseRequest={() => setIsOpen(false)}
    >
      <div className="tuw-about">
        <UpdateSection />
        <p>
          <strong>The Ultimate Whiteboard</strong> es una pizarra digital
          personal.
        </p>
      </div>
    </Dialog>
  );
};
