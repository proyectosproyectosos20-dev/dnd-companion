import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-8">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <svg width="150" height="150" viewBox="0 0 210 210" aria-label="Sello de Dicehall" className="self-center">
          <path d="M105 8 A97 97 0 0 1 200 90 M205 115 A100 100 0 0 1 120 202 M90 204 A98 98 0 0 1 12 120 M8 92 A98 98 0 0 1 80 12" fill="none" stroke="#cfa74f" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="105,60 144,128 66,123" fill="none" stroke="#86e0d4" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <h1 className="titulo text-center text-5xl">Dicehall</h1>
        <p className="mb-4 text-center text-lg italic" style={{ color: "var(--muted)" }}>
          Tu mesa de D&amp;D, en persona o a distancia.
        </p>
        <Link href="/login" className="btn btn-oro">Entrar</Link>
        <Link href="/login" className="btn btn-piedra">Crear cuenta</Link>
        <Link href="#" className="btn btn-magia">Jugar rápido, sin sala</Link>
      </div>
    </main>
  );
}