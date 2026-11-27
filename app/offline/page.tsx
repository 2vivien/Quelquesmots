import Image from "next/image";
import Link from "next/link";

/** Page de repli affichée par le service worker quand le réseau est indisponible. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 py-16 text-center">
      <Image
        src="/icons/icon-192.png"
        alt="Logo Quelques mots"
        width={112}
        height={112}
        className="rounded-2xl border-2 border-encre bg-white shadow-[4px_4px_0_0_var(--color-encre)]"
      />
      <h1 className="font-display text-[30px] uppercase leading-none tracking-tight text-encre">
        Pas de réseau
      </h1>
      <p className="font-serif text-lg italic text-muted">
        Les mots reviendront dès que la connexion sera de retour.
      </p>
      <Link href="/" className="btn-jaune">Réessayer</Link>
    </div>
  );
}
