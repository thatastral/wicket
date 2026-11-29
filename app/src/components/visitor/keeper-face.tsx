import officeArt from "./art/office-tab.jpg";

/** The Keeper's head and hat, cropped from the office frame, in a jade-ringed portrait tile. */
export function KeeperFace({ className = "size-32", ring = true }: { className?: string; ring?: boolean }) {
  return (
    <span
      aria-hidden
      className={`block shrink-0 rounded-[18px] border-[4px] border-line bg-panel-2 bg-no-repeat ${
        ring ? "shadow-[0_0_0_4px_var(--color-jade),0_6px_0_4px_var(--color-line)]" : "shadow-[0_4px_0_rgba(0,0,0,.55)]"
      } ${className}`}
      style={{ backgroundImage: `url(${officeArt.src})`, backgroundSize: "620% auto", backgroundPosition: "50% 22%" }}
    />
  );
}
