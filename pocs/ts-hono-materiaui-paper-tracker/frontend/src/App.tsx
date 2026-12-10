import { SoundProvider, Tab, Tabs, TabsList, TabsPanel, Toaster } from "@bruceblay/materia-ui";
import { useState } from "react";
import { Header } from "./features/papers/components/Header.tsx";
import { LibraryTab } from "./features/papers/components/LibraryTab.tsx";
import { PdfReader } from "./features/papers/components/PdfReader.tsx";
import { ProgressTab } from "./features/papers/components/ProgressTab.tsx";
import { SuggestTab } from "./features/papers/components/SuggestTab.tsx";
import { useSetStatus } from "./features/papers/hooks.ts";
import type { PaperView } from "./features/papers/types.ts";
import { toaster } from "./toaster.ts";

export function App() {
  const [reading, setReading] = useState<PaperView | null>(null);
  const setStatus = useSetStatus();

  const openReader = (paper: PaperView) => {
    if (paper.status === "unread") setStatus.mutate({ paper, status: "reading" });
    setReading(paper.status === "unread" ? { ...paper, status: "reading" } : paper);
  };

  return (
    <SoundProvider defaultEnabled={false}>
      <main className="app">
        <Header />
        <Tabs defaultValue="next">
          <TabsList aria-label="Sections">
            <Tab value="next">Next read</Tab>
            <Tab value="library">All papers</Tab>
            <Tab value="progress">My progress</Tab>
          </TabsList>
          <TabsPanel value="next">
            <SuggestTab onRead={openReader} />
          </TabsPanel>
          <TabsPanel value="library">
            <LibraryTab onRead={openReader} />
          </TabsPanel>
          <TabsPanel value="progress">
            <ProgressTab />
          </TabsPanel>
        </Tabs>
        <PdfReader paper={reading} onClose={() => setReading(null)} />
        <Toaster toaster={toaster} />
      </main>
    </SoundProvider>
  );
}
