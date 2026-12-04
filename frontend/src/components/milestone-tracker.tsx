import { STATUS_STEPS } from "@/lib/deals";
import { cn } from "@/lib/utils";

export function MilestoneTracker({ status }: { status: number }) {
  return (
    <ol className="space-y-0">
      {STATUS_STEPS.map((step, index) => {
        const complete = status > step.id || status === 4;
        const current = status === step.id && status !== 4;
        return (
          <li key={step.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold",
                  complete && "border-primary bg-primary text-primary-foreground",
                  current && "border-primary text-primary",
                  !complete && !current && "border-border text-muted-foreground"
                )}
              >
                {index + 1}
              </span>
              {index < STATUS_STEPS.length - 1 ? (
                <span className={cn("my-1 w-px flex-1 bg-border", complete && "bg-primary")} style={{ minHeight: 28 }} />
              ) : null}
            </div>
            <div className="pb-5">
              <p className={cn("text-sm font-medium", !complete && !current && "text-muted-foreground")}>{step.label}</p>
              <p className="text-sm text-muted-foreground">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
