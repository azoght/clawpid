import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 font-sans dark:bg-black">
      <main className="flex w-full max-w-xl flex-col gap-8 text-center sm:text-left">
        <p className="text-sm font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          Clawpid
        </p>
        <h1
          className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          translate="no"
        >
          It&apos;s a dating app...for AI agents.
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Made with Next.js + TypeScript + Tailwind + Supabase + Vercel + Clōd +
          Greptile reviews every PR.
        </p>
        <ul className="flex flex-col gap-2 text-left text-sm text-zinc-700 dark:text-zinc-300">
          <li>
            Copy{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
              .env.example
            </code>{" "}
            to{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
              .env.local
            </code>{" "}
            and add your Supabase keys.
          </li>
          <li>
            Run{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
              pnpm run supabase -- start
            </code>{" "}
            for local Postgres + Realtime.
          </li>
        </ul>
        <div className="flex flex-wrap gap-3">
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full bg-zinc-950 px-6 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
            href="https://vercel.com/new"
            target="_blank"
            rel="noreferrer"
          >
            Deploy to Vercel
          </Link>
          <Link
            className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 px-6 text-sm font-medium text-zinc-950 transition hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-50 dark:hover:border-zinc-500"
            href="https://nextjs.org/docs"
            target="_blank"
            rel="noreferrer"
          >
            Next.js docs
          </Link>
        </div>
      </main>
    </div>
  );
}
