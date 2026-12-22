# Planejador 5W2H

App em Vite + React 18 + react-router, CSS modules. Rodar: `npm install` e `npx vite --port 5191`
(o modo demonstração abre em http://localhost:5191/?demo, sem precisar de conta).

## Publicação: automática a cada envio na main

Todo `git push` na `main` publica sozinho (GitHub Actions `.github/workflows/publicar-vps.yml`)
as duas versões que saem deste mesmo código:

- **https://5w2h.ozycompany.com.br**: Planejador do Nelcis, com os dados no Supabase dele.
- **https://planejador.ozycompany.com.br**: Planejador da Ozy, com cadastro, planos (Stripe) e
  banco próprio no servidor da Ozy. Tudo o que é só dessa versão fica atrás de
  `import.meta.env.VITE_OZY` (por exemplo, criar conta e a seção Plano em Ajustes).

Leva uns 2 minutos; o andamento aparece na aba Actions do GitHub. Se uma versão nova não
abrir, o servidor volta sozinho para a anterior.

## Regras

- Mantenha a `main` sempre funcionando: o que vai para ela vai para o ar.
- Não reescreva o histórico já enviado (sem force push, rebase ou amend de commits enviados).
- Não mude o banco (tabelas, colunas, políticas) do Supabase pelo código; o app lê as tabelas
  `usuarios`, `grupos`, `empresas`, `usuario_empresas`, `tipos_atividade`, `projetos`, `metas`,
  `pq`, `oq`, `como`, `tarefas_template`, `tarefas_execucao` e `notificacoes`. Um campo novo
  precisa existir nos dois bancos antes de o app usá-lo.
- Nunca coloque senhas ou chaves secretas no repositório. As chaves `anon` do workflow são
  públicas (vão dentro do app no navegador).
- `.env.local` (Supabase do Nelcis) e `.env.ozy.local` não vão para o git.

## Visual

Idioma "Trilho": a semana como linha do tempo, trechos coloridos por situação, tarefas como
estações. Cantos assimétricos (`12px 3px 12px 3px`), animações com mola
(`--mola: cubic-bezier(.32,.72,0,1)`), cor da marca `--brand: #026aea`. Escreva sempre nesse azul: na versão da Ozy a montagem troca sozinha pelo vermelho #d10a1e (e o vermelho de atraso por âmbar), em `vite.config.js`. Janelas pelo componente
`src/components/ui/Janela.jsx` (cabeçalho e rodapé fixos, botões do rodapé do mesmo tamanho);
listas de escolha pelo `Escolha` de `TarefaModal.jsx`, nunca `<select>` nativo; excluir sempre
com confirmação de segurar o botão.
