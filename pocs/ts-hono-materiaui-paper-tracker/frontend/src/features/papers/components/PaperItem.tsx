import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  ButtonGroup,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@bruceblay/materia-ui";
import type { PaperView } from "../types.ts";
import { StatusBadge, TopicBadge } from "./StatusBadge.tsx";
import { StatusPicker } from "./StatusPicker.tsx";

type Props = {
  readonly paper: PaperView;
  readonly byId: ReadonlyMap<string, PaperView>;
  readonly onRead: (paper: PaperView) => void;
};

function Prerequisite({ paper }: { readonly paper: PaperView }) {
  return (
    <HoverCard>
      <HoverCardTrigger href={paper.absUrl} target="_blank" rel="noreferrer">
        {paper.title.split(":")[0]}
      </HoverCardTrigger>
      <HoverCardContent>
        <strong>{paper.title}</strong>
        <p>{paper.summary}</p>
      </HoverCardContent>
    </HoverCard>
  );
}

export function PaperItem({ paper, byId, onRead }: Props) {
  const prerequisites = paper.buildsOn.flatMap((id) => byId.get(id) ?? []);
  return (
    <AccordionItem value={paper.id}>
      <AccordionTrigger>
        <span className="paper-trigger">
          <span>{paper.title}</span>
          <StatusBadge status={paper.status} />
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="paper-body">
          <p className="meta">
            {paper.authors} · {paper.published} · arXiv {paper.id}
          </p>
          <div className="badges">
            <TopicBadge topic={paper.topic} />
          </div>
          <p>{paper.summary}</p>
          <p>
            <span className="label">Why read it:</span> {paper.whyRead}
          </p>
          {prerequisites.length > 0 && (
            <p className="builds-on">
              <span className="label">Builds on:</span>
              {prerequisites.map((p) => (
                <Prerequisite key={p.id} paper={p} />
              ))}
            </p>
          )}
          <StatusPicker paper={paper} />
          <ButtonGroup>
            <Button size="sm" onClick={() => onRead(paper)}>
              Read the PDF
            </Button>
            <Button size="sm" variant="ghost" onClick={() => window.open(paper.absUrl, "_blank", "noreferrer")}>
              Open on arXiv
            </Button>
          </ButtonGroup>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
