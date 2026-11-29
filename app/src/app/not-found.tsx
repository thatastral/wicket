import Link from "next/link";
import { WicketMark } from "@/components/brand/wicket-mark";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-night px-6 text-paper">
      <div className="max-w-md text-center">
        <WicketMark className="mx-auto h-20 w-auto text-paper/80" glow={false} />
        <p className="mt-8 font-type text-[12px] tracking-[0.3em] text-paper/45 uppercase">No such door</p>
        <h1 className="mt-3 font-display text-[56px] leading-[0.9] font-extrabold uppercase">Wrong alley</h1>
        <p className="mt-4 font-serif text-[17px] leading-relaxed text-paper/70 ">
          There&apos;s no door by that name, or its owner has closed it for now. Check the link you were given.
        </p>
        <div className="mt-8 flex justify-center gap-6">
          <Link href="/w/demo" className="inline-flex min-h-11 items-center font-display text-[20px] font-extrabold tracking-[0.04em] text-lamp uppercase underline underline-offset-[6px]">
            Try the demo door
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center font-display text-[20px] font-extrabold tracking-[0.04em] text-paper/70 uppercase underline decoration-paper/30 underline-offset-[6px] hover:text-paper">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
