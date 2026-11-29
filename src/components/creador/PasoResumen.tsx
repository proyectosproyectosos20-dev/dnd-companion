import { ATRIBUTOS, bonoCompetencia, modificador, texto } from "@/lib/reglas";
import Tarjeta from "@/components/Tarjeta";
import MarcoRaza from "@/components/MarcoRaza";
import { selloDeRaza } from "@/lib/razas/sellos";
import { nombreAtributo, nombreHabilidad, type PropsPaso } from "./comun";

function Dato({ etiqueta, valor, nota }: { etiqueta: string; valor: string | number; nota?: string }) {
  return (
    <div className="tarjeta p-2.5! text-center!">
      <div className="etiqueta">{etiqueta}</div>
      <div className="numero text-2xl">{valor}</div>
      {nota && <div className="apagado text-xs">{nota}</div>}
    </div>
  );
}

export default function PasoResumen({ b, k }: PropsPaso) {
  const r = k.raza!, c = k.clase!;
  const trasfondo = b.trasfondo === "otro" ? b.trasfondoTexto.trim() : k.trasfondo?.nombre;
  return (
    <>
      <div className="flex flex-col items-center text-center">
        <MarcoRaza raza={r.clave} tam={180} />
        {selloDeRaza(r.clave) && <span className="runa resaltado -mt-1 text-lg" aria-hidden>{selloDeRaza(r.clave)!.runa}</span>}
        <div className="etiqueta mt-1">{[k.subraza?.nombre ?? r.nombre, c.nombre, trasfondo].filter(Boolean).join(" · ")} · Nivel 1</div>
        <h2 className="titulo text-4xl">{b.nombre.trim()}</h2>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Dato etiqueta="Vida" valor={k.vida} nota={`d${c.dadoGolpe} + CON`} />
        <Dato etiqueta="CA" valor={k.ca} nota="sin armadura" />
        <Dato etiqueta="Velocidad" valor={`${k.velocidad.toLocaleString("es")} m`} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Dato etiqueta="Iniciativa" valor={texto(modificador(k.finales.dex))} />
        <Dato etiqueta="Competencia" valor={texto(bonoCompetencia(1))} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ATRIBUTOS.map((a) => (
          <div key={a.clave} className="tarjeta p-2.5! text-center!">
            <div className="runa resaltado" aria-hidden>{a.runa}</div>
            <div className="etiqueta">{a.corto}</div>
            <div className="numero text-2xl">{k.finales[a.clave]}</div>
            <div className="resaltado numero text-sm">{texto(modificador(k.finales[a.clave]))}</div>
          </div>
        ))}
      </div>

      <Tarjeta titulo="Competencias">
        <p className="text-sm">
          <span className="apagado">Salvaciones: </span>
          {k.salvaciones.map((s) => <span key={s} className="chip">{nombreAtributo(s).nombre}</span>)}
        </p>
        <p className="text-sm">
          <span className="apagado">Habilidades: </span>
          {k.habilidades.map((h) => <span key={h} className="chip magia">{nombreHabilidad(h)}</span>)}
        </p>
        <p className="apagado text-sm">Armaduras: {c.armaduras}. Armas: {c.armas}.</p>
      </Tarjeta>

      <Tarjeta titulo={`Rasgos de ${r.nombre}`}>
        <p className="text-sm">{[...r.rasgos, ...(k.subraza?.rasgos ?? [])].map((x) => x.nombre).join(" · ")}</p>
      </Tarjeta>

      <p className="apagado text-center text-sm">Todo se puede ajustar después en tu hoja. ¡Que ruede el dado!</p>
    </>
  );
}
