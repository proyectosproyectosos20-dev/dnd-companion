import { ATRIBUTOS, clase, conjuros, texto, type Atributos } from "@/lib/reglas";
import { Pulsable } from "@/components/Ayuda";
import type { PropsPestana } from "./hoja";

export default function PestanaConjuros({ pj, tirar }: PropsPestana) {
  const c = clase(pj.class);
  const datos = c ? conjuros(c, pj.abilities as Atributos, pj.level) : null;

  if (!c?.conjuros) return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <span className="runa resaltado text-5xl" aria-hidden>ᛉ</span>
      <p className="text-lg">{c ? `Los ${c.nombre.toLowerCase()}s no lanzan conjuros.` : "Tu clase no lanza conjuros."}</p>
      <p className="apagado">Tu fuerza está en otras cosas: revisa la pestaña Combate. Si algún objeto o rasgo te da magia, tu DM te dirá cómo usarla.</p>
    </div>
  );

  if (!datos) return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <span className="runa resaltado text-5xl" aria-hidden>ᛉ</span>
      <p className="text-lg">Tu magia despierta en el nivel {c.conjuros.desdeNivel}.</p>
      <p className="apagado">Cuando subas de nivel aparecerán aquí tu CD y tu bono de ataque de conjuros.</p>
    </div>
  );

  const attr = ATRIBUTOS.find((a) => a.clave === datos.atributo)!.nombre;
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Pulsable className="tarjeta tarjeta-bloque items-center gap-0! text-center!"
          ayuda={{ titulo: "CD de salvación de conjuros", texto: `Lo que tus enemigos deben igualar o superar para resistir tus conjuros. Es 8 + competencia + modificador de ${attr}.` }}>
          <span className="etiqueta">CD de conjuros</span>
          <span className="numero text-3xl">{datos.cd}</span>
        </Pulsable>
        <Pulsable className="tarjeta tarjeta-bloque items-center gap-0! text-center!"
          onTocar={() => tirar("Ataque de conjuro", datos.ataque)}
          ayuda={{ titulo: "Ataque de conjuro", texto: `Lo que sumas al d20 cuando un conjuro pide tirada de ataque. Toca para tirarlo.` }}>
          <span className="etiqueta">Ataque</span>
          <span className="numero resaltado text-3xl">{texto(datos.ataque)}</span>
        </Pulsable>
      </div>
      <p className="apagado text-center">Lanzas conjuros con <b className="resaltado">{attr}</b>.</p>
      <p className="apagado text-center text-sm">Muy pronto aquí: espacios de conjuro y tu lista de conjuros.</p>
    </>
  );
}
