/**
 * Nono dígito brasileiro: a mesma pessoa chega com 12 ou 13 dígitos.
 *
 * ─── O problema, medido contra a WABA real em 2026-07-29 ─────────────────────
 *   envio (funcionou)        5531998966398   13 dígitos
 *   `wa_id` do inbound        553198966398   12 dígitos, sem o nono
 *
 * Sem tratar, o contato que recebe e o que responde viram DOIS — conversa
 * partida, histórico fragmentado, e silencioso.
 *
 * ─── O que o CRM guarda e mostra ────────────────────────────────────────────
 * Celular BR é sempre a forma COM o nono (`+5532984793302`). É o que o
 * brasileiro espera ler e copiar. Fixo (local 2–5) e número de outro país
 * ficam como chegaram — inventar um 9 num fixo fundiria duas pessoas.
 *
 * ─── O que o WhatsApp/WAHA aceitam ──────────────────────────────────────────
 * O wa_id registrado pode omitir o 9. A busca usa as DUAS grafias
 * (`phoneLookupVariants`); o envio pergunta ao transporte (`check-exists`)
 * qual delas existe, em `lib/waha/resolve-contact-whatsapp-id.ts`. Não
 * adivinhar o formato de envio a partir do cadastro.
 */

/** Só dígitos, sem `+`. */
function digitsOf(raw: string): string {
  return raw.replace(/\D/g, "");
}

/**
 * Formas pelas quais este número pode estar gravado. A primeira é sempre a original;
 * a segunda (quando existe) é a contraparte com/sem o nono dígito.
 *
 * Devolve E.164 **com `+`**, que é como `contacts.phone_number` guarda.
 */
export function phoneLookupVariants(raw: string): string[] {
  const d = digitsOf(raw);
  if (d.length === 0) return [];

  const original = `+${d}`;
  // Fora do Brasil o nono dígito não existe — variante única, sem inventar regra.
  if (!d.startsWith("55")) return [original];

  const ddd = d.slice(2, 4);
  const local = d.slice(4);
  // DDD brasileiro válido começa em 1 (11..99). Fora disso não arriscamos nada.
  if (ddd.length !== 2 || !/^[1-9][0-9]$/.test(ddd)) return [original];

  // 12 dígitos: 55 + DDD + 8 locais. Celular antigo perdeu o 9 → a variante o devolve.
  // Só quando o local começa em 6-9, que é a faixa de celular; 2-5 é fixo e fica fora.
  if (local.length === 8) {
    if (!/^[6-9]/.test(local)) return [original];
    return [original, `+55${ddd}9${local}`];
  }

  // 13 dígitos: 55 + DDD + 9 locais começando em 9 → a variante remove o nono.
  //
  // A checagem do que SOBRA é o que torna esta direção tão prudente quanto a outra.
  // Sem ela, um `9` grudado num número de fixo (5531 9 3234-5678) geraria a variante
  // 553132345678 — que é o fixo REAL de outra pessoa. Regra generosa na volta desfaz
  // a cautela da ida, e a fusão de dois contatos não tem retorno.
  if (local.length === 9 && local.startsWith("9") && /^[6-9]/.test(local.slice(1))) {
    return [original, `+55${ddd}${local.slice(1)}`];
  }

  return [original];
}

/**
 * Forma canônica de CRM: celular BR sempre COM o nono dígito.
 *
 * Entre as variantes de busca, a mais longa é a que tem o 9. Fixo e estrangeiro
 * só têm uma variante — devolvem o próprio número.
 */
export function canonicalPhoneBR(raw: string): string {
  const variants = phoneLookupVariants(raw);
  if (variants.length === 0) return raw.trim();
  return variants.reduce((a, b) => (digitsOf(a).length >= digitsOf(b).length ? a : b));
}

/** Exibição: mesma regra da gravação. Vazio continua vazio. */
export function phoneForDisplay(raw: string | null | undefined): string {
  if (raw == null || !raw.trim()) return "";
  return canonicalPhoneBR(raw);
}

/**
 * Os dois números são a MESMA pessoa, considerando o nono dígito?
 *
 * Útil para asserção e para decidir merge.
 */
export function samePhone(a: string, b: string): boolean {
  const va = new Set(phoneLookupVariants(a));
  return phoneLookupVariants(b).some((v) => va.has(v));
}

/** O número da lista que é o mesmo telefone de `numero`, considerando o nono dígito. */
export function mesmoTelefoneNaLista(
  numeros: ReadonlyArray<string | null | undefined>,
  numero: string,
): string | undefined {
  return numeros.find((n): n is string => Boolean(n) && samePhone(n as string, numero));
}

/** Normaliza telefone BR para E.164 com o nono dígito no celular. */
export function normalizePhoneBR(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const digits = raw.replace(/\D/g, "");
  let e164: string | null = null;
  if (raw.trim().startsWith("+")) {
    e164 = /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
  } else if (digits.length === 12 || digits.length === 13) {
    e164 = digits.startsWith("55") ? `+${digits}` : null;
  } else if (digits.length === 10 || digits.length === 11) {
    e164 = `+55${digits}`;
  }
  return e164 ? canonicalPhoneBR(e164) : null;
}

/**
 * Normaliza para E.164 pela régua do PAÍS DA ORGANIZAÇÃO (`organizations.country`).
 *
 * `normalizePhoneBR` adivinha `+55` para 10–11 dígitos sem `+`. Numa organização
 * de Portugal isso transforma o fixo `2123456789`… ou qualquer número local mal
 * digitado em telefone brasileiro, e a mensagem sai para outra pessoa noutro
 * país. Aqui a adivinhação só acontece com o país que a organização declarou:
 *
 *   • `null`/vazio/`BR` — exatamente `normalizePhoneBR` (a coluna vazia
 *     significa Brasil; nada muda para quem já usa).
 *   • `PT` — 9 dígitos começando por 2 (fixo) ou 9 (móvel) ganham `+351`;
 *     `351` + 9 dígitos ganha o `+`.
 *   • outro país — sem régua local revisada: só aceita o internacional
 *     (`+` ou `00`), ou o número completo sem `+` (ver abaixo). Número sem
 *     indicativo é recusado (lead sem telefone), em vez de virar o número de
 *     outra pessoa.
 *
 * Com `+` (ou `00`) vale para todos: 8 a 15 dígitos. A máscara (espaço,
 * parêntese, ponto, traço, barra) sai; letra ou ramal recusam o número inteiro.
 *
 * Fora do Brasil, 12 a 15 dígitos sem `+` (e sem `0` à frente) são lidos como
 * o número internacional completo a quem faltou o `+` (`5511999998888`,
 * `447700900123`). Abaixo de 12 a leitura é ambígua e continua recusada, com
 * uma exceção: o celular brasileiro sem o `55` (`ehCelularBrasileiroSemDdi`).
 */
export function normalizePhoneDoPais(raw: unknown, pais: string | null | undefined): string | null {
  const codigo = (pais ?? "").trim().toUpperCase();
  if (codigo === "" || codigo === "BR") return normalizePhoneBR(raw);
  if (typeof raw !== "string" || !raw.trim()) return null;
  const texto = raw.trim();
  // Só máscara é aceita: `+44 7700 900123 ext 5` não é um número.
  if (!/^\+?[\d\s().\-/]+$/.test(texto)) return null;
  const digits = texto.replace(/\D/g, "");
  if (texto.startsWith("+")) return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
  if (digits.startsWith("00")) {
    const internacional = digits.slice(2);
    return /^[1-9]\d{7,14}$/.test(internacional) ? `+${internacional}` : null;
  }
  if (codigo === "PT") {
    if (/^[29]\d{8}$/.test(digits)) return `+351${digits}`;
    if (/^351[29]\d{8}$/.test(digits)) return `+${digits}`;
  }
  if (ehCelularBrasileiroSemDdi(digits)) return `+55${digits}`;
  if (/^[1-9]\d{11,14}$/.test(digits)) return `+${digits}`;
  return null;
}

/**
 * DDDs brasileiros atribuídos (Anatel). Lista fechada de propósito: um DDD
 * inexistente (`10`, `20`, `23`…) não deve transformar um número estrangeiro
 * em brasileiro.
 */
const DDDS_DO_BRASIL = new Set(
  (
    "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 " +
    "48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 " +
    "88 89 91 92 93 94 95 96 97 98 99"
  ).split(" "),
);

/**
 * Celular brasileiro escrito sem o `55`, numa organização de OUTRO país
 * (decisão da Ephata, 2026-12-08: boa parte dos contatos é brasileira).
 *
 * Só a forma inconfundível de celular: DDD atribuído + `9` + 8 dígitos com o
 * primeiro entre 6 e 9 (11 dígitos ao todo). Fixo brasileiro (10 dígitos) fica
 * de fora: sem o nono dígito, a forma se confunde com números de outros países.
 */
function ehCelularBrasileiroSemDdi(digits: string): boolean {
  return /^\d{2}9[6-9]\d{7}$/.test(digits) && DDDS_DO_BRASIL.has(digits.slice(0, 2));
}
