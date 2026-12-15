import { AlertTriangle, Monitor } from "lucide-react";

export default function DeviceStreamNotice() {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-background-elevated p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Monitor className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-text">Broadcast from this device</h3>
          <p className="mt-1 text-sm leading-6 text-text-muted">
            Direct camera and microphone broadcasting is not available with this event&apos;s current live-stream service.
            It accepts RTMP broadcasts from streaming apps.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3 rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600 dark:text-yellow-300" />
        <p className="text-sm leading-6 text-yellow-700 dark:text-yellow-200">
          To go live now, choose <strong>Use another app</strong> and connect OBS Studio, Streamlabs, Wirecast, XSplit, or vMix.
        </p>
      </div>
    </section>
  );
}
