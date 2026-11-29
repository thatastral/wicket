import Link from "next/link";
import { WicketWordmark } from "@/components/brand/wicket-mark";
import { Icon } from "@/components/game/icon";
import { IconTile } from "@/components/game/kit";

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#100c0a] px-4 py-16 font-ui font-medium text-[#fffaf0]">
      <div aria-hidden className="rays-game pointer-events-none absolute top-1/2 left-1/2 size-[1400px] -translate-x-1/2 -translate-y-1/2 opacity-60" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_35%,rgba(0,0,0,.8)_100%)]" />
      <Link href="/" aria-label="Wicket home" className="absolute top-[max(1.25rem,env(safe-area-inset-top))] left-4 inline-flex min-h-11 items-center sm:top-6 sm:left-6">
        <WicketWordmark className="text-[30px] sm:text-[34px]" />
      </Link>
      <div className="panel-game relative w-full max-w-[540px] p-6 pt-12 text-center sm:p-9 sm:pt-14">
        <div className="absolute -top-10 left-1/2 -translate-x-1/2">
          <IconTile icon="padlock" tone="ember" className="size-20" />
        </div>
        <p className="font-game text-[17px] text-jade-hi">Wrong alley</p>
        <h1 className="title-game mt-1 text-[48px] text-cream sm:text-[56px]">No such door</h1>
        <p className="mx-auto mt-4 max-w-sm text-[16px] leading-relaxed text-cream/75">
          There&apos;s no door by that name, or its owner has closed it for now. Check the link you were given.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-[1.45fr_1fr]">
          <Link href="/w/demo" className="btn-game btn-jade text-[19px]! whitespace-nowrap">
            <Icon name="door-ring-handle" className="size-[1.15em]" />
            Try the demo door
          </Link>
          <Link href="/" className="btn-game btn-cream text-[19px]! whitespace-nowrap">
            <Icon name="ui-house" className="size-[1.15em]" />
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
