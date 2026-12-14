# Portafolio · Bayron Gómez

Sitio personal en Next.js con la dirección visual **Cobre**: curvas de nivel del desierto animadas, tipografía editorial y tonos cobre y verde óxido. Disponible en español (`/es`) e inglés (`/en`)
## Stack

| Para qué | Biblioteca |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components) |
| Estilos | Tailwind CSS 4 |
| Animaciones de componentes | Motion (`motion/react`) |
| Scroll horizontal fijado | GSAP + ScrollTrigger |
| Scroll suave | Lenis |
| Íconos | lucide-react, más GitHub, LinkedIn y Telegram en `BrandIcons.tsx` |
| Tipografías | Instrument Serif, Instrument Sans, IBM Plex Mono (Fontsource, sin depender de Google) |

## Correr en local

```bash
npm install
npm run dev
```

Abre http://localhost:3000; el proxy te redirige a `/es` o `/en` según el idioma del navegador.

## Estructura

```
src/
  proxy.ts                     redirección automática según idioma
  app/
    [lang]/layout.tsx          html, metadatos, preloader, fondo topográfico, cursor
    [lang]/page.tsx            arma las secciones y el JSON-LD
    [lang]/dictionaries/       todos los textos (es.ts, en.ts), incluido el easter egg
    api/contact/route.ts       envío del formulario con Resend
    sitemap.ts, robots.ts
  lib/i18n.tsx                 idioma en el cliente (cambio sin recarga)
  components/
    Site.tsx         arma el sitio y la cortina de cambio de idioma
    FoxMark.tsx      logo origami (y TopoFox para la noche)
    egg/             zorros escondidos, contador, modo noche y el juego
    Preloader.tsx    el zorro origami se arma faceta por faceta (una vez por sesión)
    Topo.tsx         canvas con curvas de nivel que reaccionan al cursor
    Cursor.tsx       cursor propio con etiquetas (data-cursor="Texto")
    Nav.tsx          navbar que se oculta al bajar, menú móvil circular
    Hero.tsx         titular con palabra rotativa que se "oxida"
    Marquee.tsx      dos franjas del stack que reaccionan a la velocidad del scroll
    Projects.tsx     tarjetas apiladas (sticky) con tilt 3D
    Mocks.tsx        interfaces animadas de CobreWash, NuamTax y ACG
    About.tsx        texto que se revela con el scroll + tabla de elementos
    Process.tsx      sección oscura con scroll horizontal fijado (GSAP)
    Contact.tsx      formulario con validación, honeypot y estados
    Footer.tsx
```

## Easter egg: los zorros del desierto

1. **La búsqueda.** Hay cinco zorros escondidos (`egg/HiddenFox.tsx`): asomado bajo el hero, sobre la última tarjeta de proyectos, sentado junto a la tabla de elementos, unos ojos al final del proceso y una cola detrás del nombre en el footer. Un contador abajo a la izquierda da pistas. El progreso queda guardado en el navegador.
2. **Noche en el desierto.** Al encontrar los cinco, la página cambia con una transición circular (View Transitions API): cielo de Atacama con Vía Láctea y estrellas fugaces, la luna-zorro, un zorro que cruza corriendo, huellas que siguen tu scroll, cursor de ojos brillantes y titulares nuevos. Todo el código de la noche y del juego se carga solo cuando se activa.
3. **Zorro del Desierto.** Un runner en canvas con cuatro etapas: el desierto, Chuquicamata, el estadio Zorros del Desierto y los géiseres del Tatio. La última sigue para siempre y pasa por amanecer, día, atardecer y noche.

Atajos: escribir `zorro` (o `fox`) en cualquier parte, o hacer clic cinco veces seguidas en el logo.

### El juego

| Acción | Teclado | Pantalla táctil |
| --- | --- | --- |
| Saltar (mantén para subir más) | Espacio, flecha arriba o W | Tocar |
| Doble salto | Otra vez en el aire | Tocar otra vez |
| Agacharse, o caer rápido en el aire | Flecha abajo o S | Deslizar hacia abajo |
| Pausa y salir | P y Escape | Botones |

El casco minero aguanta un golpe y el imán atrae el cobre por unos segundos. Solo se guarda el récord personal, en el navegador de cada visitante.

Código en `src/components/egg/game/`:

* `engine.ts`: reglas, física, obstáculos, zorro y marcador.
* `scenery.ts`: las cuatro escenografías y sus detalles animados.
* `audio.ts`: música y efectos sintetizados con Web Audio.
* `assets.ts`: medidas y carga de las imágenes de `public/game/`. La primera etapa carga al abrir y las demás mientras se juega.
