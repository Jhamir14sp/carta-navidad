/**
 * ✏️ AQUÍ VA TODO EL TEXTO DE LA SORPRESA (y la lista de fotos del carrusel).
 * Vive en el servidor: Camila NO puede verlo antes de Navidad.
 * Después de editar este archivo, en CloudShell:  bash backend/desplegar.sh
 */

// ─────────────────────────────────────────────────────────────
// 1) MENSAJES SI ENTRA ANTES DE TIEMPO
//    Se elige el último cuyo "desde" sea <= número de intentos. {n} = número de intentos.
// ─────────────────────────────────────────────────────────────
export const mensajesAntes = [
  { desde: 1, texto: '¡Hola, monita curiosa! 🙈🎄 Todavía no es Navidad. Vuelve a medianoche del 24.' },
  { desde: 3, texto: 'Ya van {n} intentos... sabía que no ibas a aguantar 😏' },
  { desde: 7, texto: '{n} intentos 😂 Está bien, ya me enteré de que eres muy impaciente ❤️' },
  { desde: 15, texto: '¿{n}? Oficialmente eres la monita más curiosa del mundo 🐒 Paciencia ❤️' },
];

// ─────────────────────────────────────────────────────────────
// 2) LA SORPRESA (lo que ve desde la medianoche del 24)
// ─────────────────────────────────────────────────────────────
export const sorpresa = {
  // ── 2a) LA CARTA ──────────────────────────────────────────
  titulo: 'Feliz Navidad, mi monita 🎄❤️',

  // Se muestra solo si intentó entrar antes de tiempo. {n} = número de intentos.
  notaIntentos: 'Por cierto... intentaste entrar {n} veces antes de tiempo 🙈 ¡Lo sé todo! 😂',

  parrafos: [
    'Camila, mi monita hermosa 🐒💕',
    'Este año cerraste un ciclo enorme. Llegaste a Trilce como tutora y hoy te vas siendo psicóloga licenciada y colegiada 👩‍⚕️🎓. Creciste ahí paso a paso, con esfuerzo y con ese corazón tan bonito que le pones a todo. Yo lo vi de cerca, y no sabes lo orgulloso que estoy de ti ✨',
    'Sé que despedirte no es fácil 🥺 mucho menos para la monita más llorona. Pero lo que estás haciendo es muy valiente: estás eligiendo apostar por ti, en crecer profesionalmente 💪',
    'Y eso es el SERUMS: una apuesta por tu futuro 📚. Las plazas remuneradas son las más difíciles, sí, pero yo sé quién eres: la que estudia hasta tarde, la que no se rinde y la que siempre termina logrando lo que se propone. Llegará el examen y tú vas a llegar más que preparada 🌟',
    'No vas a estar sola en esto. Voy a estar ahí para ti ❤️, para recordarte todas las veces que haga falta de lo que eres capaz. Lo que dejas ahora es por un tiempo, pero lo que estás construyendo es para siempre 🏡',
    'Gracias por este año, por tu risa, tu paciencia y tu forma tan bonita de querer. Eres mi persona favorita, hermosa 💖',
  ],

  firma: 'Te amo, mi monita. Feliz Navidad 🎄 — Jhamir 🐒',

  // ── 2b) BOTÓN "SEGUIR" ────────────────────────────────────
  botonSeguir: 'Seguir ✨',
  // Segundos que el botón queda bloqueado. 0 = automático según el largo de la carta.
  segundosLectura: 0,

// ── 2c) CARRUSEL DE FOTOS ─────────────────────────────────
  // Las fotos van en la carpeta web/fotos/ (se suben con git push).
  // Si una foto no existe todavía, se muestra una tarjeta de color con el emoji.
  carrusel: {
    segundosPorFoto: 4,
    fotos: [
      { src: '/fotos/valparaiso-1.jpg', lugar: 'Valparaíso', texto: 'Cerros llenos de colores 🎨', emoji: '🎨' },
      { src: '/fotos/valparaiso-2.jpg', lugar: 'Valparaíso', texto: 'Subir en sus ascensores antiguos 🚡', emoji: '🚡' },
      { src: '/fotos/valparaiso-3.jpg', lugar: 'Valparaíso', texto: 'Atardeceres frente al mar 🌅', emoji: '🌅' },
      { src: '/fotos/vina-1.jpg', lugar: 'Viña del Mar', texto: 'El famoso Reloj de Flores 🌸', emoji: '🌸' },
      { src: '/fotos/vina-2.jpg', lugar: 'Viña del Mar', texto: 'Playa, arena y mar 🌊', emoji: '🌊' },
      { src: '/fotos/santiago-1.jpg', lugar: 'Santiago', texto: 'La ciudad con la cordillera de fondo 🏔️', emoji: '🏔️' },
      { src: '/fotos/santiago-2.jpg', lugar: 'Santiago', texto: 'Jirafas de cerca en el Parque Safari 🦒', emoji: '🦒' },
      { src: '/fotos/santiago-3.jpg', lugar: 'Santiago', texto: 'Luces de la ciudad de noche 🌃', emoji: '🌃' },
    ],
  },

  // ── 2d) MENSAJE FINAL (aparece línea por línea) ───────────
  // La última línea se muestra en grande.
  final: [
    'Los últimos 2 años terminamos el año con viajes que fueron muy esperados ✈️',
    '¿Y si el 2027 lo iniciamos con uno? 🤭',
    'Alista las maletas, mi monita 🧳💕',
    'No esperaremos a otro diciembre para viajar',
    '3 ciudades y 1 país por conocer 🗺️',
    '02/02/2027 - 07/02/2027',
    '🇨🇱 Chile 2027 ❤️',
  ],
};
