import { Badge, type BadgeVariant } from "@bruceblay/materia-ui";
import { STATUS_LABELS, TOPIC_LABELS, type Status, type Topic } from "../types.ts";

const STATUS_VARIANTS: Readonly<Record<Status, BadgeVariant>> = {
  unread: "default",
  reading: "yellow",
  read: "cyan",
};

export function StatusBadge({ status }: { readonly status: Status }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function TopicBadge({ topic }: { readonly topic: Topic }) {
  return <Badge>{TOPIC_LABELS[topic]}</Badge>;
}
