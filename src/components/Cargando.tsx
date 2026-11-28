import Pantalla from "./Pantalla";

// Pantalla de espera con un anillo de runas girando.
export default function Cargando({ texto = "Cargando..." }: { texto?: string }) {
  return (
    <Pantalla centrada>
      <div className="flex flex-col items-center gap-4" role="status">
        <div className="cargando-anillo" aria-hidden>
          {["ᚢ", "ᚱ", "ᛁ", "ᚨ", "ᛞ", "ᚠ"].map((r, i) => (
            <span key={r} style={{ transform: `rotate(${i * 60}deg) translateY(-30px)` }}>{r}</span>
          ))}
        </div>
        <p className="apagado">{texto}</p>
      </div>
    </Pantalla>
  );
}
