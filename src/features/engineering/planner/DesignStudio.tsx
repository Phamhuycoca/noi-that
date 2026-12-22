import { useEffect, useState } from "react";
import { Canvas2D } from "./editor2d/Canvas2D";
import { Toolbar } from "./editor2d/Toolbar";
import { useShortcuts } from "./editor2d/useShortcuts";
import { CatalogPanel } from "./panels/CatalogPanel";
import { PropertiesPanel } from "./panels/PropertiesPanel";
import { ResponsivePanel } from "./panels/ResponsivePanel";
import { useProject } from "./scene/project";
import { ToastBridge } from "./ui/ToastBridge";
import { ViewPanes } from "./ui/ViewPanes";
import { useLayout } from "./ui/layoutStore";
import { useUi } from "./ui/store";
import { useElementSize } from "./editor2d/useElementSize";
import { Canvas3D } from "./view3d/Canvas3D";

export default function DesignStudio({ noWebgl }: { noWebgl: boolean }) {
  useShortcuts();
  const mode = useUi((s) => s.viewMode);
  const [ref, size] = useElementSize<HTMLDivElement>();
  const wide = size.width >= 1100;
  const projectName = useProject((s) => s.name);
  useEffect(() => {
    document.title = projectName ? `${projectName} · Orbit` : "Orbit";
  }, [projectName]);
  const { leftVisible, rightVisible, toggleLeft, toggleRight } = useLayout();
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [propsOpen, setPropsOpen] = useState(false);

  const cls = [
    "app",
    !wide && "app-narrow",
    wide && !leftVisible && "hide-left",
    wide && !rightVisible && "hide-right",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div ref={ref} className={cls}>
      <ResponsivePanel
        wide={wide}
        placement="left"
        title="Thư viện module"
        visible={leftVisible}
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
      >
        <CatalogPanel embedded={!wide} onAdded={() => setCatalogOpen(false)} />
      </ResponsivePanel>
      <div className="main">
        <Toolbar
          noWebgl={noWebgl}
          wide={wide}
          leftActive={wide && leftVisible}
          rightActive={wide && rightVisible}
          onToggleLeft={wide ? toggleLeft : () => setCatalogOpen(true)}
          onToggleRight={wide ? toggleRight : () => setPropsOpen(true)}
        />
        <ViewPanes
          mode={mode}
          render2d={(visible) => <Canvas2D visible={visible} />}
          render3d={(visible) => <Canvas3D visible={visible} />}
        />
      </div>
      <ResponsivePanel
        wide={wide}
        placement="right"
        title="Thuộc tính"
        visible={rightVisible}
        open={propsOpen}
        onClose={() => setPropsOpen(false)}
      >
        <PropertiesPanel embedded={!wide} />
      </ResponsivePanel>
      <ToastBridge />
    </div>
  );
}
