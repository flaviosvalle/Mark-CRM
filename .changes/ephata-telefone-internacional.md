---
impacto: capacidade_nova
secao: alterado
titulo: Organização fora do Brasil aceita telefone de qualquer país, com máscara
---

Numa organização de outro país (Portugal, por exemplo), criar um contato exigia o número em E.164 sem nenhum espaço: `+55 (11) 99999-8888`, `+44 7700 900123` ou `0033 6 12 34 56 78` eram recusados, e a importação de contatos por CSV ainda aplicava a régua brasileira e recusava o celular português `912345678`.

Agora o cadastro, o telefone extra da ficha, a importação de contatos e a importação de leads por planilha usam a mesma régua do país da organização (`normalizePhoneDoPais`): a máscara sai, `00` vira `+`, o nacional português ganha `+351`, o celular brasileiro escrito sem o `55` (DDD + 9 + 8 dígitos) ganha `+55`, e 12 a 15 dígitos sem `+` são lidos como o número internacional completo. Número sem indicativo e curto demais para ser lido com segurança continua recusado, com a frase "Telefone deve incluir o indicativo do país". Organizações do Brasil não mudam.
