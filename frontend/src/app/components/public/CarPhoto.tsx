"use client";

import { useState } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import { FALLBACK_PHOTO, getCarPhoto } from "@/utils/carPhoto";

type Props = {
  marke: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  // Atspindys po ratais – tik dideliam vaizdui automobilio puslapyje.
  reflection?: boolean;
};

// Automobilis iš šono permatomu fonu. Nepavykus įkelti markės nuotraukos, rodomas bendras siluetas.
export default function CarPhoto({ marke, alt, sizes, className, priority, reflection }: Props) {
  const photo = getCarPhoto({ marke });
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const src = failedPhoto === photo ? FALLBACK_PHOTO : photo;

  return (
    <div className={clsx("pointer-events-none select-none", className)}>
      <Image
        src={src}
        alt={alt}
        width={1560}
        height={600}
        sizes={sizes}
        priority={priority}
        quality={92}
        onError={() => setFailedPhoto(photo)}
        className="relative h-auto w-full"
      />
      {reflection && (
        <Image
          src={src}
          alt=""
          aria-hidden
          width={1560}
          height={600}
          sizes={sizes}
          className="-mt-[6.1%] h-auto w-full -scale-y-100 opacity-30 blur-[1px] [mask-image:linear-gradient(to_top,black,transparent_45%)]"
        />
      )}
    </div>
  );
}
