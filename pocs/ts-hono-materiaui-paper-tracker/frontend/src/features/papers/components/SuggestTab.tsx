import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  DialogBox,
  Skeleton,
} from "@bruceblay/materia-ui";
import { useSetStatus, useSuggestions } from "../hooks.ts";
import type { PaperView, Suggestion } from "../types.ts";
import { TopicBadge } from "./StatusBadge.tsx";

type Props = { readonly onRead: (paper: PaperView) => void };

function ReadyBadge({ suggestion }: { readonly suggestion: Suggestion }) {
  return suggestion.ready ? <Badge variant="cyan">Ready</Badge> : <Badge variant="yellow">Locked</Badge>;
}

function NextRead({ suggestion, onRead }: { readonly suggestion: Suggestion } & Props) {
  const setStatus = useSetStatus();
  const { paper } = suggestion;
  return (
    <DialogBox speaker="Librarian" typewriter speedMs={12} text={`Read next: ${paper.title}. ${suggestion.reason} ${paper.whyRead}`}>
      <ButtonGroup>
        <Button onClick={() => onRead(paper)}>Read the PDF</Button>
        <Button variant="ghost" onClick={() => setStatus.mutate({ paper, status: "read" })}>
          {paper.status === "reading" ? "Mark as done" : "I already read it"}
        </Button>
      </ButtonGroup>
    </DialogBox>
  );
}

function UpNext({ suggestion, onRead }: { readonly suggestion: Suggestion } & Props) {
  const { paper } = suggestion;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{paper.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription>
          {paper.authors} · {paper.published.slice(0, 4)}
        </CardDescription>
        <div className="badges">
          <ReadyBadge suggestion={suggestion} />
          <TopicBadge topic={paper.topic} />
        </div>
        <p>{suggestion.reason}</p>
      </CardContent>
      <CardFooter>
        <Button size="sm" onClick={() => onRead(paper)}>
          Read the PDF
        </Button>
      </CardFooter>
    </Card>
  );
}

export function SuggestTab({ onRead }: Props) {
  const { data, isPending, error } = useSuggestions(4);
  if (isPending) return <Skeleton height={140} />;
  if (error)
    return (
      <Alert variant="destructive">
        <AlertTitle>Could not load suggestions</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  const [first, ...rest] = data;
  if (!first)
    return (
      <Alert>
        <AlertTitle>No papers left to suggest</AlertTitle>
        <AlertDescription>You marked every paper in the list as done.</AlertDescription>
      </Alert>
    );
  return (
    <div className="stack">
      <NextRead key={first.paper.id} suggestion={first} onRead={onRead} />
      <h2 className="section">Up next</h2>
      <div className="cards">
        {rest.map((s) => (
          <UpNext key={s.paper.id} suggestion={s} onRead={onRead} />
        ))}
      </div>
    </div>
  );
}
