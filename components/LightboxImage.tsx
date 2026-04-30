"use client";

import { useState } from "react";

import { SmartImage } from "./SmartImage";

type Props = {
  src: string;
  alt: string;
  className?: string;
};

export function LightboxImage({ src, alt, className }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block w-full text-left">
        <SmartImage src={src} alt={alt} width={1600} height={1000} className={className} priority />
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div className="relative h-full w-full max-w-5xl">
            <SmartImage src={src} alt={alt} fill className="object-contain" sizes="100vw" priority />
          </div>
        </div>
      )}
    </>
  );
}
