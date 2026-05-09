interface Props {
  className?: string;
  /** Tailwind text-size class controls the height; the X scales to match. */
}

/**
 * NEXUS wordmark.
 *
 * The four letters are typed in Poppins so they pick up the global font.
 * The middle X is hand-drawn as four chevron arms with a diamond notch in
 * the center — the signature mark from the brand sheet.
 */
export function NexusWordmark({ className = "" }: Props) {
  return (
    <span
      className={
        "inline-flex items-center font-bold tracking-[0.06em] leading-none select-none " +
        className
      }
    >
      <span>NE</span>
      <NexusX />
      <span>US</span>
    </span>
  );
}

function NexusX() {
  /* The X is sized to the surrounding cap-height via 1em. The viewBox is the
     proportions of a capital letter; the four polygons each form one arm of
     the X, all stopping short of the center, leaving a diamond gap. */
  return (
    <svg
      viewBox="0 0 64 80"
      className="h-[0.78em] w-[0.66em] mx-[0.02em]"
      fill="currentColor"
      aria-hidden
    >
      {/* Each arm is a parallelogram from a corner toward the center; the
          inner edge stops short at ~16/64 of the way in, creating the gap. */}
      {/* top-left arm */}
      <polygon points="0,0 14,0 32,28 24,36 0,8" />
      {/* top-right arm */}
      <polygon points="64,0 50,0 32,28 40,36 64,8" />
      {/* bottom-left arm */}
      <polygon points="0,80 14,80 32,52 24,44 0,72" />
      {/* bottom-right arm */}
      <polygon points="64,80 50,80 32,52 40,44 64,72" />
    </svg>
  );
}
