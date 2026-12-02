"use client";

import React from "react";

// Opens the print dialog, where "Save as PDF" is an option. Print styles show only the letter.
export const SavePdfButton: React.FC = () => (
  <button
    type="button"
    onClick={() => window.print()}
    className="font-bold text-sm uppercase tracking-wider text-[#1E3A8A] hover:text-[#DC2626] underline underline-offset-4 cursor-pointer print:hidden"
  >
    View as PDF
  </button>
);
