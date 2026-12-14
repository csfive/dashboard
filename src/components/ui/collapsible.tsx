import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import type React from "react";
import { cn } from "../../lib/utils";

export function Collapsible(props: CollapsiblePrimitive.Root.Props): React.ReactElement {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

export function CollapsibleTrigger({
  className,
  ...props
}: CollapsiblePrimitive.Trigger.Props): React.ReactElement {
  return (
    <CollapsiblePrimitive.Trigger
      className={className}
      data-slot="collapsible-trigger"
      {...props}
    />
  );
}

export function CollapsiblePanel({
  className,
  children,
  ...props
}: CollapsiblePrimitive.Panel.Props): React.ReactElement {
  return (
    <CollapsiblePrimitive.Panel
      className={cn(
        "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-out",
        "data-starting-style:h-0 data-starting-style:opacity-0",
        "data-ending-style:pointer-events-none data-ending-style:h-0 data-ending-style:opacity-0",
        "motion-reduce:transition-none",
        className,
      )}
      data-slot="collapsible-panel"
      {...props}
    >
      <div className="transition-transform duration-200 ease-out in-data-starting-style:-translate-y-1 in-data-ending-style:-translate-y-1 motion-reduce:transition-none">
        {children}
      </div>
    </CollapsiblePrimitive.Panel>
  );
}
