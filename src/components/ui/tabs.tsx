import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import type React from "react";
import { cn } from "../../lib/utils";

export function Tabs({
  className,
  ...props
}: TabsPrimitive.Root.Props): React.ReactElement {
  return <TabsPrimitive.Root className={cn("flex flex-col", className)} data-slot="tabs" {...props} />;
}

export function TabsList({
  className,
  children,
  ...props
}: TabsPrimitive.List.Props): React.ReactElement {
  return (
    <TabsPrimitive.List
      className={cn(
        "relative z-0 inline-flex w-fit items-center justify-center gap-0.5 rounded-lg bg-muted p-0.5 text-muted-foreground",
        className,
      )}
      data-slot="tabs-list"
      {...props}
    >
      {children}
      <TabsPrimitive.Indicator
        className="absolute bottom-0 left-0 -z-1 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) -translate-y-(--active-tab-bottom) rounded-md bg-background shadow-sm/5 transition-[width,translate] duration-200 ease-out motion-reduce:transition-none dark:bg-input"
        data-slot="tab-indicator"
      />
    </TabsPrimitive.List>
  );
}

export function TabsTab({
  className,
  ...props
}: TabsPrimitive.Tab.Props): React.ReactElement {
  return (
    <TabsPrimitive.Tab
      className={cn(
        "relative flex h-6 shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-md border border-transparent px-2 text-[11.5px] font-medium text-muted-foreground outline-none transition-[color,transform] duration-150 ease-out active:scale-96 focus-visible:ring-2 focus-visible:ring-ring data-active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      data-slot="tabs-tab"
      {...props}
    />
  );
}
