import React from "react";
import { MAX_QTY } from "@/lib/shop";

interface QtyStepperProps {
  max?: number;
  name: string;
  onChange: (n: number) => void;
  value: number;
}

const stepBtn =
  "w-10 h-10 border-2 border-black bg-white text-black font-black text-xl cursor-pointer hover:bg-black hover:text-white transition disabled:opacity-30 disabled:cursor-not-allowed";

export const QtyStepper: React.FC<QtyStepperProps> = ({ max = MAX_QTY, name, onChange, value }) => (
  <div className="flex items-center gap-2">
    <button type="button" aria-label={`Remove one ${name}`} className={stepBtn} disabled={value === 0} onClick={() => onChange(value - 1)}>
      −
    </button>
    <span className="w-8 text-center font-black text-lg" aria-live="polite">
      {value}
    </span>
    <button type="button" aria-label={`Add one ${name}`} className={stepBtn} disabled={value >= max} onClick={() => onChange(value + 1)}>
      +
    </button>
  </div>
);
