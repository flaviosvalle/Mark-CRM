import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * O WAHA BUSCA A VERSÃO DO WHATSAPP WEB A CADA ARRANQUE.
 *
 * O motor NOWEB apresenta-se ao WhatsApp com a versão gravada na imagem. Em
 * 2026-12-01 o WhatsApp deixou de aceitar a da 2026.7.2 e toda ligação (o QR
 * inclusive) caiu com "Connection Failure" — 36 h sem WhatsApp numa VPS real.
 * A correção aplicada à mão vivia num compose fora do clone e foi desfeita pela
 * atualização seguinte. Aqui fica o que tem de continuar no compose distribuído:
 *  1. o ENTRYPOINT exporta a versão buscada e termina no entrypoint original;
 *  2. o script está montado e existe no repositório;
 *  3. o `.env` pode fixar a versão (e documenta como).
 */
const RAIZ = path.resolve(__dirname, "..", "..");
const COMPOSE = fs.readFileSync(path.join(RAIZ, "docker-compose.prod.yml"), "utf8");
const MODELO_ENV = fs.readFileSync(path.join(RAIZ, ".env.hostgator.example"), "utf8");
const SCRIPT = "docker/waha/versao-do-whatsapp-web.js";

/** Bloco de um serviço de topo em `services:`, sem as linhas de comentário. */
function blocoDoServico(yaml: string, nome: string): string {
  const linhas = yaml.split("\n");
  const inicio = linhas.findIndex((l) => l === `  ${nome}:`);
  if (inicio < 0) return "";
  const corpo: string[] = [];
  for (const linha of linhas.slice(inicio + 1)) {
    if (/^ {0,2}\S/.test(linha)) break;
    if (!/^\s*#/.test(linha)) corpo.push(linha);
  }
  return corpo.join("\n");
}

const WAHA = blocoDoServico(COMPOSE, "waha");

describe("WAHA busca a versão do WhatsApp Web no arranque", () => {
  it("o leitor enxerga o serviço (guarda do instrumento)", () => {
    expect(WAHA).toMatch(/\bimage:/);
  });

  it("o entrypoint mantém o tini, exporta a versão e termina no entrypoint original", () => {
    expect(WAHA).toMatch(/entrypoint:\n\s+- \/usr\/bin\/tini\n\s+- --\n\s+- \/bin\/sh\n\s+- -c/);
    expect(WAHA).toContain("node /deskcomm/versao-do-whatsapp-web.js");
    expect(WAHA).toContain("export WAHA_NOWEB_WA_VERSION");
    expect(WAHA).toMatch(/exec \/entrypoint\.sh\s*$/m);
  });

  it("a versão fixada no .env salta a busca", () => {
    expect(WAHA).toContain('if [ -z "$${WAHA_NOWEB_WA_VERSION}" ]; then');
    expect(WAHA).toContain("WAHA_NOWEB_WA_VERSION: ${WAHA_NOWEB_WA_VERSION:-}");
    expect(MODELO_ENV).toMatch(/^# WAHA_NOWEB_WA_VERSION=/m);
  });

  it("o script está montado só para leitura e existe no repositório", () => {
    expect(WAHA).toContain(`./${SCRIPT}:/deskcomm/versao-do-whatsapp-web.js:ro`);
    const script = fs.readFileSync(path.join(RAIZ, SCRIPT), "utf8");
    expect(script).toContain("https://web.whatsapp.com/sw.js");
    expect(script).toContain("process.exit(1)");
  });
});
