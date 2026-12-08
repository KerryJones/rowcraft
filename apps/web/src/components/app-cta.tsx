import Link from 'next/link';
import { PLAY_STORE_URL } from '@/lib/seo';

interface AppCtaProps {
  title?: string;
}

export function AppCta({ title = 'Row this on your PM5' }: AppCtaProps) {
  return (
    <section className="not-prose my-8 rounded-xl border border-gray-800 bg-gray-900 p-6 text-center">
      <h2 className="mb-2 text-lg font-semibold text-white">{title}</h2>
      <p className="mb-5 text-sm text-gray-400">
        The RowCraft Android app connects to your Concept2 PM5 over Bluetooth and guides every session with
        live pace targets. Free.
      </p>
      <a
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-500"
      >
        Get it on Google Play
      </a>
      <p className="mt-4 text-xs text-gray-500">
        Android only, currently in beta. If the listing won&apos;t open for you,{' '}
        <Link href="/contact" className="text-blue-400 hover:text-blue-300">
          get in touch
        </Link>{' '}
        and I&apos;ll add you.
      </p>
    </section>
  );
}
