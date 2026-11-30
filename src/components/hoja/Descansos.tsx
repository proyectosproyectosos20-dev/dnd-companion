import { useState } from "react";
import { clase, modificador } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";
import AprendeMas from "@/components/tutorial/AprendeMas";
import type { PropsPestana } from "./hoja";

// Descanso corto (1 hora): gastar dados de golpe para curarse; el brujo recupera sus espacios de pacto.
// Descanso largo (8 horas): vida al máximo, espacios de conjuro, la mitad de los dados de golpe y −1 de agotamiento.
export default function Descansos({ pj, guardar, tirarDados }: PropsPestana) {
  const avisar = useAviso();
  const [abierto, setAbierto] = useState<"corto" | "largo" | null>(null);
  const c = clase(pj.class);
  const dado = c?.dadoGolpe ?? 8;
  const total = pj.level;
  const usados = Math.min(total, pj.details?.dados_golpe_usados ?? 0);
  const libres = total - usados;
  const con = modificador(pj.abilities.con ?? 10);
  const formula = con === 0 ? `1d${dado}` : `1d${dado}${con > 0 ? "+" : ""}${con}`;
  const pacto = c?.conjuros?.tipo === "pacto";
  const recuperaDados = Math.max(1, Math.floor(total / 2));
  const combate = pj.details?.combate ?? {};

  function gastarDado() {
    const r = tirarDados("Dado de golpe", formula);
    if (r === null) return;
    const cura = Math.max(0, r);
    const nueva = Math.min(pj.hp_max, pj.hp_current + cura);
    guardar({ hp_current: nueva, details: { ...(pj.details ?? {}), dados_golpe_usados: usados + 1 } });
    avisar(nueva === pj.hp_max ? `Recuperas ${cura} puntos de golpe: ¡vida al máximo!` : `Recuperas ${cura} puntos de golpe.`, "exito");
  }

  function terminarCorto() {
    if (pacto) {
      guardar({ spells: { ...(pj.spells ?? {}), usados: {} } });
      avisar("Descanso corto terminado: recuperas tus espacios de pacto.", "exito");
    } else avisar("Descanso corto terminado.", "info");
    setAbierto(null);
  }

  function descansoLargo() {
    guardar({
      hp_current: pj.hp_max,
      hp_temp: 0,
      spells: { ...(pj.spells ?? {}), usados: {} },
      details: {
        ...(pj.details ?? {}),
        dados_golpe_usados: Math.max(0, usados - recuperaDados),
        combate: { ...combate, muerte: { exitos: 0, fallos: 0 }, agotamiento: Math.max(0, (combate.agotamiento ?? 0) - 1) },
      },
    });
    avisar("¡Descansaste 8 horas! Vida al máximo y espacios de conjuro recuperados.", "exito");
    setAbierto(null);
  }

  return (
    <Tarjeta titulo="Descansos" extra={<span className="apagado">Dados de golpe: {libres}/{total} d{dado}</span>}>
      {!abierto && (
        <div className="grid grid-cols-2 gap-2">
          <Boton variante="piedra" className="text-sm!" onClick={() => setAbierto("corto")}>Descanso corto</Boton>
          <Boton variante="piedra" className="text-sm!" onClick={() => setAbierto("largo")}>Descanso largo</Boton>
        </div>
      )}
      {!abierto && <AprendeMas tema="descansos" className="-my-2" />}

      {abierto === "corto" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm">
            <b className="resaltado">1 hora</b> de descanso. Puedes gastar dados de golpe para curarte: cada uno cura <b className="numero">{formula}</b>.
            {pacto && " Al terminar, recuperas tus espacios de pacto."}
          </p>
          <p className="numero text-center text-lg">
            Vida {pj.hp_current}/{pj.hp_max} · dados libres {libres}/{total}
          </p>
          <Boton onClick={gastarDado} disabled={libres === 0 || pj.hp_current >= pj.hp_max}>
            {libres === 0 ? "No te quedan dados de golpe" : pj.hp_current >= pj.hp_max ? "Ya tienes la vida al máximo" : `Gastar un dado (${formula})`}
          </Boton>
          <Boton variante="piedra" onClick={terminarCorto}>Terminar descanso</Boton>
        </div>
      )}

      {abierto === "largo" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm"><b className="resaltado">8 horas</b> de sueño o reposo. Al terminar:</p>
          <ul className="flex list-none flex-col gap-1 p-0 text-sm">
            <li>✦ Vida al máximo ({pj.hp_max}); la vida temporal desaparece.</li>
            <li>✦ Recuperas todos los espacios de conjuro.</li>
            <li>✦ Recuperas {Math.min(recuperaDados, usados)} dado(s) de golpe (la mitad de tu nivel).</li>
            {(combate.agotamiento ?? 0) > 0 && <li>✦ Tu agotamiento baja un nivel (si comiste y bebiste).</li>}
          </ul>
          <Boton onClick={descansoLargo}>Descansar 8 horas</Boton>
          <Boton variante="magia" onClick={() => setAbierto(null)}>Cancelar</Boton>
        </div>
      )}
    </Tarjeta>
  );
}
