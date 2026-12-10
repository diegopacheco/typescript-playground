import { RadioGroup, RadioGroupItem } from "@bruceblay/materia-ui";
import { useSetStatus } from "../hooks.ts";
import { STATUSES, STATUS_LABELS, isStatus, type PaperView } from "../types.ts";

export function StatusPicker({ paper }: { readonly paper: PaperView }) {
  const setStatus = useSetStatus();
  return (
    <RadioGroup
      aria-label={`Reading status of ${paper.title}`}
      orientation="horizontal"
      value={paper.status}
      onValueChange={(value) => isStatus(value) && value !== paper.status && setStatus.mutate({ paper, status: value })}
    >
      {STATUSES.map((s) => (
        <RadioGroupItem key={s} value={s}>
          {STATUS_LABELS[s]}
        </RadioGroupItem>
      ))}
    </RadioGroup>
  );
}
