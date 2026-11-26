/* Contenido del escritorio 3D: el mismo que la versión clásica (index.html). */
(function () {
  "use strict";
  var GH = "https://github.com/braianffernandez096-bripto/";

  var PROJECTS = [
    { id: "threat-hunting", file: "threat-hunting.md", t: "Threat Hunting & Detection Lab", badge: "Proyecto principal",
      s: "Simulé técnicas de ataque contra un endpoint Windows en un entorno corporativo simulado, escribí reglas de detección en Wazuh, sumé detección de red con Suricata y automaticé el enriquecimiento y la notificación de alertas con n8n y Telegram.",
      pts: [
        "12 reglas propias en Wazuh para técnicas sin cobertura nativa (Rundll32, Regsvr32, tareas programadas, DLL side-loading, WMI remoto y BITSAdmin), validadas con telemetría real.",
        "Suricata como NIDS, con 5 reglas probadas con tráfico real e integrado con Wazuh.",
        "Workflow de n8n de 12 nodos: enriquece con VirusTotal, evita duplicados en SQLite y avisa por Telegram.",
        "12 técnicas de MITRE ATT&CK mapeadas, 9 validadas de punta a punta."
      ],
      tools: "Wazuh · Sysmon · Suricata · n8n · Telegram · Python · SQLite · VirusTotal API · Impacket · Atomic Red Team",
      gh: GH + "Threat-Hunting-Detection-Lab" },
    { id: "soc-attack-chain", file: "soc-attack-chain.md", t: "SOC Full Attack Chain Lab", badge: "Laboratorio personal",
      s: "Investigué una cadena de ataque completa en un laboratorio de tres máquinas virtuales, reconstruyendo cada fase al correlacionar eventos de Windows, Sysmon y capturas de Wireshark en Elastic Stack.",
      pts: [
        "Fuerza bruta (4625), autenticación exitosa (4624) y escalación de privilegios (4672).",
        "Persistencia con una cuenta local de administrador (4720 / 4732).",
        "Movimiento lateral por SMB (TCP/445) validado con Wireshark y ejecución remota (4688 / 7045).",
        "Full Incident Report con timeline, evidencia correlacionada y evaluación de impacto."
      ],
      tools: "Elastic Stack · Kibana · KQL · Sysmon · Winlogbeat · Wireshark · MITRE ATT&CK · Kali Linux",
      gh: GH + "SOC-Full-Attack-Chain-LAB" },
    { id: "ransomware-ir", file: "ransomware-ir.md", t: "Ransomware Simulation & Incident Response Lab", badge: "Laboratorio personal",
      s: "Simulación educativa de un ataque de ransomware sobre un endpoint Windows aislado, con detección en Wazuh mediante reglas propias, un plan de respuesta por etapas, recuperación de los archivos y reporte del incidente.",
      pts: [
        "Script en Python que cifra archivos de prueba con Fernet, con su script de descifrado.",
        "Reglas 100200 y 100210 en Wazuh: 13 alertas en menos de un segundo de cifrado.",
        "Plan de respuesta alineado a ISO/IEC 27001:2022.",
        "4 gaps de cobertura reales identificados y convertidos en recomendaciones."
      ],
      tools: "Wazuh · Sysmon · Python · Atomic Red Team · MITRE ATT&CK · ISO/IEC 27001:2022 · Docker",
      gh: GH + "Ransomware-Simulation-Incident-Response-Lab" },
    { id: "iam-active-directory", file: "iam-active-directory.md", t: "TechSolutions: Active Directory & IAM Lab", badge: "Laboratorio personal",
      s: "Laboratorio empresarial sobre Windows Server 2022: dominio techsolutions.local, estructura de unidades organizativas, control de acceso con el modelo AGDLP, políticas de grupo, permisos NTFS y automatización con PowerShell.",
      pts: [
        "Unidades organizativas por área: Dirección, RRHH, Finanzas, IT, Ciberseguridad, Marketing, Ventas y Operaciones.",
        "Ciclo de vida de identidades: usuarios, grupos de seguridad y responsables.",
        "Control de acceso basado en grupos con AGDLP, GPO y permisos NTFS.",
        "Automatización de tareas administrativas con PowerShell."
      ],
      tools: "Windows Server 2022 · AD DS · DNS · AGDLP · GPO · NTFS · PowerShell",
      gh: GH + "TechSolutions-AD-IAM-Lab" },
    { id: "soc-incident-analyzer", file: "soc-incident-analyzer.md", t: "SOC Incident Analyzer", badge: "Proyecto personal",
      s: "Aplicación web que recibe el export de un SIEM, detecta indicadores de compromiso con un motor de reglas, correlaciona los eventos en incidentes, los clasifica por criticidad, los mapea a MITRE ATT&CK y genera el informe técnico en PDF o HTML. También analiza correos de phishing.",
      pts: [
        "Con el Excel de ejemplo (715 eventos): 6 incidentes, 25 hallazgos y 37 indicadores de compromiso.",
        "Más de 1.400 pruebas con 95 % de cobertura.",
        "La criticidad la fija el motor de reglas, no la IA.",
        "Integración con Wazuh en vivo y avisos por Telegram sin datos sensibles."
      ],
      tools: "Python 3.12 · FastAPI · pandas · MITRE ATT&CK · Sigma · SPL · KQL · Wazuh · Docker · pytest",
      gh: GH + "soc-incident-analyzer" }
  ];

  var ABOUT = [
    "Estoy dando mis primeros pasos profesionales en ciberseguridad, con foco en operaciones de seguridad: detección de amenazas, threat hunting y respuesta a incidentes. Aprendo armando laboratorios propios donde simulo ataques, escribo reglas de detección y documento qué se detectó, qué no y por qué.",
    "Trabajé en atención al cliente entre diciembre de 2022 y junio de 2026. Resolver consultas, registrar cada caso con precisión y cumplir métricas me dejó hábitos que hoy uso al documentar incidentes: claridad, trazabilidad y trabajo en equipo.",
    "Hablo español (nativo) e inglés (nivel A2)."
  ];

  var SKILLS = [
    ["Operaciones de seguridad", "Detección de amenazas, threat hunting, ingeniería de detección, correlación de eventos, investigación y respuesta a incidentes"],
    ["SIEM y telemetría", "Wazuh, Elastic Stack, Kibana, KQL, Sysmon, Winlogbeat, Windows Event Logs"],
    ["Seguridad de red", "Wireshark, Suricata (NIDS)"],
    ["Frameworks y normas", "MITRE ATT&CK, ISO/IEC 27001:2022"],
    ["Identidad y acceso", "Active Directory (AD DS), AGDLP, GPO, permisos NTFS, DNS"],
    ["Simulación de ataques (en laboratorio)", "Kali Linux, Impacket, Atomic Red Team"],
    ["Automatización y scripting", "Python, Bash, PowerShell, n8n, SQL / SQLite, API de VirusTotal, bot de Telegram"],
    ["Sistemas y virtualización", "Windows 10, Windows Server 2022, Linux (Ubuntu), Docker, máquinas virtuales"]
  ];

  var EDU = [
    ["Google Cybersecurity Certificate", "Google · Coursera, 7 de febrero de 2026"],
    ["SOC Level 1 (TryHackMe)", "Ruta de aprendizaje, 25 de septiembre de 2026"],
    ["Jr Penetration Tester (TryHackMe)", "Ruta de aprendizaje, 27 de diciembre de 2025"],
    ["AI Security (TryHackMe)", "Ruta de aprendizaje, 20 de noviembre de 2026"],
    ["Curso completo de Hacking Ético y Ciberseguridad", "Udemy, 7 de octubre de 2025"],
    ["ISO 27001: Implementando Seguridad de la Información", "Udemy, 3 de diciembre de 2025"]
  ];
  var CERTS = [
    {
      "id": "google-cybersecurity",
      "t": "Google Cybersecurity Certificate",
      "kind": "Certificado profesional",
      "org": "Google · Coursera",
      "date": "7 de febrero de 2026",
      "extra": "9 cursos",
      "ratio": 1.2941,
      "verify": "https://coursera.org/verify/professional-cert/M7GS99PLLM5I",
      "pdf": "assets/certificado-google-cybersecurity.pdf",
      "cid": ""
    },
    {
      "id": "thm-soc-level-1",
      "t": "SOC Level 1",
      "kind": "Ruta de aprendizaje",
      "org": "TryHackMe",
      "date": "25 de septiembre de 2026",
      "extra": "65 h 29 min",
      "ratio": 1.4121,
      "verify": "",
      "pdf": "assets/certificado-thm-soc-level-1.pdf",
      "cid": "THM-G5KVLF30NY"
    },
    {
      "id": "thm-jr-penetration-tester",
      "t": "Jr Penetration Tester",
      "kind": "Ruta de aprendizaje",
      "org": "TryHackMe",
      "date": "27 de diciembre de 2025",
      "extra": "30 h 40 min",
      "ratio": 1.4121,
      "verify": "",
      "pdf": "assets/certificado-thm-jr-penetration-tester.pdf",
      "cid": "THM-MPHOSP3565"
    },
    {
      "id": "thm-ai-security",
      "t": "AI Security",
      "kind": "Ruta de aprendizaje",
      "org": "TryHackMe",
      "date": "20 de noviembre de 2026",
      "extra": "19 h 15 min",
      "ratio": 1.6457,
      "verify": "",
      "pdf": "assets/certificado-thm-ai-security.pdf",
      "cid": ""
    },
    {
      "id": "udemy-hacking-etico",
      "t": "Curso completo de Hacking Ético y Ciberseguridad",
      "kind": "Curso",
      "org": "Udemy · Santiago Hernández",
      "date": "7 de octubre de 2025",
      "extra": "21,5 h",
      "ratio": 1.3511,
      "verify": "https://ude.my/UC-f924489b-0f6b-4aab-a22a-70992f506873",
      "pdf": "",
      "cid": ""
    },
    {
      "id": "udemy-iso-27001",
      "t": "ISO 27001: Implementando Seguridad de la Información",
      "kind": "Curso",
      "org": "Udemy · Grover Vásquez",
      "date": "3 de diciembre de 2025",
      "extra": "10 h",
      "ratio": 1.3432,
      "verify": "https://ude.my/UC-385764cf-6c98-472e-a8c5-018fde9004f8",
      "pdf": "",
      "cid": ""
    }
  ];

  var CONTACT = [
    ["Correo", "braianffernandez096@gmail.com", "mailto:braianffernandez096@gmail.com"],
    ["LinkedIn", "linkedin.com/in/braian-fernandez96", "https://www.linkedin.com/in/braian-fernandez96/"],
    ["GitHub", "github.com/braianffernandez096-bripto", "https://github.com/braianffernandez096-bripto"],
    ["Ubicación", "Córdoba, Argentina", ""]
  ];

  /* Mini CTF. Las respuestas se comparan con un hash simple: no es seguridad real,
     solo evita que se lean a simple vista en el código. */
  var FLAGS = [
    { id: "f1", name: "Archivos ocultos", hint: "No todo lo que hay en la carpeta aparece con un ls común." },
    { id: "f2", name: "El post-it", hint: "Hay un post-it pegado en el monitor con algo codificado." },
    { id: "f3", name: "Fuerza bruta", hint: "Revisá /var/log/auth.log: la flag es la IP atacante, en formato FLAG{ip}." }
  ];
  var POSTIT = "RkxBR3twb3N0LWl0X2VuX2VsX21vbml0b3J9";

  var ALERTS = [
    ["12", "Sysmon", "Rundll32 ejecutando un DLL fuera de System32"],
    ["10", "Windows", "4625: varios fallos de inicio de sesión"],
    ["8", "Suricata", "User-Agent de PowerShell descargando un archivo"],
    ["12", "Wazuh", "100200: creación de archivos .locked"],
    ["7", "Windows", "4624: inicio de sesión exitoso tras los fallos"],
    ["12", "Wazuh", "100210: python.exe elimina archivos originales"],
    ["9", "Sysmon", "Tarea programada creada desde la línea de comandos"],
    ["10", "Windows", "4720: cuenta de usuario local creada"],
    ["11", "Windows", "4732: miembro agregado a Administradores"],
    ["8", "Suricata", "Descarga de .exe desde raw.githubusercontent.com"],
    ["12", "Sysmon", "BITSAdmin transfiriendo un archivo"],
    ["10", "Windows", "7045: servicio instalado en el sistema"]
  ];


  /* Cadena del SOC Full Attack Chain Lab: mismos textos que la versión clásica. */
  var CHAIN = [
    { t: "Fuerza bruta", ev: "Event ID 4625", tech: "T1110",
      d: "Intentos de inicio de sesión fallidos y repetidos contra la cuenta del endpoint Windows. Es la primera señal que ve el SOC.",
      head: "Kali prueba contraseñas contra la cuenta del endpoint", atk: "enviando intentos", win: "intentos fallidos", n: 7, tone: "red",
      rows: [["4625", "Fallo de inicio de sesión", "bad"], ["4625", "Fallo de inicio de sesión", "bad"], ["4625", "Fallo de inicio de sesión", "bad"]] },
    { t: "Autenticación exitosa", ev: "Event ID 4624", tech: "T1078",
      d: "Un inicio de sesión exitoso después de los fallos: el atacante usa credenciales obtenidas. Correlacionar 4625 con 4624 es la clave.",
      head: "Un intento funciona: credenciales válidas", atk: "credenciales obtenidas", win: "sesión iniciada", n: 1, tone: "amber",
      rows: [["4624", "Inicio de sesión exitoso", "warn"]] },
    { t: "Escalación de privilegios", ev: "Event ID 4672", tech: "",
      d: "Se asignan privilegios especiales a la sesión que acaba de autenticarse.",
      head: "La sesión recibe privilegios especiales", atk: "", win: "privilegios elevados", n: 0, tone: "amber",
      rows: [["4672", "Privilegios especiales asignados a la sesión", "warn"]] },
    { t: "Persistencia", ev: "Event ID 4720 / 4732", tech: "T1136",
      d: "Se crea una cuenta local y se agrega al grupo de administradores, para conservar el acceso.",
      head: "Se deja una puerta abierta: cuenta nueva con permisos de administrador", atk: "", win: "cuenta local nueva", n: 0, tone: "red",
      rows: [["4720", "Cuenta de usuario local creada", "bad"], ["4732", "Miembro agregado al grupo de administradores", "bad"]] },
    { t: "Movimiento lateral", ev: "SMB, TCP/445", tech: "T1021.002",
      d: "Tráfico SMB hacia otros equipos, validado con capturas de Wireshark: la evidencia de red complementa la del endpoint.",
      head: "El atacante se mueve por la red con SMB", atk: "SMB · TCP/445", win: "recibe SMB", n: 6, tone: "amber",
      rows: [["TCP/445", "Tráfico SMB entre atacante y víctima", "net"], ["Wireshark", "Captura de red que lo confirma", "net"]] },
    { t: "Ejecución remota", ev: "Event ID 4688 / 7045", tech: "T1059",
      d: "Creación de procesos e instalación de servicios para ejecutar comandos en el equipo remoto.",
      head: "Se ejecutan comandos en el equipo remoto", atk: "comandos", win: "ejecución remota", n: 3, tone: "red",
      rows: [["4688", "Proceso creado", "bad"], ["7045", "Servicio instalado en el sistema", "bad"]] }
  ];

  window.DESK = { PROJECTS: PROJECTS, ABOUT: ABOUT, SKILLS: SKILLS, EDU: EDU, CONTACT: CONTACT,
    FLAGS: FLAGS, POSTIT: POSTIT, ALERTS: ALERTS, CHAIN: CHAIN, CERTS: CERTS,
    CHAIN_GH: GH + "SOC-Full-Attack-Chain-LAB" };
})();
