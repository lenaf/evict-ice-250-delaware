"use client";

import React, { useState } from "react";

interface ShareButtonProps {
  title: string;
}

// Opens the phone's share sheet, or copies the page link on desktop.
export const ShareButton: React.FC<ShareButtonProps> = ({ title }) => {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet dismissed or clipboard blocked */
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className="font-bold text-sm uppercase tracking-wider text-white/80 hover:text-[#FFD600] transition cursor-pointer"
    >
      {copied ? "Link copied" : "Share"}
    </button>
  );
};
