import { Banner, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, useSound } from "@bruceblay/materia-ui";

const THEMES = [
  { value: "classic", label: "Classic Blue" },
  { value: "mako", label: "Mako Green" },
  { value: "crimson", label: "Crimson" },
  { value: "amethyst", label: "Amethyst" },
  { value: "midnight", label: "Midnight" },
  { value: "gold", label: "Gold" },
] as const;

function applyTheme(value: string | null): void {
  if (!value || value === "classic") delete document.documentElement.dataset.makoTheme;
  else document.documentElement.dataset.makoTheme = value;
}

export function Header() {
  const sound = useSound();
  return (
    <Banner className="header">
      <div>
        <h1 className="title">Agentic Paper Tracker</h1>
        <p className="subtitle">What to read next on advanced AI agents, and a reader for the PDF.</p>
      </div>
      <div className="header-controls">
        <Select defaultValue="classic" onValueChange={applyTheme}>
          <SelectTrigger aria-label="Window color">
            <SelectValue placeholder="Window color" />
          </SelectTrigger>
          <SelectContent>
            {THEMES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Switch aria-label="Menu sounds" offLabel="Sound off" onLabel="Sound on" checked={sound.enabled} onCheckedChange={sound.setEnabled} />
      </div>
    </Banner>
  );
}
