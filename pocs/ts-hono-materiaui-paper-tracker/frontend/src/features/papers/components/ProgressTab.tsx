import { Alert, AlertDescription, AlertTitle, Chart, Counter, Gauge, Skeleton, Window } from "@bruceblay/materia-ui";
import { useStats } from "../hooks.ts";
import { TOPIC_LABELS } from "../types.ts";

export function ProgressTab() {
  const { data, isPending, error } = useStats();
  if (isPending) return <Skeleton height={260} />;
  if (error)
    return (
      <Alert variant="destructive">
        <AlertTitle>Could not load progress</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  return (
    <div className="progress">
      <Window>
        <div className="stack">
          <Gauge variant="exp" label="Papers done" value={data.read} max={data.total} showValues />
          <Gauge variant="atb" label="In progress" value={data.reading} max={data.total} showValues />
        </div>
      </Window>
      <Counter
        items={[
          { label: "To read", value: data.unread },
          { label: "Reading", value: data.reading },
          { label: "Done", value: data.read },
        ]}
      />
      <Window className="chart">
        <Chart
          title="Done per topic"
          max={Math.max(...data.byTopic.map((t) => t.total))}
          data={data.byTopic.map((t) => ({
            label: TOPIC_LABELS[t.topic],
            value: t.read,
            max: t.total,
            variant: "exp",
            valueText: `${t.read}/${t.total}`,
          }))}
        />
      </Window>
    </div>
  );
}
