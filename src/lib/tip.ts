import { TooltipCreateHandle } from "../components/ui/tooltip";

export type TipPayload = {
  text: string;
  side?: "top" | "bottom";
  mono?: boolean;
};

export const tipHandle = TooltipCreateHandle<TipPayload>();
