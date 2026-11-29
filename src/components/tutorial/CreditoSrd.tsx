import { CREDITO_EN, CREDITO_ES, URL_LICENCIA, URL_SRD } from "@/lib/tutorial/creditos";

// Crédito del SRD 5.1: frase en español, texto original en inglés y los dos enlaces
// (como botones de texto de 44 px para poder tocarlos bien en el celular).
export default function CreditoSrd() {
  return (
    <footer className="apagado flex flex-col gap-2 text-center text-xs" aria-label="Créditos de las reglas">
      <p>{CREDITO_ES}</p>
      <p lang="en" className="break-words italic">{CREDITO_EN}</p>
      <div className="flex flex-wrap justify-center gap-x-4">
        <a href={URL_SRD} target="_blank" rel="noopener noreferrer" className="resaltado toque">SRD 5.1 ›</a>
        <a href={URL_LICENCIA} target="_blank" rel="noopener noreferrer" className="resaltado toque">Licencia CC BY 4.0 ›</a>
      </div>
    </footer>
  );
}
