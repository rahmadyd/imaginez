import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { wipe } from "@/features/session/wipe";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { copy } from "@/lib/copy";

function PrintCopy({
  source,
  preview,
}: {
  source: HTMLCanvasElement;
  preview?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const scale = preview ? Math.min(1, 320 / source.height) : 1;
    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    canvas
      .getContext("2d")
      ?.drawImage(source, 0, 0, canvas.width, canvas.height);
    return () => wipe({ canvases: [canvas] });
  }, [source, preview]);
  return <canvas ref={ref} />;
}

export function PrintDialog({
  source,
  close,
}: {
  source: HTMLCanvasElement;
  close: () => void;
}) {
  const [narrow, setNarrow] = useState(false);
  const t = copy.s4;
  const double = !narrow && source.width * 3 <= source.height;
  const sheet = (preview = false) => (
    <div className={`print-sheet ${narrow ? "paper-2x6" : "paper-4r"}`}>
      <PrintCopy source={source} preview={preview} />
      {double && <PrintCopy source={source} preview={preview} />}
    </div>
  );
  return (
    <>
      <Dialog open title={t.paper} onClose={close}>
        <div className="print-options grid gap-3 text-sm">
          <div className="grid grid-cols-2 gap-2">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                className="action action-compact"
                aria-pressed={value === narrow}
                onClick={() => setNarrow(value)}
              >
                {value ? t.narrow : t.full}
              </button>
            ))}
          </div>
          {sheet(true)}
          <p aria-live="polite">{double ? t.twoCopies : t.oneCopy}</p>
          <p className="text-ink-2">{t.printerHelp}</p>
          <Button onClick={() => window.print()}>{t.printNow}</Button>
        </div>
      </Dialog>
      {createPortal(<div id="print-strip">{sheet()}</div>, document.body)}
    </>
  );
}
