import { createRoot } from "react-dom/client";
import { SidePanel } from "../../components/SidePanel";
import { watchActiveVideo } from "../../lib/panel-context";
import "./styles.css";

const connection = watchActiveVideo();
window.addEventListener("pagehide", connection.dispose, { once: true });
createRoot(document.getElementById("root")!).render(<SidePanel retry={connection.refresh} />);
