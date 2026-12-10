import {
  Accordion,
  Alert,
  AlertDescription,
  AlertTitle,
  Command,
  CommandItem,
  Field,
  FieldLabel,
  Input,
  RadioGroup,
  RadioGroupItem,
  Skeleton,
  Window,
} from "@bruceblay/materia-ui";
import { useState } from "react";
import { usePapers, useStats } from "../hooks.ts";
import { STATUSES, STATUS_LABELS, TOPICS, TOPIC_LABELS, isStatus, isTopic, type PaperView, type Status, type Topic } from "../types.ts";
import { PaperItem } from "./PaperItem.tsx";

type Props = { readonly onRead: (paper: PaperView) => void };

const ALL = "all";

export function LibraryTab({ onRead }: Props) {
  const [topic, setTopic] = useState<Topic | undefined>();
  const [status, setStatus] = useState<Status | undefined>();
  const [query, setQuery] = useState("");
  const filter = { topic, status, query: query.trim() || undefined };
  const papers = usePapers(filter);
  const all = usePapers({});
  const stats = useStats();
  const byId = new Map((all.data ?? []).map((p) => [p.id, p]));
  const count = (t: Topic) => stats.data?.byTopic.find((s) => s.topic === t)?.total ?? 0;

  return (
    <div className="library">
      <Window className="topics">
        <Command
          aria-label="Topics"
          value={topic ?? ALL}
          onValueChange={(v) => setTopic(isTopic(v) ? v : undefined)}
        >
          <CommandItem value={ALL} quantity={stats.data?.total ?? ""}>
            All topics
          </CommandItem>
          {TOPICS.map((t) => (
            <CommandItem key={t} value={t} quantity={count(t)}>
              {TOPIC_LABELS[t]}
            </CommandItem>
          ))}
        </Command>
      </Window>
      <div className="stack">
        <Window compact>
          <div className="filters">
            <Field>
              <FieldLabel htmlFor="search">Search title, author or summary</FieldLabel>
              <Input id="search" value={query} placeholder="context, harness, memory..." onChange={(e) => setQuery(e.target.value)} />
            </Field>
            <RadioGroup
              aria-label="Reading status"
              orientation="horizontal"
              value={status ?? ALL}
              onValueChange={(v) => setStatus(isStatus(v) ? v : undefined)}
            >
              <RadioGroupItem value={ALL}>All</RadioGroupItem>
              {STATUSES.map((s) => (
                <RadioGroupItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </RadioGroupItem>
              ))}
            </RadioGroup>
          </div>
        </Window>
        {papers.isPending ? (
          <Skeleton height={320} />
        ) : papers.error ? (
          <Alert variant="destructive">
            <AlertTitle>Could not load papers</AlertTitle>
            <AlertDescription>{papers.error.message}</AlertDescription>
          </Alert>
        ) : papers.data.length === 0 ? (
          <Alert>
            <AlertTitle>No papers match</AlertTitle>
            <AlertDescription>Clear the search or pick another topic or status.</AlertDescription>
          </Alert>
        ) : (
          <Window flush>
            <Accordion>
              {papers.data.map((p) => (
                <PaperItem key={p.id} paper={p} byId={byId} onRead={onRead} />
              ))}
            </Accordion>
          </Window>
        )}
      </div>
    </div>
  );
}
