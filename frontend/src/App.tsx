import { useEffect } from "react";
import { Globe } from "./components/Globe/Globe";
import { ConversationDialog } from "./components/Dialog/ConversationDialog";
import { HistorySidebar } from "./components/Sidebar/HistorySidebar";
import { IconButton } from "./components/ui/IconButton";
import { LanguageToggle } from "./components/ui/LanguageToggle";
import { useAppStore } from "./store/useAppStore";

function TopRightControls() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  return (
    <div className="absolute right-5 top-5 z-30 flex items-center gap-2">
      <LanguageToggle />
      <IconButton
        onClick={toggleSidebar}
        ariaLabel={sidebarOpen ? "Close history" : "Open history"}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
          <path
            d="M3 5h14M3 10h14M3 15h14"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </IconButton>
    </div>
  );
}

function Brand() {
  return (
    <div className="absolute left-5 top-5 z-30 pointer-events-none select-none">
      <div className="text-[15px] font-semibold tracking-tight text-white/90">
        AIMAP
      </div>
      <div className="text-[11px] text-white/45 tracking-wide uppercase">
        Tap the world to learn its story
      </div>
    </div>
  );
}

export default function App() {
  const hydrate = useAppStore((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Globe />
      <Brand />
      <TopRightControls />
      <ConversationDialog />
      <HistorySidebar />
    </div>
  );
}
