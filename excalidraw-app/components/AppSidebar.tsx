import {
  DefaultSidebar,
  Sidebar,
  setDefaultSidebarTab,
} from "@excalidraw/excalidraw";

import { SheetExplorer } from "../tuw/explorer/SheetExplorer";
import { SheetsTabIcon } from "../tuw/explorer/icons";
import { isDesktop } from "../tuw/workspace/desktopApi";

export const SHEETS_SIDEBAR_TAB = "sheets";

export const AppSidebar = () => {
  if (!isDesktop()) {
    return <DefaultSidebar />;
  }
  // el botón del panel abre "Hojas". Acá y no al cargar el archivo: en Android `window.tuw` llega después
  setDefaultSidebarTab(SHEETS_SIDEBAR_TAB);
  return (
    <DefaultSidebar>
      <DefaultSidebar.TabTriggers>
        <Sidebar.TabTrigger tab={SHEETS_SIDEBAR_TAB}>
          <SheetsTabIcon />
        </Sidebar.TabTrigger>
      </DefaultSidebar.TabTriggers>
      <Sidebar.Tab tab={SHEETS_SIDEBAR_TAB}>
        <SheetExplorer />
      </Sidebar.Tab>
    </DefaultSidebar>
  );
};
