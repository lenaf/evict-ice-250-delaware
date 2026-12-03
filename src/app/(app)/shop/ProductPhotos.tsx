"use client";

import React, { useState } from "react";
import Image from "next/image";
import type { ShopPhoto } from "@/lib/shop";

interface ProductPhotosProps {
  className?: string;
  name: string;
  photos: ShopPhoto[];
}

export const ProductPhotos: React.FC<ProductPhotosProps> = ({ className = "border-b-2 border-black", name, photos }) => {
  const [active, setActive] = useState(0);
  const main = photos[active];

  return (
    <div className={className}>
      <div className="relative aspect-square bg-[#FFD600]">
        {main && <Image src={main.src} alt={main.alt || name} fill sizes="(min-width: 640px) 384px, 90vw" className="object-cover" />}
      </div>
      {photos.length > 1 && (
        <div className="relative z-10 flex gap-2 p-2 border-t-2 border-black overflow-x-auto">
          {photos.map((ph, i) => (
            <button
              key={ph.src}
              type="button"
              aria-label={`Show photo ${i + 1} of ${name}`}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`relative w-14 h-14 shrink-0 border-2 cursor-pointer transition ${i === active ? "border-[#DC2626]" : "border-black hover:border-[#DC2626]"}`}
            >
              <Image src={ph.src} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
