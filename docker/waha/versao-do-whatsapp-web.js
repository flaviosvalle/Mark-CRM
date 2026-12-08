// Imprime a versão atual do WhatsApp Web (ex.: "2.3000.1234567890") e sai com 0.
// Em qualquer falha não imprime nada e sai com 1: o WAHA arranca com a versão embutida.
//
// Porquê: o motor NOWEB do WAHA apresenta-se ao WhatsApp com a versão gravada na
// imagem. Quando o WhatsApp deixa de aceitar essa versão, TODAS as ligações caem
// com "Connection Failure" (incluindo a geração do QR) até sair uma imagem nova.
// Aconteceu a 2026-12-01 com a 2026.7.2. O WAHA só usa a versão buscada se ela for
// MAIOR do que a embutida, por isso uma resposta velha ou estranha não faz mal.
//
// Fonte: documentação do WAHA, "NOWEB → Auto-update WhatsApp Web Version".
const HEADERS = {
  "sec-fetch-site": "none",
  "user-agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

async function main() {
  const resposta = await fetch("https://web.whatsapp.com/sw.js", {
    headers: HEADERS,
    signal: AbortSignal.timeout(15_000),
  });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  const texto = await resposta.text();
  const achado = texto.match(/\\?"client_revision\\?":\s*(\d+)/);
  if (!achado) throw new Error("client_revision não encontrado no sw.js");
  console.log(`2.3000.${achado[1]}`);
}

main().catch((erro) => {
  console.error(`Não consegui buscar a versão atual do WhatsApp Web: ${erro}`);
  process.exit(1);
});
