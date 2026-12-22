# Impulso Dev — Landing Pages que Vendem no WhatsApp

Landing pages profissionais para comércios locais venderem pelo WhatsApp: o cliente vê produtos, preços e regras, escolhe e já chega na conversa pronto pra comprar, sem "qual o valor?" cem vezes por dia.

🔗 **Site no ar:** https://impulsodev.netlify.app/
📸 **Instagram:** https://www.instagram.com/impulsodev.web
🎬 **Vídeo pitch:** https://www.youtube.com/watch?v=9q-rJIy9yZY

## Proposta

Pequenos comércios vendem pelo Instagram e WhatsApp, mas perdem clientes no caminho entre o anúncio e a conversa. O Impulso Dev cria páginas personalizadas e rápidas que levam o cliente direto ao WhatsApp, com mensagem pronta por item — preço fechado e sem mensalidade obrigatória.

## Planos

### Vitrine Pronta — R$ 250 (lançamento, de R$ 300)
- Página personalizada com a cara da loja
- Botões de WhatsApp com mensagem pronta por item
- Hospedagem estática gratuita em link pronto para divulgação
- Pronta em 3 a 5 dias úteis, adaptada para qualquer celular

### Vitrine Editável — R$ 490 (lançamento, de R$ 590)
- Tudo da Vitrine Pronta
- Painel administrativo com login exclusivo da loja
- Adicionar, editar ou pausar produtos em segundos, direto do celular
- Troca de fotos, preços, banners e avisos sem mexer em código
- Entrega em 5 a 7 dias úteis, com vídeo rápido de uso

Extras: domínio próprio (.com.br) registrado no nome do cliente e alterações avulsas sob demanda.

## Exemplos por nicho

- **Moda e calçados** (`moda.html`) — vitrine editável ligada ao banco de dados
- **Estética e barbearias** (`estetica.html`) — pacotes e vale-presente com agendamento pelo WhatsApp
- **Celulares e acessórios** (`celulares.html`) — combos, queima de estoque e FAQ

Os nichos são só exemplos: a página se adapta ao que cada loja vende.

## Tecnologias

- HTML5, CSS3 e JavaScript (layout responsivo, design em vidro translúcido)
- Supabase (PostgreSQL + Auth + Storage) para o painel editável multi-loja, com Row Level Security por loja
- Links de WhatsApp pré-configurados com mensagem pronta
- Hospedagem gratuita no Netlify, com deploy automático a partir do GitHub

## Estrutura

- `index.html` — página comercial do Impulso Dev
- `moda.html`, `estetica.html`, `celulares.html` — vitrines de exemplo por nicho
- `admin.html` — painel da loja (login e edição de produtos)
- `css/` e `style.css` — estilos
- `js/` — configuração e lógica do Supabase
- `supabase/` — schema do banco (lojas, produtos e vínculos de usuários)
- `img/` — imagens das vitrines

## Como executar

É um site estático: basta abrir o `index.html` no navegador ou servir a pasta com qualquer servidor estático. Para o painel editável, configure a URL e a chave pública do Supabase em `js/supabase-config.js` e execute o schema da pasta `supabase/` no SQL Editor do projeto.

## Autor

**Gabriel Landim Silveira** — estudante de Engenharia de Software e técnico em Desenvolvimento de Sistemas.
[GitHub](https://github.com/landim-xz) · [LinkedIn](https://www.linkedin.com/in/gabriel-landim-silveira)
