/* Llave del asistente (equivale a un .env para la demo sin servidor).
   1. Copia este archivo como asistente.local.js en esta misma carpeta (fuera de mvp/).
   2. Pega tu llave de OpenRouter (openrouter.ai/keys).
   asistente.local.js está en .gitignore y no entra en el .zip de la demo, que solo empaca mvp/. */
window.ASISTENTE_LOCAL = {
  llave: "sk-or-v1-...",
  modelo: "nvidia/nemotron-3.5-super-vl:free",
};
