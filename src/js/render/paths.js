/**
 * Caminho de arquivo de dados seguro (ex.: "charts/preco.csv"):
 * relativo, sem "..", sem barra inicial e só com letras, números, ".", "_", "-" e "/".
 * Usado no sync (download) e no build (leitura), para um portfolio.json
 * nunca conseguir apontar para arquivos fora da pasta do projeto.
 */
export const isSafePath = (path) =>
  typeof path === 'string' &&
  /^[\w./-]+$/.test(path) &&
  !path.startsWith('/') &&
  !path.split('/').some((part) => part === '..' || part === '' || part === '.');

/** Só links http(s) viram href (nada de "javascript:" vindo de um JSON). */
export const isSafeUrl = (url) => typeof url === 'string' && /^https?:\/\//i.test(url);
