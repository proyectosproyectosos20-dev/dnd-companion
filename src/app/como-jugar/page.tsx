import Link from "next/link";
import type { ReactNode } from "react";
import Boton from "@/components/Boton";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";
import CreditoSrd from "@/components/tutorial/CreditoSrd";
import { Dado } from "@/components/ResultadoDado";

export const metadata = { title: "Cómo jugar · Dicehall" };

const SECCIONES = [
  { id: "que-es", titulo: "¿Qué es esto?" },
  { id: "hoja", titulo: "Tu hoja" },
  { id: "tirar", titulo: "Cómo tirar" },
  { id: "sala", titulo: "Jugar en una sala" },
  { id: "combate", titulo: "En combate" },
  { id: "palabras", titulo: "Palabras raras" },
];

function Seccion({ id, titulo, runa, children }: { id: string; titulo: string; runa: string; children: ReactNode }) {
  return (
    <section id={id} className="tarjeta tarjeta-bloque guia scroll-mt-4">
      <h2 className="titulo flex items-center gap-3 text-2xl">
        <span className="runa resaltado text-xl" aria-hidden>{runa}</span>{titulo}
      </h2>
      {children}
    </section>
  );
}

function Punto({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div>
      <b className="resaltado">{nombre}.</b> {children}
    </div>
  );
}

// Guía para principiantes: qué es cada parte de la hoja, cómo tirar y cómo jugar en una sala.
export default function ComoJugar() {
  return (
    <Pantalla>
      <Encabezado volver={{ href: "/", texto: "Inicio" }} titulo="Cómo jugar" />

      <p className="apagado -mt-2">Lo justo para empezar tu primera partida. Lo demás se aprende jugando.</p>

      <Tarjeta href="/aprender">
        <span className="flex items-center gap-3">
          <span className="runa resaltado text-3xl" aria-hidden>ᛊ</span>
          <span className="flex flex-col">
            <span className="font-bold">¿Prefieres aprender paso a paso?</span>
            <span className="apagado text-sm">La Senda del Aventurero: lecciones cortas con dados de verdad y un combate de práctica ›</span>
          </span>
        </span>
      </Tarjeta>

      <nav aria-label="Secciones de la guía" className="flex flex-wrap gap-2">
        {SECCIONES.map((s) => <a key={s.id} href={`#${s.id}`} className="chip magia toque min-h-11">{s.titulo}</a>)}
      </nav>

      <Seccion id="que-es" titulo="¿Qué es esto?" runa="ᚨ">
        <p>
          En <b>Dungeons &amp; Dragons</b> cada jugador interpreta a un héroe y el <b>DM</b> (el «máster») cuenta la historia,
          da vida al mundo y decide qué pasa. No se gana ni se pierde: se vive una aventura juntos.
        </p>
        <p>
          Cuando tu personaje intenta algo difícil (saltar un abismo, convencer a un guardia, atacar a un orco),
          <b> tiras un dado de 20 caras</b> para ver si lo consigue. Dicehall guarda tu hoja, hace las cuentas y tira por ti.
        </p>
        <p className="apagado text-sm">La voz y el video siguen en Discord; Dicehall es la mesa: hojas, dados y sala compartida.</p>
      </Seccion>

      <Seccion id="hoja" titulo="Tu hoja" runa="ᛟ">
        <p>Tiene 4 pestañas: <b>Principal</b>, <b>Combate</b>, <b>Historia</b> y <b>Conjuros</b>.</p>
        <div className="flex items-center gap-4">
          <span className="piedra-ejemplo pa" aria-hidden>
            <span className="pa"><span className="runa resaltado text-xs">ᚢ</span><b className="mod text-xl">+3</b><small>FUE 16</small></span>
          </span>
          <p className="text-sm">
            Las <b>6 piedras</b> son tus atributos. El número grande (<b className="resaltado">+3</b>) es lo que sumas al dado;
            el pequeño (16) es tu puntuación. <b>Toca una piedra para tirar.</b>
          </p>
        </div>
        <Punto nombre="Fuerza">golpear fuerte, empujar, trepar.</Punto>
        <Punto nombre="Destreza">agilidad, puntería, esconderse.</Punto>
        <Punto nombre="Constitución">aguante; da más vida.</Punto>
        <Punto nombre="Inteligencia">memoria y conocimientos.</Punto>
        <Punto nombre="Sabiduría">intuición y darse cuenta de cosas.</Punto>
        <Punto nombre="Carisma">convencer, engañar, inspirar.</Punto>
        <hr className="border-[var(--borde-suave)]" />
        <Punto nombre="Vida (puntos de golpe)">está en el centro. Si llega a 0 caes inconsciente.</Punto>
        <Punto nombre="CA (clase de armadura)">lo difícil que es golpearte.</Punto>
        <Punto nombre="Habilidades">debajo de las piedras, agrupadas por atributo. El rombo relleno ◆ significa que tu personaje
          es bueno en eso y suma su bonificador de competencia.</Punto>
        <p className="rounded-sm bg-[rgba(134,224,212,0.08)] p-3 text-sm">
          <b className="resaltado">Truco:</b> <b>mantén pulsado</b> cualquier cosa de la hoja medio segundo y te explica qué es.
        </p>
      </Seccion>

      <Seccion id="tirar" titulo="Cómo tirar" runa="ᛞ">
        <div className="flex items-center gap-4">
          <Dado caras={20} valor={14} tam={64} />
          <p>
            Tiras <b>1d20</b> (un dado de 20) y sumas tu bono. Si el total iguala o supera la dificultad que dice el DM, ¡lo logras!
            Ejemplo: 14 + 3 = <b className="numero">17</b>.
          </p>
        </div>
        <Punto nombre="20 natural">si el dado sale 20, ¡es un crítico! En un ataque haces el doble de dados de daño.</Punto>
        <Punto nombre="1 natural">una pifia: algo sale mal.</Punto>
        <Punto nombre="Ventaja">tiras dos d20 y te quedas el mejor (cuando algo te favorece).</Punto>
        <Punto nombre="Desventaja">tiras dos y te quedas el peor (cuando algo te estorba).</Punto>
        <p className="text-sm">
          Elige ventaja o desventaja en la barra de abajo de la hoja <i>antes</i> de tirar. Para otros dados usa
          <b> «Más dados»</b> o la pestaña <b>Dados</b>: puedes escribir fórmulas como <b className="numero">2d6+3</b>
          (dos dados de 6 más 3).
        </p>
      </Seccion>

      <Seccion id="sala" titulo="Jugar en una sala" runa="ᛗ">
        <ol className="flex list-none flex-col gap-2 p-0">
          <li><b className="resaltado">1.</b> El DM va a <b>Salas → Crear sala</b> y comparte el <b>código de 6 letras</b>.</li>
          <li><b className="resaltado">2.</b> Cada jugador va a <b>Salas</b>, escribe el código y pulsa <b>Entrar a la sala</b>.</li>
          <li><b className="resaltado">3.</b> Elige tu personaje en <b>«Tu personaje en esta sala»</b>.</li>
          <li><b className="resaltado">4.</b> Abre tu hoja: lo que tires se verá en la sala para todos, en vivo.</li>
        </ol>
        <Punto nombre="Tirada secreta">marca la casilla antes de tirar: solo la verá el DM.</Punto>
        <Punto nombre="Chat">escribe al grupo en «La mesa». El DM puede borrar mensajes.</Punto>
        <Punto nombre="Notas de la sesión">el DM apunta ahí la misión y los nombres importantes.</Punto>
        <Punto nombre="Sin internet">usa <Link href="/rapido" className="resaltado underline">Jugar rápido</Link>: dados y hoja guardados en tu dispositivo.</Punto>
      </Seccion>

      <Seccion id="combate" titulo="En combate" runa="ᛏ">
        <Punto nombre="Iniciativa">cuando el DM diga «¡tiren iniciativa!», toca el botón en la sala. Se ordena sola y te avisa cuando es tu turno.</Punto>
        <Punto nombre="Atacar">en la pestaña Combate, cada arma tiene <b>Atacar</b> (d20) y <b>Daño</b>. Si aciertas, tira el daño.</Punto>
        <Punto nombre="Recibir daño">toca <b>Daño</b> en tu vida y escribe cuánto. Para curarte, <b>Curar</b>.</Punto>
        <Punto nombre="A 0 de vida">en tu turno tiras «salvación contra muerte»: 3 éxitos y te salvas, 3 fallos y… mejor que te curen antes.</Punto>
        <Punto nombre="Descansar">un descanso corto (1 hora) te deja curarte con tus dados de golpe; uno largo (8 horas) te deja como nuevo.</Punto>
      </Seccion>

      <Seccion id="palabras" titulo="Palabras raras" runa="ᚠ">
        <Punto nombre="DM">el «director de juego» (la sigla viene del inglés): quien dirige la partida.</Punto>
        <Punto nombre="PNJ">personaje no jugador: los que interpreta el DM.</Punto>
        <Punto nombre="d6, d20…">un dado de 6 caras, de 20 caras… «2d6» son dos dados de 6.</Punto>
        <Punto nombre="CD">clase de dificultad: el número que hay que igualar o superar.</Punto>
        <Punto nombre="PG">puntos de golpe, es decir, tu vida.</Punto>
        <Punto nombre="Salvación">tirada para resistir algo (un veneno, una trampa, un conjuro).</Punto>
        <Punto nombre="Competencia">bono que sumas en lo que tu personaje sabe hacer bien (+2 al empezar).</Punto>
        <Punto nombre="Truco">conjuro que se puede lanzar sin gastar espacios, todas las veces que quieras.</Punto>
        <Punto nombre="XP">experiencia: la da el DM y al juntar suficiente subes de nivel.</Punto>
      </Seccion>

      <Boton href="/personajes">¡A jugar!</Boton>
      <CreditoSrd />
    </Pantalla>
  );
}
