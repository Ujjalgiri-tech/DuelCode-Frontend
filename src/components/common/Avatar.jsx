import { useEffect, useState } from "react";
import { cn } from "../../utils/helpers";
import { mediaUrl } from "../../services/api";

const SIZES = {
  sm: "w-9 h-9 text-xs",
  md: "w-11 h-11 text-sm",
  lg: "w-16 h-16 text-lg",
  xl: "w-24 h-24 text-2xl",
  "2xl": "w-28 h-28 text-3xl",
};

export function Avatar({ src, name, size = "md", className }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);

  const sizes = SIZES[size] || SIZES.md;
  const initials = name
    ? name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";
  const resolved = mediaUrl(src);
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent-bg text-accent font-semibold",
        sizes,
        className
      )}
    >
      {resolved && !failed ? (
        <img
          src={resolved}
          alt={name ? `${name} profile picture` : "Profile picture"}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </div>
  );
}

export default Avatar;
