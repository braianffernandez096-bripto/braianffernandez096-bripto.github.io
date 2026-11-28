# Portfolio de ciberseguridad · Braian Fernandez

**Sitio:** https://braianffernandez096-bripto.github.io

![Escritorio 3D del portfolio: monitor con Portfolio OS, monitor de alertas, laptop, gabinete gamer de vidrio con sus componentes y pared de certificados](assets/readme-escritorio-3d.webp)

Portfolio personal orientado a un puesto de **Analista SOC L1**: detección de amenazas, threat hunting y respuesta a incidentes. Reúne mis laboratorios documentados en GitHub y los presenta de dos formas:

- **Versión clásica** (`index.html`): una página con mis proyectos, habilidades, formación y contacto.
- **Escritorio 3D** (`escritorio.html`): la misma información dentro de un escritorio interactivo, con un sistema operativo simulado en el monitor, una terminal y un mini CTF.

Es un sitio 100 % estático (HTML, CSS y JavaScript), sin frameworks, sin paso de compilación, sin cookies y sin rastreo.

---

## Qué tiene

### Versión clásica
- **Intro con radar:** pantalla de bienvenida con un radar animado y el botón "PRESIONAME", que lleva directo al sitio con un cartel de bienvenida.
- **Cadena de ataque interactiva:** las 6 fases de mi *SOC Full Attack Chain Lab* (fuerza bruta, autenticación, escalación, persistencia, movimiento lateral y ejecución remota). Una escena muestra Kali, Windows y el SIEM, con los eventos de Windows que deja cada fase.
- **"Cómo trabajo un incidente":** el flujo recolección → detección → correlación → alerta → respuesta, enlazado a cada laboratorio.
- **Certificados:** galería con el Google Cybersecurity Certificate, las rutas SOC Level 1, Jr Penetration Tester y AI Security de TryHackMe y dos cursos de Udemy. Cada uno se abre en tamaño completo, con enlace de verificación o PDF cuando corresponde.
- **Cinco proyectos** con resumen y detalle desplegable: Threat Hunting & Detection Lab, SOC Full Attack Chain Lab, Ransomware Simulation & IR Lab, TechSolutions AD & IAM Lab y SOC Incident Analyzer.
- **Accesibilidad:** buscador con `Ctrl K`, tema claro/oscuro, tres niveles de movimiento y respeto de `prefers-reduced-motion`.

### Escritorio 3D
- **Escena:** escritorio gamer modelado con código (sin modelos 3D descargados): madera, reflejos del entorno, teclado mecánico con RGB, planta, y un gabinete gamer de vidrio templado: al tocarlo se desliza a la orilla del escritorio y gira para mostrar la placa madre, la refrigeración líquida con pantalla, las memorias DDR5 iluminadas, la placa de video en montaje vertical, la fuente y un cableado prolijo.
- **Portfolio OS:** al tocar el monitor, la cámara entra a la pantalla y aparece un sistema operativo con ventanas: Proyectos, Sobre mí, Habilidades, Formación, Contacto y Terminal.
- **Terminal simulada:** `ls -a`, `cat`, `grep`, `base64 -d`, `neofetch`, autocompletado con Tab e historial.
- **Mini CTF:** tres flags escondidas en el escritorio, como un archivo oculto, un post-it codificado y un `auth.log` con un ataque de fuerza bruta. Se envían con `submit FLAG{...}`.
- **Cadena de ataque en 3D:** la laptop (Kali) ataca a la torre (Windows) y los eventos viajan al monitor vertical (SIEM), fase por fase.
- **Pared de certificados:** el Google Cybersecurity Certificate en un marco grande y los de TryHackMe y Udemy en marcos chicos. Al tocar uno, la cámara se acerca y se puede pasar de uno a otro, verlo en tamaño completo, verificarlo o descargar el PDF.
- **Si el equipo no soporta WebGL**, se abre directamente el sistema operativo, sin la escena 3D.

> Las escenas de ataque, las alertas y los registros del escritorio son **ilustrativos**: muestran el tipo de evidencia de cada fase, pero las cantidades y el orden de los eventos son de ejemplo, no los registros reales de mis laboratorios. La IP del CTF (`203.0.113.45`) pertenece a un rango reservado para documentación (RFC 5737).

---

## Seguridad del sitio

- **Content Security Policy estricta** en cada página: `default-src 'none'`, scripts y estilos solo del propio sitio, sin `unsafe-inline` ni `eval`, `connect-src 'none'`.
- **Sin dependencias externas en tiempo de ejecución:** las librerías están copiadas en `js/vendor/`; no se carga nada desde CDNs.
- **Sin datos del visitante:** no hay formularios, cookies, analíticas ni rastreadores. Solo se usa `localStorage` para recordar el tema, el nivel de movimiento y las flags del CTF.
- **Texto ingresado como dato:** lo que el visitante escribe en la terminal se muestra con `textContent`, nunca se interpreta como HTML.
- **Enlaces externos** con `rel="noopener noreferrer"`.
- **Datos personales mínimos:** solo correo, LinkedIn, GitHub y ciudad. El teléfono y la dirección no se publican a propósito.

---

## Estructura

```
├── index.html               Versión clásica
├── escritorio.html          Escritorio 3D
├── css/
│   ├── styles.css           Estilos de la versión clásica
│   └── desk.css             Estilos del escritorio 3D y del sistema operativo
├── js/
│   ├── boot.js              Tema y movimiento antes de pintar (evita parpadeos)
│   ├── script.js            Intro, cadena de ataque, buscador, tema
│   ├── certs.js             Galería de certificados (versión clásica)
│   ├── chain-sim.js         Escena animada de la cadena de ataque
│   ├── glass-fx.js          Efectos de vidrio con anime.js
│   ├── anim.js              Animaciones de entrada (hero, tarjetas, botones)
│   ├── desk.js              Escena 3D del escritorio (three.js)
│   ├── desk-os.js           Sistema operativo simulado, terminal y CTF
│   ├── desk-data.js         Contenido del escritorio (el mismo de la versión clásica)
│   ├── desk-cert.js         Texturas de los certificados
│   └── vendor/              anime.js y three.js con sus licencias
└── assets/                  Favicon, demos de SOC Incident Analyzer, certificados y captura del README
```

## Verlo en local

No hace falta servidor: descargá el repositorio y abrí `index.html` en el navegador. Para probar el escritorio 3D, abrí `escritorio.html`; necesita un navegador con WebGL.

---

## Créditos

### Librerías
| Recurso | Uso | Licencia |
|---|---|---|
| [anime.js](https://github.com/juliangarnier/anime) v3.2.2, de Julian Garnier | Animaciones de la versión clásica | MIT ([`js/vendor/anime.LICENSE.md`](js/vendor/anime.LICENSE.md)) |
| [three.js](https://github.com/mrdoob/three.js) r149, de mrdoob y colaboradores | Motor 3D del escritorio | MIT ([`js/vendor/three.LICENSE.md`](js/vendor/three.LICENSE.md)) |

### Inspiración
Estos trabajos me sirvieron de referencia de estilo o de idea. **No se copió su código ni sus recursos:** todo se recreó desde cero con mi propio contenido.

- **[Henry Heffernan](https://henryheffernan.com)**: su portfolio con una oficina 3D y un sistema operativo dentro del monitor inspiró el escritorio 3D y el "Portfolio OS".
- **[Bruno Simon](https://bruno-simon.com)**: referente de portfolios 3D explorables.
- **Sala *Snow Trail* de [TryHackMe](https://tryhackme.com)**: la idea de un entorno explorable con objetos interactivos y pistas.
- **[Ethiack](https://ethiack.com)** (diagrama interactivo destacado en Awwwards): inspiró el flujo interactivo "Cómo trabajo un incidente" y los efectos de luz de la cadena de ataque.
- **Estilo glassmorphism** y la estética de terminales y radares de SOC, como lenguaje visual general.

### Contenido y marcas
- **Contenido de los proyectos:** sale de mis propios repositorios en [github.com/braianffernandez096-bripto](https://github.com/braianffernandez096-bripto).
- **Certificados:** son credenciales personales emitidas por Google (a través de Coursera), TryHackMe y Udemy. Esas marcas pertenecen a sus respectivos dueños; se muestran solo como parte de cada certificado.
- **MITRE ATT&CK®:** es una marca registrada de The MITRE Corporation.
- **Otras marcas:** Wazuh, Elastic, Kali Linux, Windows, Suricata y el resto de las herramientas mencionadas pertenecen a sus respectivos dueños.
- **Tipografías y emojis:** se usan las del sistema del visitante; no hay fuentes embebidas.

### Desarrollo
Diseñé, revisé y probé el sitio con la ayuda de un asistente de IA (**Claude**, de Anthropic). Yo definí el contenido, el estilo y cada decisión; el asistente escribió gran parte del código.

---

## Contacto

- **Correo:** braianffernandez096@gmail.com
- **LinkedIn:** [linkedin.com/in/braian-fernandez96](https://www.linkedin.com/in/braian-fernandez96/)
- **GitHub:** [github.com/braianffernandez096-bripto](https://github.com/braianffernandez096-bripto)

Córdoba, Argentina.
