import { Button, ButtonGroup, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@bruceblay/materia-ui";
import { papersApi } from "../api.ts";
import { useSetStatus } from "../hooks.ts";
import type { PaperView } from "../types.ts";

type Props = {
  readonly paper: PaperView | null;
  readonly onClose: () => void;
};

export function PdfReader({ paper, onClose }: Props) {
  const setStatus = useSetStatus();
  return (
    <Dialog open={paper !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="reader">
        {paper && (
          <>
            <DialogTitle>{paper.title}</DialogTitle>
            <DialogDescription>
              {paper.authors} · arXiv {paper.id}
            </DialogDescription>
            <iframe className="pdf" title={`PDF of ${paper.title}`} src={papersApi.pdfUrl(paper.id)} />
            <ButtonGroup>
              <Button
                disabled={paper.status === "read"}
                onClick={() => {
                  setStatus.mutate({ paper, status: "read" });
                  onClose();
                }}
              >
                Mark as done
              </Button>
              <Button variant="ghost" onClick={() => window.open(paper.pdfUrl, "_blank", "noreferrer")}>
                Open on arXiv
              </Button>
              <DialogClose>Close</DialogClose>
            </ButtonGroup>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
