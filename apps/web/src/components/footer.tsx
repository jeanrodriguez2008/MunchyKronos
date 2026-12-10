import Image from 'next/image';
import Link from 'next/link';

const JR_URL = 'https://jeanrodriguez.onrender.com';

export function Footer() {
  return (
    <footer className="mt-10 border-t bg-card">
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-6">
        <Link
          href={JR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col items-center gap-2"
        >
          <Image
            src="/logo-jr.png"
            alt="logoJR"
            width={56}
            height={56}
            className="rounded-full transition-opacity group-hover:opacity-80"
          />
          <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground">
            Soluciones de Automatización a la Medida
          </span>
        </Link>
      </div>
    </footer>
  );
}
