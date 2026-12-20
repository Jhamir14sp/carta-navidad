/**
 * AQUÍ VA EL CONTENIDO DE LA SORPRESA.
 * Vive en el servidor: ella NO puede verlo inspeccionando la página antes de Navidad,
 * porque solo se envía al navegador cuando la web ya está abierta.
 */

// Mensajes que ve si entra ANTES de tiempo. Se elige el último cuyo "desde" sea <= número de intentos.
export const mensajesAntes = [
  { desde: 1, texto: '¡Hola, curiosa! 🎄 Todavía no es Navidad. Vuelve a medianoche del 24.' },
  { desde: 3, texto: 'Ya van {n} intentos... sabía que no ibas a aguantar 😏' },
  { desde: 7, texto: '{n} intentos. Está bien, ya me enteré de que eres muy impaciente ❤️' },
  { desde: 15, texto: '¿{n}? Ok, oficialmente eres la persona más curiosa del mundo. Paciencia, mi amor.' },
];

// Lo que ve cuando ya es Navidad
export const sorpresa = {
  titulo: 'Feliz Navidad, mi amor',
  parrafos: [
    'Aquí va el primer párrafo de tu carta.',
    'Aquí va el segundo párrafo.',
  ],
  // Rutas de imágenes (puedes ponerlas en /web/fotos/ con nombres difíciles de adivinar)
  fotos: [] as string[],
  firma: 'Con amor, tu nombre',
};
