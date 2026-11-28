export const CARAS = [4, 6, 8, 10, 12, 20, 100];

// Botonera con los dados clásicos. Quien la usa decide qué hacer al tirar.
export default function DadosRapidos({ onTirar }: { onTirar: (caras: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {CARAS.map((c) => (
        <button key={c} type="button" className="mini numero w-full! text-base!" onClick={() => onTirar(c)}>d{c}</button>
      ))}
    </div>
  );
}
