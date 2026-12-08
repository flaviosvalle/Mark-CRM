---
impacto: nada_mudou
secao: corrigido
titulo: O WhatsApp por QR não cai quando o WhatsApp recusa a versão da imagem do WAHA
---

O motor NOWEB do WAHA apresenta-se ao WhatsApp com a versão gravada na imagem. Quando o WhatsApp deixa de aceitar essa versão, toda ligação cai com "Connection Failure" — inclusive a geração do QR — até sair uma imagem nova e alguém a instalar. Numa VPS real, em 2026-12-01, foram 36 horas sem WhatsApp.

Agora o WAHA busca a versão atual do WhatsApp Web a cada arranque (`docker/waha/versao-do-whatsapp-web.js`) e só a usa se for maior que a embutida; se a busca falhar, arranca como antes. Quem precisar de fixar a versão escreve `WAHA_NOWEB_WA_VERSION` no `.env`.
