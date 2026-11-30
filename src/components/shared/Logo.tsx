import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The brand lock-up: the capybara mark with its wordmark beside it.
 *
 * The wordmark is live text rather than part of the SVG. The supplied artwork
 * set it in Caveat Brush and named the font without embedding it, so every
 * browser substituted a default face, which rendered at the wrong size,
 * overflowed the viewBox and clipped the word mid-letter. The lettering was
 * removed at the time instead of shipping it broken, which is why the mark has
 * stood alone since.
 *
 * Here the same typeface is loaded properly, with the page, so the lettering
 * renders as it was drawn, stays sharp at any size, scales with the mark, and
 * is real text — selectable, searchable, and read aloud by a screen reader.
 * That last point is why the image carries an empty alt: the name is already
 * in the document, and announcing it twice helps nobody.
 *
 * Latin on every page on purpose. It matches the artwork, both domains and the
 * Uzbek storefront's own spelling; the Russian name belongs in running text,
 * not on the mark.
 */
export default function Logo({
  className,
  markClassName = "h-12 w-auto sm:h-14",
  wordmarkClassName = "text-3xl sm:text-4xl",
  priority = false,
}: {
  className?: string;
  /** Sets the size of the mark; the wordmark is sized separately. */
  markClassName?: string;
  /** Size and colour of the lettering. */
  wordmarkClassName?: string;
  /** True only where the logo is above the fold. */
  priority?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* Intrinsic size matches the viewBox (493×462) so the browser reserves
          the right aspect ratio and never squeezes the mark. */}
      <Image
        src="/capybara-logo.svg"
        alt=""
        aria-hidden
        width={493}
        height={462}
        priority={priority}
        className={cn("object-contain", markClassName)}
      />
      <span
        className={cn(
          "font-wordmark leading-none tracking-tight",
          wordmarkClassName
        )}
      >
        capibara
      </span>
    </span>
  );
}
