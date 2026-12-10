// Configuración del panel. Es el único archivo que necesitas editar.
window.PANEL_CONFIG = {
  idleSeconds: 60,     // segundos sin tocar antes de mostrar las fotos
  slideSeconds: 60,    // segundos por foto
  photos: [
    // Fotos de la carpeta photos/ (JPEG vertical, máx. 1280 px, con la rotación ya aplicada a los píxeles).
    // Si la lista está vacía se muestran fondos de color de ejemplo.
    'photos/01.jpg',
    'photos/02.jpg',
    'photos/03.jpg',
    'photos/04.jpg',
    'photos/05.jpg',
    'photos/06.jpg',
    'photos/07.jpg',
    'photos/08.jpg',
    'photos/09.jpg',
    'photos/10.jpg',
    'photos/11.jpg',
    'photos/12.jpg',
    'photos/13.jpg',
    'photos/14.jpg',
    'photos/15.jpg'
  ],

  // Home Assistant (necesario para controlar Magic Home y Tapo de forma directa).
  // url: dirección de tu Home Assistant, p. ej. 'http://192.168.1.50:8123'
  // token: "Token de acceso de larga duración" (Perfil de usuario en Home Assistant)
  homeAssistant: { url: '', token: '' },

  // Tipos de dispositivo:
  //   demo    -> solo de prueba, no controla nada real
  //   ha      -> luz o enchufe de Home Assistant: entity: 'light.salon' o 'switch.enchufe_tv'
  //   webhook -> llama a una URL para encender y otra para apagar (p. ej. un servicio puente de Alexa)
  devices: [
    { name: 'Salón',        icon: '💡', type: 'demo' },
    { name: 'Tira LED',     icon: '🌈', type: 'demo' },
    { name: 'Dormitorio',   icon: '🛏', type: 'demo' },
    { name: 'Lámpara mesa', icon: '🕯', type: 'demo' },
    { name: 'Enchufe TV',   icon: '📺', type: 'demo' },
    { name: 'Ventilador',   icon: '🌀', type: 'demo' }
    // Ejemplos reales:
    // { name: 'Salón',  icon: '💡', type: 'ha', entity: 'light.salon' },
    // { name: 'TV',     icon: '📺', type: 'ha', entity: 'switch.tapo_tv' },
    // { name: 'Tira',   icon: '🌈', type: 'webhook', onUrl: 'https://...', offUrl: 'https://...' }
  ]
};
