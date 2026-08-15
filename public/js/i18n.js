/* CerebroAegis — multilingual string system.
   EN/ES live as pairs in STRINGS below; additional languages are overlay
   dictionaries (js/lang/*.js) that fall back to English key-by-key, so a
   partial translation can never break the UI. */

import FR from './lang/fr.js';

export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
];

const OVERLAYS = { fr: FR };

const STRINGS = {
  /* chips */
  'chip.ai.on':        ['Smart summaries on', 'Resúmenes inteligentes activados'],
  'chip.ai.off':       ['Smart summaries off — every check still works', 'Resúmenes inteligentes apagados — todas las pruebas funcionan'],
  'chip.offline.yes':  ['Works offline ✓', 'Funciona sin internet ✓'],
  'chip.offline.no':   ['Preparing offline mode…', 'Preparando modo sin internet…'],

  /* home */
  'home.title':        ['Check for stroke signs in 2 minutes.', 'Detecte señales de derrame en 2 minutos.'],
  'home.sub':          ['This app guides you through simple tests a doctor would do. Free, private, works without internet.',
                        'Esta app le guía por pruebas sencillas como las de un médico. Gratis, privada, funciona sin internet.'],
  'home.start':        ['Start the 2-minute check', 'Comenzar la prueba de 2 minutos'],
  'home.emergency':    ['I have symptoms RIGHT NOW', 'Tengo síntomas AHORA MISMO'],
  'home.f.diary':      ['TIA Diary', 'Diario de AIT'],
  'home.f.diary.s':    ['Log warning episodes & export a clinician PDF', 'Registre episodios y exporte un PDF para su médico'],
  'home.f.learn':      ['Learn the Signs', 'Conozca las señales'],
  'home.f.learn.s':    ['BE-FAST warning signs & what to do', 'Señales BE-FAST y qué hacer'],
  'home.f.offline':    ['Offline First', 'Sin internet'],
  'home.f.offline.s':  ['Screening runs fully on your device', 'La evaluación corre totalmente en su teléfono'],
  'home.f.contacts':   ['Emergency Contacts', 'Contactos de emergencia'],
  'home.f.contacts.s': ['One tap alerts family with your GPS location', 'Un toque alerta a su familia con su ubicación GPS'],
  'home.disclaimer':   ['CerebroAegis is a screening aid, not a medical device or diagnosis. If you suspect a stroke, call 911 immediately — do not wait for app results.',
                        'CerebroAegis es una ayuda de detección, no un dispositivo médico ni un diagnóstico. Si sospecha un derrame, llame al 911 de inmediato — no espere los resultados de la app.'],

  /* screening shell */
  'scr.title':         ['BE-FAST Screening', 'Evaluación BE-FAST'],
  'scr.skip':          ['Emergency ›', 'Emergencia ›'],
  'scr.step.start':    ['Start', 'Inicio'],
  'scr.step.face':     ['Face', 'Cara'],
  'scr.step.arms':     ['Arms', 'Brazos'],
  'scr.step.speech':   ['Speech', 'Habla'],
  'scr.tlkw.q':        ['When was this person last seen well?', '¿Cuándo se vio bien a esta persona por última vez?'],
  'scr.tlkw.why':      ['This is the first question EMS will ask — it decides which treatments are possible.',
                        'Es la primera pregunta que hará la ambulancia — decide qué tratamientos son posibles.'],
  'scr.tlkw.now':      ['Right now / minutes ago', 'Ahora mismo / hace minutos'],
  'scr.tlkw.lt1h':     ['Under 1 hour', 'Menos de 1 hora'],
  'scr.tlkw.1to3h':    ['1 – 3 hours', '1 – 3 horas'],
  'scr.tlkw.3to45h':   ['3 – 4.5 hours', '3 – 4.5 horas'],
  'scr.tlkw.gt45h':    ['Over 4.5 hours', 'Más de 4.5 horas'],
  'scr.tlkw.unknown':  ['Not sure / woke up with it', 'No sé / despertó así'],
  'scr.begin':         ['Begin the tests', 'Comenzar las pruebas'],
  'scr.begin.hint':    ['Face → Arms → Speech → Balance → Eyes · 2–3 minutes, every test skippable',
                        'Cara → Brazos → Habla → Equilibrio → Ojos · 2–3 minutos, toda prueba se puede omitir'],

  /* face test */
  'face.pill.setup':   ['Camera setup', 'Preparando cámara'],
  'face.pill.position':['Position face', 'Centre la cara'],
  'face.pill.baseline':['Baseline', 'Base'],
  'face.pill.smile':   ['SMILE!', '¡SONRÍA!'],
  'face.pill.done':    ['Done', 'Listo'],
  'face.msg.allow':    ['Allow camera access to begin', 'Permita el acceso a la cámara para comenzar'],
  'face.msg.loading':  ['Loading on-device face model…', 'Cargando el modelo facial en el dispositivo…'],
  'face.msg.position': ['Center your face in the frame', 'Centre su cara en el cuadro'],
  'face.msg.baseline': ['Relax your face. Look straight ahead.', 'Relaje la cara. Mire al frente.'],
  'face.msg.smile':    ['Now SMILE BIG — show your teeth!', '¡Ahora SONRÍA GRANDE — muestre los dientes!'],
  'face.msg.done':     ['Face test complete ✓', 'Prueba de cara completa ✓'],
  'face.meter.l':      ['Left droop', 'Caída izquierda'],
  'face.meter.c':      ['Balanced', 'Equilibrado'],
  'face.meter.r':      ['Right droop', 'Caída derecha'],
  'face.start':        ['Start face test', 'Iniciar prueba de cara'],
  'face.noCam':        ["No camera? Answer by observing", '¿Sin cámara? Responda observando'],
  'face.obs.q':        ['Ask them to smile & show teeth. Does one side of the face droop or not move?',
                        'Pídale que sonría y muestre los dientes. ¿Un lado de la cara se cae o no se mueve?'],
  'face.err.cam':      ['Camera unavailable. Use observer mode below.', 'Cámara no disponible. Use el modo observador abajo.'],
  'face.err.model':    ['Face model not loaded yet — connect to the internet once to download it (~4 MB), then it works offline.',
                        'El modelo facial aún no está descargado — conéctese a internet una vez para bajarlo (~4 MB) y luego funcionará sin conexión.'],

  /* arm test */
  'arm.intro.title':   ['Arm drift test', 'Prueba de caída del brazo'],
  'arm.intro.body':    ['Place the phone flat on your open palm. Stretch that arm straight out in front of you, close your eyes, and hold for 10 seconds. Voice cues will guide you.',
                        'Ponga el teléfono plano sobre su palma abierta. Estire ese brazo al frente, cierre los ojos y manténgalo por 10 segundos. Le guiaremos con la voz.'],
  'arm.start.left':    ['Test LEFT arm', 'Probar brazo IZQUIERDO'],
  'arm.start.right':   ['Test RIGHT arm', 'Probar brazo DERECHO'],
  'arm.noSensor':      ['No motion sensors? Observe instead', '¿Sin sensores? Observe en su lugar'],
  'arm.perm':          ['Tap to enable motion sensors', 'Toque para activar los sensores'],
  'arm.err':           ['Motion sensors are not available on this device. Use observer mode.',
                        'Este dispositivo no tiene sensores de movimiento. Use el modo observador.'],
  'arm.hold':          ['Hold steady — eyes closed', 'Mantenga firme — ojos cerrados'],
  'arm.get.left':      ['LEFT arm: phone on open palm, arm straight out.', 'Brazo IZQUIERDO: teléfono en la palma, brazo estirado.'],
  'arm.get.right':     ['RIGHT arm: phone on open palm, arm straight out.', 'Brazo DERECHO: teléfono en la palma, brazo estirado.'],
  'arm.done.one':      ['Great. Now the other arm.', 'Bien. Ahora el otro brazo.'],
  'arm.done.all':      ['Arm test complete ✓', 'Prueba de brazos completa ✓'],
  'arm.obs.q':         ['Ask them to close eyes and hold both arms straight out, palms up, for 10 seconds.',
                        'Pídale que cierre los ojos y estire ambos brazos al frente, palmas arriba, por 10 segundos.'],
  'arm.obs.timer':     ['Run 10-second timer', 'Iniciar cronómetro de 10 s'],
  'arm.obs.q2':        ['Did one arm drift downward or turn palm-down?', '¿Un brazo se cayó o giró la palma hacia abajo?'],
  'arm.cue.hold':      ['Hold... keep holding', 'Mantenga... siga así'],
  'arm.cue.done':      ['Done. You can relax.', 'Listo. Puede relajarse.'],

  /* speech test */
  'sp.say':            ['Read this aloud, clearly:', 'Lea esto en voz alta, con claridad:'],
  'sp.record':         ['Hold phone close & record', 'Acerque el teléfono y grabe'],
  'sp.stop':           ['Stop recording', 'Detener grabación'],
  'sp.skip':           ["Can't record? Answer by listening", '¿No puede grabar? Responda escuchando'],
  'sp.analyzing':      ['Analyzing speech…', 'Analizando el habla…'],
  'sp.heard':          ['What we heard:', 'Lo que escuchamos:'],
  'sp.tooShort':       ['Recording too short — try again for at least 3 seconds.', 'Grabación muy corta — intente al menos 3 segundos.'],
  'sp.err.mic':        ['Microphone unavailable. Use listening mode below.', 'Micrófono no disponible. Use el modo de escucha abajo.'],
  'sp.offlineNote':    ['Analyzed on-device (offline mode)', 'Analizado en el dispositivo (sin conexión)'],
  'sp.onlineNote':     ['Transcribed with Whisper AI', 'Transcrito con Whisper AI'],
  'sp.obs.q':          ['Ask them to repeat: “You can\'t teach an old dog new tricks.” Is the speech slurred, wrong, or missing?',
                        'Pídale que repita: “Perro viejo no aprende trucos nuevos.” ¿El habla es arrastrada, incorrecta o ausente?'],
  'sp.done':           ['Speech test complete ✓', 'Prueba de habla completa ✓'],

  /* results */
  'res.ai.tag':        ['Claude clinical summary', 'Resumen clínico de Claude'],
  'res.goEmergency':   ['Open Emergency Actions', 'Abrir acciones de emergencia'],
  'res.redo':          ['Redo screening', 'Repetir evaluación'],
  'res.home':          ['Back to home', 'Volver al inicio'],
  'res.disclaimer':    ['A normal screen does NOT rule out a stroke. If anything feels wrong, call 911. Trust symptoms over screens.',
                        'Un resultado normal NO descarta un derrame. Si algo se siente mal, llame al 911. Confíe en los síntomas más que en las pantallas.'],
  'res.v.critical.t':  ['Signs of a possible stroke', 'Señales de un posible derrame'],
  'res.v.critical.s':  ['Two or more tests show impairment. Open emergency actions and call 911 now.',
                        'Dos o más pruebas muestran deterioro. Abra las acciones de emergencia y llame al 911 ahora.'],
  'res.v.urgent.t':    ['One concerning result', 'Un resultado preocupante'],
  'res.v.urgent.s':    ['One test shows possible impairment. Calling 911 or seeking urgent care is strongly recommended.',
                        'Una prueba muestra posible deterioro. Se recomienda llamar al 911 o buscar atención urgente.'],
  'res.v.caution.t':   ['Borderline findings', 'Hallazgos dudosos'],
  'res.v.caution.s':   ['Results are not clearly normal. Repeat the screening and watch symptoms closely. When in doubt, call 911.',
                        'Los resultados no son claramente normales. Repita la evaluación y vigile los síntomas. Ante la duda, llame al 911.'],
  'res.v.clear.t':     ['No impairment detected', 'No se detectó deterioro'],
  'res.v.clear.s':     ['This screening found no BE-FAST signs right now. It cannot rule out a stroke — if symptoms appear or return, call 911.',
                        'Esta evaluación no encontró señales BE-FAST ahora. No descarta un derrame — si aparecen síntomas, llame al 911.'],
  'res.line.face':     ['Face symmetry', 'Simetría facial'],
  'res.line.arm':      ['Arm drift', 'Caída del brazo'],
  'res.line.speech':   ['Speech clarity', 'Claridad del habla'],
  'res.b.normal':      ['Normal', 'Normal'],
  'res.b.borderline':  ['Borderline', 'Dudoso'],
  'res.b.abnormal':    ['Abnormal', 'Anormal'],
  'res.b.skipped':     ['Skipped', 'Omitido'],
  'res.m.sensor':      ['measured on-device', 'medido en el dispositivo'],
  'res.m.observer':    ['observer answer', 'respuesta del observador'],
  'res.m.ai':          ['AI-assisted analysis', 'análisis asistido por IA'],

  /* diary */
  'diary.title':       ['TIA Diary', 'Diario de AIT'],
  'diary.sub':         ['Mini-strokes (TIAs) are warnings. Logging them — even when symptoms vanish — can prevent the big one.',
                        'Los mini-derrames (AIT) son advertencias. Registrarlos — aunque los síntomas desaparezcan — puede prevenir el derrame grande.'],
  'diary.stat.total':  ['Total', 'Total'],
  'diary.stat.30':     ['Last 30 days', 'Últimos 30 días'],
  'diary.stat.common': ['Most frequent', 'Más frecuente'],
  'diary.flag.t':      ['Pattern needs urgent attention', 'Este patrón requiere atención urgente'],
  'diary.flag.s':      ['Multiple recent episodes are a major stroke warning. Please see a clinician now — bring your PDF report.',
                        'Varios episodios recientes son una gran advertencia de derrame. Vea a un médico ahora — lleve su informe PDF.'],
  'diary.add':         ['Log an episode', 'Registrar un episodio'],
  'diary.export':      ['Export clinician PDF', 'Exportar PDF para el médico'],
  'diary.empty':       ['No episodes logged yet.\nTap “Log an episode” after any brief numbness, vision loss, confusion, or speech trouble.',
                        'Aún no hay episodios.\nToque “Registrar un episodio” tras cualquier entumecimiento breve, pérdida de visión, confusión o problema del habla.'],
  'diary.sh.title':    ['Log a TIA episode', 'Registrar un episodio de AIT'],
  'diary.sh.when':     ['When did it happen?', '¿Cuándo ocurrió?'],
  'diary.sh.sym':      ['What happened? (select all)', '¿Qué pasó? (marque todo)'],
  'diary.sh.side':     ['Which side of the body?', '¿Qué lado del cuerpo?'],
  'diary.sh.dur':      ['How long did it last?', '¿Cuánto duró?'],
  'diary.sh.resolved': ['Fully resolved now?', '¿Ya se resolvió por completo?'],
  'diary.sh.notes':    ['Notes (optional)', 'Notas (opcional)'],
  'diary.sh.notes.ph': ['e.g., happened while cooking, right hand went numb…', 'p. ej., pasó cocinando, se durmió la mano derecha…'],
  'diary.sh.save':     ['Save episode', 'Guardar episodio'],
  'diary.saved':       ['Episode saved', 'Episodio guardado'],
  'diary.deleted':     ['Episode deleted', 'Episodio eliminado'],
  'diary.pdf.working': ['Building your PDF report…', 'Generando su informe PDF…'],
  'diary.pdf.done':    ['PDF report downloaded', 'Informe PDF descargado'],
  'diary.pdf.none':    ['Log at least one episode first', 'Registre al menos un episodio primero'],
  'diary.needNow':     ['Symptoms happening right now? Use the emergency screener instead.', '¿Síntomas ahora mismo? Use la evaluación de emergencia.'],

  'sym.numb':          ['Numbness / weakness', 'Entumecimiento / debilidad'],
  'sym.vision':        ['Vision loss / spots', 'Pérdida de visión / manchas'],
  'sym.speech':        ['Speech trouble', 'Problemas del habla'],
  'sym.balance':       ['Dizziness / balance', 'Mareo / equilibrio'],
  'sym.confusion':     ['Confusion / memory', 'Confusión / memoria'],
  'sym.headache':      ['Sudden severe headache', 'Dolor de cabeza súbito e intenso'],
  'sym.face':          ['Face drooping', 'Caída de la cara'],
  'side.left':         ['Left', 'Izquierdo'],
  'side.right':        ['Right', 'Derecho'],
  'side.both':         ['Both', 'Ambos'],
  'side.na':           ['N/A', 'N/A'],
  'dur.1_5':           ['1–5 min', '1–5 min'],
  'dur.5_30':          ['5–30 min', '5–30 min'],
  'dur.30_60':         ['30–60 min', '30–60 min'],
  'dur.gt60':          ['Over 1 hour', 'Más de 1 hora'],
  'dur.ongoing':       ['Still ongoing', 'Aún continúa'],
  'when.now':          ['Just now', 'Ahora mismo'],
  'when.today':        ['Earlier today', 'Hoy más temprano'],
  'when.yesterday':    ['Yesterday', 'Ayer'],
  'when.week':         ['This week', 'Esta semana'],
  'when.older':        ['Longer ago', 'Hace más tiempo'],

  /* learn */
  'learn.title':       ['Know stroke. Act fast.', 'Conozca el derrame. Actúe rápido.'],
  'learn.sub':         ['Strokes are treatable — but only if you move fast. Learn the signs below.',
                        'Los derrames son tratables — pero solo si actúa rápido. Conozca las señales.'],
  'learn.befast.t':    ['BE-FAST: the warning signs', 'BE-FAST: las señales de alerta'],
  'learn.befast.b':    ['<b>B — Balance:</b> sudden loss of balance or coordination. <b>E — Eyes:</b> sudden vision loss or double vision. <b>F — Face:</b> one side droops when smiling. <b>A — Arms:</b> one arm drifts down when raised. <b>S — Speech:</b> slurred, strange, or missing words. <b>T — Time:</b> call 911 immediately and note the time symptoms began.',
                        '<b>B — Balance (equilibrio):</b> pérdida súbita de equilibrio o coordinación. <b>E — Elementos visuales (ojos):</b> pérdida súbita de visión o visión doble. <b>F — Face (cara):</b> un lado se cae al sonreír. <b>A — Arms (brazos):</b> un brazo se cae al levantarlo. <b>S — Speech (habla):</b> habla arrastrada, extraña o ausente. <b>T — Tiempo:</b> llame al 911 de inmediato y anote la hora en que empezaron los síntomas.'],
  'learn.what.t':      ['What is a stroke?', '¿Qué es un derrame cerebral?'],
  'learn.what.b':      ['A stroke happens when blood flow to part of the brain is blocked by a clot or a vessel bursts. Brain cells begin dying within minutes — about <b>1.9 million neurons every minute</b>. That is why treatment is a race against the clock.',
                        'Un derrame ocurre cuando un coágulo bloquea el flujo de sangre a una parte del cerebro o un vaso se rompe. Las células cerebrales empiezan a morir en minutos — cerca de <b>1.9 millones de neuronas por minuto</b>. Por eso el tratamiento es una carrera contra el reloj.'],
  'learn.tia.t':       ['TIA: the warning stroke', 'AIT: el derrame de advertencia'],
  'learn.tia.b':       ['A Transient Ischemic Attack (mini-stroke) causes stroke symptoms that disappear on their own, often within minutes. <b>Never ignore one.</b> About 1 in 5 people who have a TIA will have a full stroke within 90 days — many within 48 hours. Log every episode in the TIA Diary and see a clinician urgently.',
                        'Un Ataque Isquémico Transitorio (mini-derrame) causa síntomas que desaparecen solos, a menudo en minutos. <b>Nunca lo ignore.</b> Cerca de 1 de cada 5 personas con un AIT tendrá un derrame completo en 90 días — muchas en 48 horas. Registre cada episodio en el Diario de AIT y vea a un médico con urgencia.'],
  'learn.window.t':    ['The treatment window', 'La ventana de tratamiento'],
  'learn.window.b':    ['Clot-busting medication (tPA) can reverse many strokes, but is generally only given within <b>3 to 4.5 hours</b> of the last time the person was seen well. Some clot-removal procedures extend to 24 hours. Arriving by ambulance gets you treated fastest — this is why "time last seen well" matters so much.',
                        'El medicamento trombolítico (tPA) puede revertir muchos derrames, pero por lo general solo se administra dentro de <b>3 a 4.5 horas</b> desde la última vez que la persona se vio bien. Algunos procedimientos se extienden hasta 24 horas. Llegar en ambulancia acelera el tratamiento — por eso importa tanto la "última vez que se vio bien".'],
  'learn.prevent.t':   ['Lower your risk', 'Reduzca su riesgo'],
  'learn.prevent.b':   ['High blood pressure is the #1 controllable risk. Also key: managing diabetes, quitting smoking, treating atrial fibrillation, staying active, and taking prescribed blood thinners consistently. Free community clinics can check your blood pressure — bring your TIA Diary PDF.',
                        'La presión alta es el riesgo controlable #1. También es clave: controlar la diabetes, dejar de fumar, tratar la fibrilación auricular, mantenerse activo y tomar los anticoagulantes recetados con constancia. Las clínicas comunitarias gratuitas pueden medir su presión — lleve su PDF del Diario de AIT.'],
  'learn.911.t':       ['Why call 911 instead of driving?', '¿Por qué llamar al 911 en vez de conducir?'],
  'learn.911.b':       ['Paramedics start care in the ambulance, alert the stroke team before arrival, and route you to the right hospital. Patients arriving by ambulance are treated significantly faster than walk-ins. In the US, 911 works even without phone credit or immigration documents.',
                        'Los paramédicos inician la atención en la ambulancia, avisan al equipo de derrames antes de llegar y lo llevan al hospital correcto. Quienes llegan en ambulancia reciben tratamiento mucho más rápido. En EE. UU., el 911 funciona aunque no tenga saldo ni documentos migratorios.'],

  /* settings */
  'set.title':         ['Settings', 'Ajustes'],
  'set.lang':          ['Language / Idioma', 'Idioma / Language'],
  'set.lang.s':        ['English · Español · Français', 'Español · English · Français'],
  'set.bigtext':       ['Extra-large text', 'Texto extra grande'],
  'set.bigtext.s':     ['Boost text size app-wide', 'Aumenta el tamaño del texto en toda la app'],
  'set.voice':         ['Voice guidance', 'Guía por voz'],
  'set.voice.s':       ['Spoken cues during tests', 'Instrucciones habladas durante las pruebas'],
  'set.profile':       ['Profile (for the clinician PDF)', 'Perfil (para el PDF del médico)'],
  'set.name':          ['Name (optional)', 'Nombre (opcional)'],
  'set.name.ph':       ['e.g., Maria Lopez', 'p. ej., María López'],
  'set.yob':           ['Year of birth (optional)', 'Año de nacimiento (opcional)'],
  'set.contacts':      ['Emergency contacts', 'Contactos de emergencia'],
  'set.contacts.s':    ['They get a one-tap SMS with your GPS location during an emergency.',
                        'Recibirán un SMS de un toque con su ubicación GPS durante una emergencia.'],
  'set.contact.name':  ['Name', 'Nombre'],
  'set.contact.phone': ['Phone', 'Teléfono'],
  'set.contact.add':   ['Add contact', 'Agregar contacto'],
  'set.contact.added': ['Contact added', 'Contacto agregado'],
  'set.contact.removed':['Contact removed', 'Contacto eliminado'],
  'set.contact.invalid':['Enter a name and a valid phone number', 'Ingrese un nombre y un teléfono válido'],
  'set.about':         ['About CerebroAegis', 'Acerca de CerebroAegis'],
  'set.about.s':       ['Free to use, built by Ashrit Talluri, Aditya Mirchandani & Angad Singh. Not a medical device — a bridge to real care. Questions: 770-649-3107.',
                        'Gratis, creado por Ashrit Talluri, Aditya Mirchandani y Angad Singh. No es un dispositivo médico — es un puente hacia la atención real. Preguntas: 770-649-3107.'],
  'set.saved':         ['Saved', 'Guardado'],

  /* emergency */
  'em.title':          ['Possible stroke — act NOW', 'Posible derrame — actúe YA'],
  'em.sub':            ['Every minute matters. Call emergency services first.', 'Cada minuto cuenta. Llame primero a emergencias.'],
  'em.call':           ['CALL {num}', 'LLAMAR AL {num}'],
  'set.emnum':         ['Emergency number', 'Número de emergencia'],
  'set.emnum.s':       ['911 Americas · 112 Europe · 999 UK · 000 Australia', '911 América · 112 Europa · 999 R.U. · 000 Australia'],
  'em.loc':            ['Your location', 'Su ubicación'],
  'em.loc.wait':       ['Finding your location…', 'Buscando su ubicación…'],
  'em.loc.fail':       ['GPS unavailable — tell EMS your street address', 'GPS no disponible — diga su dirección a la ambulancia'],
  'em.copy':           ['Copy', 'Copiar'],
  'em.copied':         ['Location copied', 'Ubicación copiada'],
  'em.refresh':        ['Refresh', 'Actualizar'],
  'em.tlkw':           ['Last seen well', 'Última vez que se vio bien'],
  'em.while.t':        ['While you wait', 'Mientras espera'],
  'em.while.s':        ["Sit or lie down safely · Unlock the door · Don't eat, drink, or take medicine · Note the time symptoms started.",
                        'Siéntese o recuéstese con cuidado · Abra la puerta · No coma, beba ni tome medicinas · Anote la hora en que empezaron los síntomas.'],
  'em.exit':           ['← Exit emergency screen', '← Salir de la pantalla de emergencia'],
  'em.sms.contact':    ['Text {name} my location', 'Enviar mi ubicación a {name}'],
  'em.sms.none':       ['Add emergency contacts in Settings for one-tap family alerts.',
                        'Agregue contactos de emergencia en Ajustes para alertar a su familia con un toque.'],
  'em.sms.body':       ['EMERGENCY - possible stroke. BE-FAST screen: {results}. Last seen well: {tlkw}. My location: {loc} {map}. Sent by CerebroAegis.',
                        'EMERGENCIA - posible derrame cerebral. Evaluación BE-FAST: {results}. Última vez bien: {tlkw}. Mi ubicación: {loc} {map}. Enviado por CerebroAegis.'],

  /* greeting */
  'home.greet.m':      ['Good morning', 'Buenos días'],
  'home.greet.a':      ['Good afternoon', 'Buenas tardes'],
  'home.greet.e':      ['Good evening', 'Buenas noches'],

  /* caregiver mode */
  'scr.who.q':         ['Who is being checked?', '¿A quién se está evaluando?'],
  'scr.who.self':      ['Myself', 'A mí'],
  'scr.who.other':     ['Someone else', 'A otra persona'],
  'scr.other.hint':    ['Caregiver mode: observer questions are opened for you on every test.',
                        'Modo cuidador: las preguntas de observador se abren en cada prueba.'],

  /* screening history */
  'hist.title':        ['Screening history', 'Historial de evaluaciones'],
  'hist.empty':        ['Completed screenings will appear here.', 'Las evaluaciones completadas aparecerán aquí.'],
  'hist.lv.clear':     ['Clear', 'Sin señales'],
  'hist.lv.caution':   ['Borderline', 'Dudoso'],
  'hist.lv.urgent':    ['Urgent', 'Urgente'],
  'hist.lv.critical':  ['Critical', 'Crítico'],

  /* medical info + ID card */
  'set.medinfo':       ['Medical info (shown on the ID card & PDF)', 'Información médica (para la tarjeta y el PDF)'],
  'set.conditions':    ['Conditions', 'Condiciones'],
  'set.conditions.ph': ['e.g., AFib, high blood pressure, diabetes', 'p. ej., fibrilación, presión alta, diabetes'],
  'set.meds':          ['Medications', 'Medicamentos'],
  'set.meds.ph':       ['e.g., warfarin 5 mg daily', 'p. ej., warfarina 5 mg diaria'],
  'set.allergies':     ['Allergies', 'Alergias'],
  'set.allergies.ph':  ['e.g., penicillin', 'p. ej., penicilina'],
  'em.medid':          ['Show Medical ID', 'Mostrar identificación médica'],
  'medid.title':       ['MEDICAL ID', 'IDENTIFICACIÓN MÉDICA'],
  'medid.banner':      ['Possible stroke — call 911', 'Posible derrame — llame al 911'],
  'medid.name':        ['Name', 'Nombre'],
  'medid.yob':         ['Born', 'Nacimiento'],
  'medid.cond':        ['Conditions', 'Condiciones'],
  'medid.meds':        ['Medications', 'Medicamentos'],
  'medid.allergy':     ['Allergies', 'Alergias'],
  'medid.contacts':    ['Emergency contacts', 'Contactos de emergencia'],
  'medid.close':       ['Close', 'Cerrar'],
  'medid.wallet':      ['Print wallet card', 'Imprimir tarjeta de billetera'],

  /* diary trend */
  'diary.trend':       ['Episodes · last 8 weeks', 'Episodios · últimas 8 semanas'],

  /* landing page */
  'ld.nav.features':   ['Features', 'Funciones'],
  'ld.nav.how':        ['How it works', 'Cómo funciona'],
  'ld.nav.mission':    ['Our mission', 'Nuestra misión'],
  'ld.nav.signin':     ['Sign in', 'Iniciar sesión'],
  'ld.nav.open':       ['Open the App', 'Abrir la App'],
  'ld.badge':          ['Free · Private · Works offline', 'Gratis · Privado · Funciona sin internet'],
  'ld.h1.a':           ['Spot a stroke in ', 'Detecte un derrame en '],
  'ld.h1.b':           ['minutes', 'minutos'],
  'ld.h1.c':           [', not hours.', ', no en horas.'],
  'ld.sub':            ['The full BE-FAST protocol on any phone: balance, eyes, face, arms and speech — each a real sensor test — plus a live symptom clock. If danger shows up, 911 and your family are one tap away.',
                        'El protocolo BE-FAST completo en cualquier teléfono: equilibrio, ojos, cara, brazos y habla — cada uno con un sensor real — más un reloj de síntomas en vivo. Si aparece el peligro, el 911 y su familia están a un toque.'],
  'ld.cta.open':       ['Open the App', 'Abrir la App'],
  'ld.cta.signup':     ['Create free account', 'Crear cuenta gratis'],
  'ld.cta.note':       ['No account needed · English, Español & Français · Setting it up for a parent? The 5-minute family setup is inside.',
                        'Sin cuenta · English, Español y Français · ¿Lo prepara para su padre o madre? Adentro hay una guía familiar de 5 minutos.'],
  'ld.stat1':          ['neurons lost per untreated minute', 'neuronas perdidas por minuto sin tratar'],
  'ld.stat2':          ['sensor tests in one BE-FAST screen', 'pruebas con sensores en una evaluación BE-FAST'],
  'ld.stat3':          ['cost to screen yourself', 'costo para evaluarse'],
  'ld.stat4':          ['languages, built in', 'idiomas incluidos'],
  'ld.stat5':          ['screenings completed', 'evaluaciones completadas'],
  'ld.tr.1':           ['Wording checked against ASA & AHA guidance', 'Texto verificado con guías de la ASA y la AHA'],
  'ld.tr.2':           ['WCAG AA — zero accessibility violations', 'WCAG AA — cero fallas de accesibilidad'],
  'ld.tr.3':           ['Open source, MIT license', 'Código abierto, licencia MIT'],
  'ld.tr.4':           ['Screens with zero internet', 'Evalúa sin nada de internet'],
  'ld.feat.k':         ['The screener', 'El evaluador'],
  'ld.feat.t':         ['Hospital-inspired checks, <em>phone-sized</em>', 'Pruebas de hospital, <em>en su bolsillo</em>'],
  'ld.feat.p':         ['The full F.A.S.T. protocol — Face, Arms, Speech, Time — reimagined with the sensors already in your pocket.',
                        'El protocolo F.A.S.T. completo — Cara, Brazos, Habla, Tiempo — con los sensores que ya tiene en el bolsillo.'],
  'ld.b1.t':           ['Face symmetry AI', 'IA de simetría facial'],
  'ld.b1.p':           ['Google MediaPipe tracks 478 facial landmarks in real time — fully on your device — to catch one-sided droop of the mouth and eyes during a guided smile.',
                        'Google MediaPipe rastrea 478 puntos faciales en tiempo real — totalmente en su dispositivo — para detectar la caída de la boca y los ojos durante una sonrisa guiada.'],
  'ld.b2.t':           ['Arm drift sensors', 'Sensores de caída del brazo'],
  'ld.b2.p':           ['Your phone\'s gyroscope becomes a pronator-drift test: hold it on your outstretched palm and it measures involuntary sinking, arm vs. arm.',
                        'El giroscopio de su teléfono se convierte en la prueba de deriva: sosténgalo en la palma extendida y mide el hundimiento involuntario, brazo contra brazo.'],
  'ld.b3.t':           ['Speech analysis', 'Análisis del habla'],
  'ld.b3.p':           ['Read one sentence. Whisper AI transcribes it and CerebroAegis scores slur, gaps, and missed words — or a fully offline acoustic engine takes over.',
                        'Lea una frase. Whisper AI la transcribe y CerebroAegis evalúa arrastre, pausas y palabras perdidas — o un motor acústico sin internet toma el control.'],
  'ld.b4.t':           ['One-touch 911 relay', 'Alerta 911 de un toque'],
  'ld.b4.p':           ['Two positive markers auto-open the emergency screen: GPS coordinates, one-tap calling, and prefilled SMS to your family.',
                        'Dos marcadores positivos abren la pantalla de emergencia: coordenadas GPS, llamada de un toque y SMS listo para su familia.'],
  'ld.b5.t':           ['Works with zero bars', 'Funciona sin señal'],
  'ld.b5.p':           ['The entire screener — AI models included — installs to your phone and runs in dead zones with no cell service.',
                        'Todo el evaluador — modelos de IA incluidos — se instala en su teléfono y funciona en zonas sin señal.'],
  'ld.b6.t':           ['TIA diary + BP log → clinician PDF', 'Diario de AIT + presión → PDF para el médico'],
  'ld.b6.p':           ['Mini-strokes vanish, then strike back within days. Log episodes and blood-pressure readings in seconds — and hand your clinician one clean, Claude-summarized PDF before the big one hits.',
                        'Los mini-derrames desaparecen y regresan en días. Registre episodios y lecturas de presión en segundos — y entregue a su médico un informe PDF resumido por Claude antes del derrame grande.'],
  'ld.b8.t':           ['Tap-to-speak board', 'Tablero de tocar y hablar'],
  'ld.b8.p':           ['Aphasia steals words while understanding stays. Twelve giant tiles speak the essentials out loud — "CALL 911", "I understand you" — in either language.',
                        'La afasia roba las palabras aunque se siga entendiendo todo. Doce botones gigantes dicen lo esencial en voz alta — "LLAME AL 911", "Le entiendo" — en ambos idiomas.'],
  'ld.b9.t':           ['The symptom clock', 'El reloj de síntomas'],
  'ld.b9.p':           ['"When did it start?" decides everything in stroke care. CerebroAegis tracks time-last-seen-well live against the 4.5-hour treatment window — on screen, in the SMS, on the PDF.',
                        '"¿Cuándo empezó?" lo decide todo en un derrame. CerebroAegis sigue en vivo la última vez visto bien contra la ventana de tratamiento de 4.5 horas — en pantalla, en el SMS y en el PDF.'],
  'ld.b10.t':          ['Ask Claude, plainly', 'Pregúntele a Claude, en claro'],
  'ld.b10.p':          ['A guarded stroke educator: plain-language answers about signs, prevention, and recovery. It refuses to diagnose — and always points emergencies to 911.',
                        'Un educador con límites estrictos: respuestas claras sobre señales, prevención y recuperación. Se niega a diagnosticar — y siempre dirige las emergencias al 911.'],
  'ld.b7.t':           ['Private by design', 'Privado por diseño'],
  'ld.b7.p':           ['No tracking, no ads. Health data stays on your device unless you choose to back it up or share it.',
                        'Sin rastreo ni anuncios. Sus datos de salud se quedan en su dispositivo salvo que decida respaldarlos o compartirlos.'],
  'ld.how.k':          ['A few minutes', 'Unos minutos'],
  'ld.how.t':          ['Five checks. <em>One verdict.</em>', 'Cinco pruebas. <em>Un veredicto.</em>'],
  'ld.how.p':          ['Guided by voice, in your language, with tap targets built for every age. Every check has a caregiver fallback — and every check is skippable.',
                        'Guiado por voz, en su idioma, con botones para todas las edades. Cada prueba tiene un modo observador — y toda prueba se puede omitir.'],
  'ld.s1.t':           ['Smile at the camera', 'Sonría a la cámara'],
  'ld.s1.p':           ['A guided rest-then-smile sequence measures facial symmetry in seconds.',
                        'Una secuencia guiada de reposo y sonrisa mide la simetría facial en segundos.'],
  'ld.s2.t':           ['Hold your arms out', 'Extienda los brazos'],
  'ld.s2.p':           ['Phone on palm, eyes closed, 10 seconds per arm. Sensors catch what eyes miss.',
                        'Teléfono en la palma, ojos cerrados, 10 segundos por brazo. Los sensores ven lo que los ojos no.'],
  'ld.s3.t':           ['Read one sentence', 'Lea una frase'],
  'ld.s3.p':           ['AI listens for slurring and missing words in your own language.',
                        'La IA detecta arrastre y palabras perdidas en su propio idioma.'],
  'ld.s4.t':           ['Stand still', 'Quédese quieto'],
  'ld.s4.p':           ["Phone to your chest for 10 seconds — the accelerometer measures sway a person can't see.",
                        'Teléfono al pecho por 10 segundos — el acelerómetro mide un balanceo que el ojo no ve.'],
  'ld.s5.t':           ['Catch the dots', 'Atrape los puntos'],
  'ld.s5.p':           ['Eyes on the cross, tap each flash. Missing one side is the vision sign strokes love to hide.',
                        'Vista en la cruz, toque cada destello. No ver un lado es la señal visual que el derrame esconde.'],
  'ld.band.t':         ['Think it\'s a stroke right now?', '¿Cree que es un derrame ahora mismo?'],
  'ld.band.p':         ['Don\'t wait for any app — call 911 first. CerebroAegis can then send your GPS location and screening profile to family in one tap.',
                        'No espere por ninguna app — llame al 911 primero. Luego CerebroAegis puede enviar su ubicación GPS y su perfil a su familia con un toque.'],
  'ld.band.cta':       ['Open emergency screener', 'Abrir evaluador de emergencia'],
  'ld.mi.k':           ['Our mission', 'Nuestra misión'],
  'ld.mi.t':           ['Built by students. <em>Free for everyone.</em>', 'Creado por estudiantes. <em>Gratis para todos.</em>'],
  'ld.founder':        ['Co-founder', 'Cofundador'],
  'ld.mission':        ['"Every minute a stroke goes untreated, 1.9 million neurons die. We built CerebroAegis so that a zip code — or a language, or a paycheck — never decides who survives one." — Ashrit, Aditya & Angad · 770-649-3107',
                        '"Cada minuto que un derrame no se trata, mueren 1.9 millones de neuronas. Creamos CerebroAegis para que un código postal — o un idioma, o un salario — nunca decida quién sobrevive." — Ashrit, Aditya y Angad · 770-649-3107'],
  'ld.foot.p':         ['A free nonprofit project, built with heart in Georgia. Not a medical device — a bridge to real care.',
                        'Un proyecto sin fines de lucro, hecho con el corazón en Georgia. No es un dispositivo médico — es un puente hacia la atención real.'],
  'ld.foot.em':        ['In an emergency, call 911 first', 'En una emergencia, llame primero al 911'],
  'ld.foot.product':   ['Product', 'Producto'],
  'ld.foot.open':      ['Open the app', 'Abrir la app'],
  'ld.foot.create':    ['Create account', 'Crear cuenta'],
  'ld.foot.signin':    ['Sign in', 'Iniciar sesión'],
  'ld.foot.learn':     ['Learn stroke signs', 'Señales de derrame'],
  'ld.foot.contact':   ['Contact', 'Contacto'],
  'ld.legal':          ['© 2026 CerebroAegis · Built by Ashrit Talluri, Aditya Mirchandani & Angad Singh. CerebroAegis is a screening aid and does not provide medical diagnoses.',
                        '© 2026 CerebroAegis · Creado por Ashrit Talluri, Aditya Mirchandani y Angad Singh. CerebroAegis es una ayuda de detección y no ofrece diagnósticos médicos.'],
  'ld.qr.t':           ['Try it on your phone', 'Pruébelo en su teléfono'],
  'ld.qr.s':           ['Point your camera at the code', 'Apunte su cámara al código'],

  /* face quality coaching */
  'face.hint.dark':    ['Too dark — face a window or lamp', 'Muy oscuro — mire hacia una ventana o lámpara'],
  'face.hint.close':   ['Come a little closer', 'Acérquese un poco más'],
  'face.hint.far':     ['Move back a little', 'Aléjese un poco'],

  /* arm countdown */
  'arm.secs':          ['s', 's'],

  /* speech playback */
  'sp.listen':         ['Play it back', 'Escuchar la grabación'],
  'sp.retry':          ['Record again', 'Grabar de nuevo'],

  /* results next-steps checklist */
  'res.next.t':        ['Do these now, in order', 'Haga esto ahora, en orden'],
  'res.next.1':        ['Call {num} — say "possible stroke" and your address', 'Llame al {num} — diga "posible derrame" y su dirección'],
  'res.next.2':        ['Unlock the front door for EMS', 'Abra la puerta para la ambulancia'],
  'res.next.3':        ['Sit or lie down — no food, drink, or medicine', 'Siéntese o recuéstese — sin comida, bebida ni medicinas'],
  'res.next.4':        ['Have the Medical ID ready to show', 'Tenga lista la identificación médica para mostrar'],

  /* attention alarm */
  'em.alarm.on':       ['Sound attention alarm', 'Activar alarma de atención'],
  'em.alarm.off':      ['Stop alarm', 'Detener alarma'],
  'em.alarm.s':        ['Loud siren + flashing screen to attract help if you are alone',
                        'Sirena fuerte + pantalla intermitente para atraer ayuda si está solo'],

  /* stroke quiz */
  'quiz.title':        ['Can you spot a stroke?', '¿Puede reconocer un derrame?'],
  'quiz.sub':          ['Three quick scenarios. Most people miss one.', 'Tres situaciones rápidas. La mayoría falla una.'],
  'quiz.start':        ['Take the 1-minute quiz', 'Hacer la prueba de 1 minuto'],
  'quiz.q1':           ['At lunch, your uncle\'s smile suddenly looks uneven and he drops his fork. He says he\'s "just tired." What do you do?',
                        'En el almuerzo, la sonrisa de su tío de repente se ve torcida y se le cae el tenedor. Dice que "solo está cansado". ¿Qué hace?'],
  'quiz.q1.a':         ['Let him nap and check on him later', 'Dejarlo dormir y revisarlo más tarde'],
  'quiz.q1.b':         ['Call 911 right away', 'Llamar al 911 de inmediato'],
  'quiz.q1.c':         ['Drive him to the doctor tomorrow', 'Llevarlo al médico mañana'],
  'quiz.q1.why':       ['A sudden uneven smile + weakness are classic stroke signs. "Wait and see" is how strokes become fatal — call 911 immediately.',
                        'Una sonrisa torcida repentina + debilidad son señales clásicas. "Esperar a ver" es como los derrames se vuelven fatales — llame al 911 de inmediato.'],
  'quiz.q2':           ['Your neighbor\'s arm went numb for 10 minutes yesterday, then got completely better. She feels fine now. That was probably…',
                        'A su vecina se le durmió el brazo por 10 minutos ayer, y luego se recuperó por completo. Se siente bien. Eso probablemente fue…'],
  'quiz.q2.a':         ['Nothing — it passed, so it\'s fine', 'Nada — ya pasó, está bien'],
  'quiz.q2.b':         ['A pinched nerve, probably', 'Un nervio pellizcado, seguramente'],
  'quiz.q2.c':         ['A possible TIA — she needs a doctor urgently', 'Un posible AIT — necesita un médico urgente'],
  'quiz.q2.why':       ['Symptoms that vanish are often a TIA — a warning stroke. About 1 in 5 people who have one get a full stroke within 90 days. Urgent care can prevent it.',
                        'Los síntomas que desaparecen suelen ser un AIT — un derrame de advertencia. 1 de cada 5 personas sufre un derrame completo en 90 días. La atención urgente puede prevenirlo.'],
  'quiz.q3':           ['Someone is slurring words. The hospital is 10 minutes away and your car is right there. Best move?',
                        'Alguien arrastra las palabras. El hospital está a 10 minutos y su carro está ahí mismo. ¿Qué es mejor?'],
  'quiz.q3.a':         ['Call 911 and wait for the ambulance', 'Llamar al 911 y esperar la ambulancia'],
  'quiz.q3.b':         ['Drive them yourself — it\'s faster', 'Llevarlo usted mismo — es más rápido'],
  'quiz.q3.c':         ['Have them drink water and rest first', 'Darle agua y que descanse primero'],
  'quiz.q3.why':       ['Paramedics start treatment on the way and alert the stroke team before arrival — ambulance patients are treated much faster than walk-ins.',
                        'Los paramédicos inician el tratamiento en el camino y avisan al equipo antes de llegar — quienes llegan en ambulancia reciben tratamiento mucho más rápido.'],
  'quiz.right':        ['Right ✓', 'Correcto ✓'],
  'quiz.wrong':        ['Not quite', 'No exactamente'],
  'quiz.next':         ['Next question', 'Siguiente pregunta'],
  'quiz.score':        ['You got {n} of 3', 'Acertó {n} de 3'],
  'quiz.perfect':      ['You could save a life. Share what you know.', 'Usted podría salvar una vida. Comparta lo que sabe.'],
  'quiz.retry':        ['Try again', 'Intentar de nuevo'],
  'quiz.done':         ['Done', 'Listo'],

  /* diary editing */
  'diary.sh.edit':     ['Edit episode', 'Editar episodio'],
  'diary.updated':     ['Episode updated', 'Episodio actualizado'],

  /* install */
  'inst.t':            ['Get it on your phone', 'Llévelo en su teléfono'],
  'inst.s':            ['Install CerebroAegis — it opens instantly, works offline, full screen.',
                        'Instale CerebroAegis — abre al instante, funciona sin internet, pantalla completa.'],
  'inst.btn':          ['Install app', 'Instalar la app'],
  'inst.ios':          ['On iPhone: tap Share, then "Add to Home Screen."', 'En iPhone: toque Compartir y luego "Agregar a inicio".'],

  /* landing: ticker + roadmap */
  'ld.mq.1':           ['Free for everyone', 'Gratis para todos'],
  'ld.mq.2':           ['Works with zero bars', 'Funciona sin señal'],
  'ld.mq.3':           ['English · Español · Français', 'English · Español · Français'],
  'ld.mq.4':           ['Full BE-FAST protocol', 'Protocolo BE-FAST completo'],
  'ld.mq.5':           ['No ads. No tracking. Ever.', 'Sin anuncios. Sin rastreo. Nunca.'],
  'ld.road.t':         ['Built in the open. <em>More on the way.</em>', 'Construido a la vista. <em>Viene más.</em>'],

  /* landing: BE-FAST strip */
  'ld.bf.k':           ['Why BE-FAST', 'Por qué BE-FAST'],
  'ld.bf.t':           ["Most apps stop at FAST. <em>Strokes don't.</em>", 'La mayoría se queda en FAST. <em>El derrame no.</em>'],
  'ld.bf.p':           ['Posterior strokes announce themselves through balance and vision — and classic F.A.S.T. misses them. CerebroAegis screens all six letters, each with a real sensor test and a caregiver fallback.',
                        'Los derrames posteriores se anuncian por el equilibrio y la visión — y el F.A.S.T. clásico los pasa por alto. CerebroAegis evalúa las seis letras, cada una con un sensor real y un modo observador.'],
  'ld.bf.b':           ['Balance', 'Equilibrio'],
  'ld.bf.b.s':         ['Accelerometer sway check', 'Balanceo por acelerómetro'],
  'ld.bf.e':           ['Eyes', 'Ojos'],
  'ld.bf.e.s':         ['Visual-field dot test', 'Prueba de campo visual'],
  'ld.bf.f':           ['Face', 'Cara'],
  'ld.bf.f.s':         ['478-landmark camera AI', 'IA de cámara con 478 puntos'],
  'ld.bf.a':           ['Arms', 'Brazos'],
  'ld.bf.a.s':         ['Gyroscope drift test', 'Deriva por giroscopio'],
  'ld.bf.s':           ['Speech', 'Habla'],
  'ld.bf.s.s':         ['Whisper AI + on-device DSP', 'Whisper AI + análisis local'],
  'ld.bf.t2':          ['Time', 'Tiempo'],
  'ld.bf.t2.s':        ['Live symptom clock vs the 4.5 h window', 'Reloj de síntomas vs la ventana de 4.5 h'],

  /* landing: screens strip + FAQ */
  'ld.shots.k':        ['Real screens', 'Pantallas reales'],
  'ld.shots.t':        ['See it <em>in action</em>', 'Véalo <em>en acción</em>'],
  'ld.shots.p':        ["Untouched screenshots, captured from the app you're about to open.",
                        'Capturas sin retoques, tomadas de la misma app que está por abrir.'],
  'ld.cap.results':    ['The verdict + symptom clock', 'El veredicto + reloj de síntomas'],
  'ld.cap.emergency':  ['One-touch 911 relay', 'Alerta 911 de un toque'],
  'ld.cap.eyes':       ['The eyes test', 'La prueba de ojos'],
  'ld.cap.bp':         ['BP log & trend', 'Registro de presión'],
  'ld.cap.board':      ['Tap-to-speak board', 'Tablero de tocar y hablar'],
  'ld.faq.k':          ['Questions', 'Preguntas'],
  'ld.faq.t':          ['Fair questions, straight answers', 'Preguntas justas, respuestas claras'],
  'ld.faq.q1':         ['Is this a medical device?', '¿Es un dispositivo médico?'],
  'ld.faq.a1':         ['No. CerebroAegis is a screening aid — it helps you notice danger signs fast and act. It cannot diagnose or rule out a stroke, and it never replaces 911 or a clinician.',
                        'No. CerebroAegis es una ayuda de detección — le ayuda a notar señales de peligro rápido y actuar. No puede diagnosticar ni descartar un derrame, y nunca reemplaza al 911 ni a un médico.'],
  'ld.faq.q2':         ['Does it really work without internet?', '¿De verdad funciona sin internet?'],
  'ld.faq.a2':         ['Yes. The full screener — including the on-device face model — installs to your phone and runs with zero bars. Online AI features simply switch on when a connection exists.',
                        'Sí. El evaluador completo — incluido el modelo facial — se instala en su teléfono y funciona sin señal. Las funciones de IA en línea se activan solo cuando hay conexión.'],
  'ld.faq.q3':         ['Where does my health data go?', '¿A dónde van mis datos de salud?'],
  'ld.faq.a3':         ['Nowhere, unless you choose. Screenings and your TIA diary live on your device. An optional free account backs up only your diary. No ads, no tracking, no selling data — ever. The one thing we count is a single anonymous number: how many screenings have been completed worldwide. Nothing about you or your results is in it.',
                        'A ningún lado, salvo que usted decida. Las evaluaciones y su diario viven en su dispositivo. Una cuenta gratuita opcional respalda solo su diario. Sin anuncios, sin rastreo, sin venta de datos — nunca. Lo único que contamos es un número anónimo: cuántas evaluaciones se han completado en el mundo. No incluye nada sobre usted ni sus resultados.'],
  'ld.faq.q4':         ['Who is this for?', '¿Para quién es?'],
  'ld.faq.a4':         ['Anyone — but especially communities far from stroke centers: rural families, elderly people living alone, caregivers, and Spanish-speaking households. Big buttons, voice guidance, two languages.',
                        'Para todos — pero especialmente comunidades lejos de centros de derrames: familias rurales, personas mayores que viven solas, cuidadores y hogares hispanohablantes. Botones grandes, guía por voz, dos idiomas.'],
  'ld.faq.q5':         ['What does it cost?', '¿Cuánto cuesta?'],
  'ld.faq.a5':         ['Nothing. CerebroAegis is a nonprofit project by three students who believe your zip code shouldn\'t decide whether you survive a stroke.',
                        'Nada. CerebroAegis es un proyecto sin fines de lucro de tres estudiantes que creen que su código postal no debe decidir si sobrevive a un derrame.'],
  'ld.faq.q6':         ['Why BE-FAST instead of FAST?', '¿Por qué BE-FAST y no FAST?'],
  'ld.faq.a6':         ['FAST covers Face, Arms, Speech, Time — but strokes in the back of the brain often start with sudden Balance loss or Eye/vision changes instead. BE-FAST adds those two letters. CerebroAegis gives each one a real sensor test: an accelerometer sway check and an on-screen visual-field check.',
                        'FAST cubre cara, brazos, habla y tiempo — pero los derrames en la parte posterior del cerebro suelen empezar con pérdida súbita de equilibrio o cambios de visión. BE-FAST agrega esas dos letras. CerebroAegis les da a cada una una prueba real: balanceo por acelerómetro y campo visual en pantalla.'],

  /* readiness */
  'ready.t':           ['Family readiness', 'Preparación familiar'],
  'ready.s':           ['Ready before it matters — every step makes an emergency calmer.',
                        'Prepárese antes de que importe — cada paso hace la emergencia más tranquila.'],
  'ready.done':        ['Your family is ready. Keep practicing monthly.', 'Su familia está lista. Siga practicando cada mes.'],
  'ready.next':        ['Next step:', 'Siguiente paso:'],
  'ready.i.contact':   ['Add an emergency contact', 'Agregue un contacto de emergencia'],
  'ready.i.medid':     ['Fill in your medical info', 'Complete su información médica'],
  'ready.i.risk':      ['Set your name in the profile', 'Ponga su nombre en el perfil'],
  'ready.i.screen':    ['Run your first screening', 'Haga su primera evaluación'],
  'ready.i.practice':  ['Do a practice drill', 'Haga un simulacro de práctica'],
  'ready.i.quiz':      ['Pass the stroke-signs quiz', 'Apruebe la prueba de señales'],
  'ready.remind':      ['Monthly practice reminder', 'Recordatorio mensual de práctica'],
  'ready.remind.done': ['Monthly reminder downloaded — open it to add to your calendar', 'Recordatorio mensual descargado — ábralo para agregarlo'],
  'cal.practice.t':    ['CerebroAegis practice drill — 2 minutes with the family', 'Simulacro CerebroAegis — 2 minutos en familia'],
  'cal.practice.d':    ['Run a practice screening together so everyone knows the app before a real emergency.',
                        'Hagan un simulacro juntos para que todos conozcan la app antes de una emergencia real.'],

  /* fridge card */
  'fridge.t':          ['The fridge card', 'La tarjeta del refrigerador'],
  'fridge.s':          ['A big-letter BE-FAST sheet with your family plan — print it, stick it on the fridge.',
                        'Una hoja BE-FAST en letras grandes con su plan familiar — imprímala y péguela en el refrigerador.'],
  'fridge.btn':        ['Download fridge card (PDF)', 'Descargar tarjeta (PDF)'],
  'fridge.done':       ['Fridge card downloaded — print it big', 'Tarjeta descargada — imprímala en grande'],

  /* voice logging */
  'voice.btn':         ['Describe it out loud — AI fills the form', 'Descríbalo en voz alta — la IA llena el formulario'],
  'voice.rec':         ['Listening… tap to finish', 'Escuchando… toque para terminar'],
  'voice.working':     ['Understanding what you said…', 'Entendiendo lo que dijo…'],
  'voice.done':        ['Form filled from your words — please check it', 'Formulario llenado con sus palabras — revíselo'],
  'voice.fail':        ["Couldn't understand — please fill it by hand", 'No se entendió — llénelo a mano'],

  /* results → care loop */
  'res.pdf':           ['Download results PDF', 'Descargar PDF de resultados'],
  'res.pdf.done':      ['Results PDF downloaded', 'PDF de resultados descargado'],
  'res.sms':           ['Text the result to family', 'Enviar el resultado a la familia'],
  'res.sms.body.clear':['{name} ran a CerebroAegis stroke screen: no BE-FAST signs right now ({summary}). Staying alert.',
                        '{name} hizo una evaluación CerebroAegis: sin señales BE-FAST por ahora ({summary}). Seguimos atentos.'],
  'res.sms.body.bad':  ['{name} ran a CerebroAegis stroke screen: CONCERNING result ({summary}). Please call or come now.',
                        '{name} hizo una evaluación CerebroAegis: resultado PREOCUPANTE ({summary}). Llame o venga ahora.'],
  'res.cal':           ['Add "see a doctor" reminder', 'Agregar recordatorio "ver al médico"'],
  'res.cal.done':      ['Reminder file downloaded — open it to add to your calendar', 'Recordatorio descargado — ábralo para agregarlo a su calendario'],
  'cal.title':         ['Doctor visit — recent stroke warning signs', 'Visita médica — señales recientes de derrame'],
  'cal.desc':          ['CerebroAegis screening or TIA diary flagged warning signs. Bring the PDF report and Medical ID from the app. If symptoms return, call 911.',
                        'CerebroAegis detectó señales de advertencia. Lleve el informe PDF y la identificación médica de la app. Si los síntomas regresan, llame al 911.'],

  /* risk profile */
  'risk.t':            ['My stroke risk factors', 'Mis factores de riesgo'],
  'risk.s':            ['These add context to your results, your PDFs, and the AI summaries. Tap all that apply.',
                        'Estos dan contexto a sus resultados, sus PDF y los resúmenes de IA. Marque los que apliquen.'],
  'risk.age':          ['Age 60+', '60+ años'],
  'risk.bp':           ['High blood pressure', 'Presión alta'],
  'risk.diabetes':     ['Diabetes', 'Diabetes'],
  'risk.prior':        ['Prior stroke or TIA', 'Derrame o AIT previo'],
  'risk.smoke':        ['Smoker', 'Fumador(a)'],
  'risk.afib':         ['AFib / irregular heartbeat', 'Fibrilación / latido irregular'],
  'risk.none':         ['No risk factors selected', 'Sin factores seleccionados'],
  'risk.n':            ['{n} risk factors on file', '{n} factores de riesgo registrados'],

  /* landing reviews */
  'ld.rev.k':          ['Voices', 'Voces'],
  'ld.rev.t':          ['What people are <em>saying</em>', 'Lo que la gente <em>dice</em>'],
  'ld.rev.empty':      ['CerebroAegis is brand new — be one of its first voices. Tried it? Tell us what it meant to you.',
                        'CerebroAegis es nuevo — sea una de sus primeras voces. ¿Lo probó? Cuéntenos qué significó para usted.'],
  'ld.rev.cta':        ['Share your experience', 'Comparta su experiencia'],
  'ld.rev.name':       ['Name (optional)', 'Nombre (opcional)'],
  'ld.rev.loc':        ['City (optional)', 'Ciudad (opcional)'],
  'ld.rev.text':       ['Your experience', 'Su experiencia'],
  'ld.rev.text.ph':    ['What happened when you used it?', '¿Qué pasó cuando lo usó?'],
  'ld.rev.send':       ['Send review', 'Enviar reseña'],
  'ld.rev.thanks':     ['Thank you! Reviews appear after a quick human check.', '¡Gracias! Las reseñas aparecen tras una revisión humana.'],
  'ld.rev.err':        ['Please write at least a sentence.', 'Escriba al menos una oración.'],
  'ld.rev.anon':       ['A community member', 'Miembro de la comunidad'],

  /* auth page */
  'au.brand.t.a':      ['Your diary, ', 'Su diario, '],
  'au.brand.t.b':      ['backed up.', 'respaldado.'],
  'au.brand.t.c':      [' Your screening, free for everyone.', ' Su evaluación, gratis para todos.'],
  'au.brand.p':        ['A free account keeps your TIA episode history safe if you lose your phone — and nothing else. No spam, no data selling, ever.',
                        'Una cuenta gratuita protege su historial de episodios de AIT si pierde su teléfono — y nada más. Sin spam ni venta de datos, nunca.'],
  'au.point1':         ['TIA diary securely backed up', 'Diario de AIT respaldado con seguridad'],
  'au.point2':         ['Works across your devices', 'Funciona en todos sus dispositivos'],
  'au.point3':         ['Screening never requires sign-in', 'La evaluación nunca requiere sesión'],
  'au.tab.in':         ['Sign in', 'Iniciar sesión'],
  'au.tab.up':         ['Create account', 'Crear cuenta'],
  'au.t.in':           ['Welcome back', 'Bienvenido de nuevo'],
  'au.t.up':           ['Create your free account', 'Cree su cuenta gratuita'],
  'au.s.in':           ['Sign in to sync your TIA diary.', 'Inicie sesión para sincronizar su diario de AIT.'],
  'au.s.up':           ['One minute, completely free. Only used to back up your diary.',
                        'Un minuto, totalmente gratis. Solo para respaldar su diario.'],
  'au.name':           ['Full name', 'Nombre completo'],
  'au.name.ph':        ['Maria Lopez', 'María López'],
  'au.email':          ['Email', 'Correo electrónico'],
  'au.pass':           ['Password', 'Contraseña'],
  'au.pass.hint':      ['At least 8 characters', 'Mínimo 8 caracteres'],
  'au.go.in':          ['Sign in', 'Iniciar sesión'],
  'au.go.up':          ['Create account', 'Crear cuenta'],
  'au.alt.in':         ["Don't have an account?", '¿No tiene cuenta?'],
  'au.alt.up':         ['Already have an account?', '¿Ya tiene cuenta?'],
  'au.alt.in.a':       ['Create one free', 'Cree una gratis'],
  'au.alt.up.a':       ['Sign in', 'Inicie sesión'],
  'au.skip':           ['Continue without an account → open the app', 'Continuar sin cuenta → abrir la app'],
  'au.note':           ['Accounts only back up your TIA diary. Emergency screening is always available without one.',
                        'Las cuentas solo respaldan su diario de AIT. La evaluación de emergencia siempre está disponible sin cuenta.'],
  'au.back':           ['← Back to home', '← Volver al inicio'],
  'au.err.email':      ['Enter a valid email address.', 'Ingrese un correo válido.'],
  'au.err.pass':       ['Password must be at least 8 characters.', 'La contraseña debe tener al menos 8 caracteres.'],
  'au.err.name':       ['Enter your name.', 'Ingrese su nombre.'],
  'au.err.net':        ['Could not reach the server. Check your connection.', 'No se pudo conectar al servidor. Revise su conexión.'],

  /* account card in app settings */
  'acct.title':        ['Account & diary backup', 'Cuenta y respaldo del diario'],
  'acct.sub.out':      ['Optional — back up your TIA diary to the cloud and restore it on any device.',
                        'Opcional — respalde su diario de AIT en la nube y recupérelo en cualquier dispositivo.'],
  'acct.signin':       ['Sign in / Create account', 'Iniciar sesión / Crear cuenta'],
  'acct.signedin':     ['Signed in as', 'Sesión iniciada como'],
  'acct.backup':       ['Back up diary now', 'Respaldar diario ahora'],
  'acct.lastsync':     ['Last backup:', 'Último respaldo:'],
  'acct.never':        ['never', 'nunca'],
  'acct.synced':       ['Diary backed up ✓', 'Diario respaldado ✓'],
  'acct.syncfail':     ['Backup failed — try again when online', 'Falló el respaldo — intente cuando esté en línea'],
  'acct.restored':     ['{n} episodes restored from backup', '{n} episodios restaurados del respaldo'],
  'acct.signout':      ['Sign out', 'Cerrar sesión'],

  /* desktop rail */
  'rail.tag':          ['Stroke care that reaches everyone.', 'Atención del derrame que llega a todos.'],
  'rail.sub':          ['A free 2-minute F.A.S.T. screening, one-touch emergency relay, and TIA diary — built for communities the healthcare system misses. Works offline. English & Español.',
                        'Una evaluación F.A.S.T. gratuita de 2 minutos, alerta de emergencia de un toque y diario de AIT — para las comunidades que el sistema de salud olvida. Funciona sin internet. English y Español.'],
  'rail.f1':           ['On-device face, arm & speech analysis', 'Análisis de cara, brazos y habla en el dispositivo'],
  'rail.f2':           ['GPS emergency SMS in one tap', 'SMS de emergencia con GPS en un toque'],
  'rail.f3':           ['Clinician-ready PDF reports', 'Informes PDF listos para el médico'],
  'rail.foot':         ['Not a medical device — in an emergency call 911', 'No es un dispositivo médico — en una emergencia llame al 911'],
  'rail.qr.t':         ['Continue on your phone', 'Continúe en su teléfono'],
  'rail.qr.s':         ['Scan with your camera — same Wi-Fi', 'Escanee con su cámara — misma red Wi-Fi'],

  /* tabs */
  'tab.home':          ['Home', 'Inicio'],
  'tab.diary':         ['Diary', 'Diario'],
  'tab.learn':         ['Learn', 'Aprender'],
  'tab.settings':      ['Settings', 'Ajustes'],

  /* onboarding */
  'ob.1.t':            ['This app checks for signs of a stroke', 'Esta app busca señales de un derrame cerebral'],
  'ob.1.s':            ['The full BE-FAST protocol — face, arms, speech, balance, eyes — guided by voice, in your language. A few minutes, every test skippable.',
                        'El protocolo BE-FAST completo — cara, brazos, habla, equilibrio, ojos — guiado por voz, en su idioma. Unos minutos, toda prueba se puede omitir.'],
  'ob.2.t':            ['Built to be trusted', 'Hecho para ganar su confianza'],
  'ob.2.a':            ['Works with no internet — even in dead zones', 'Funciona sin internet — incluso sin señal'],
  'ob.2.b':            ['Your health data stays on this device', 'Sus datos de salud se quedan en este dispositivo'],
  'ob.2.c':            ['Free to use. No ads, ever.', 'Gratis. Sin anuncios, nunca.'],
  'ob.next':           ['Next', 'Siguiente'],

  /* practice mode */
  'scr.practice':      ["Practice drill — results won't be saved", 'Simulacro de práctica — no se guardará'],
  'res.practice':      ['PRACTICE DRILL', 'SIMULACRO'],

  /* appearance */
  'set.appearance':    ['Appearance', 'Apariencia'],
  'set.appearance.s':  ['Light is easiest to read outdoors', 'El modo claro se lee mejor al aire libre'],
  'theme.light':       ['Light', 'Claro'],
  'theme.auto':        ['Auto', 'Auto'],
  'theme.dark':        ['Dark', 'Oscuro'],

  /* data portability */
  'set.data':          ['Your data', 'Sus datos'],
  'set.data.s':        ['Everything lives on this device. Take it with you anytime.',
                        'Todo vive en este dispositivo. Lléveselo cuando quiera.'],
  'set.export':        ['Download backup file', 'Descargar copia de seguridad'],
  'set.import':        ['Restore from backup', 'Restaurar una copia'],
  'set.exported':      ['Backup downloaded', 'Copia descargada'],
  'set.imported':      ['Backup restored', 'Copia restaurada'],
  'set.importErr':     ['That file is not a CerebroAegis backup', 'Ese archivo no es una copia de CerebroAegis'],

  /* first-run modal */
  'dm.title':          ['Before you begin', 'Antes de comenzar'],
  'dm.body':           ['CerebroAegis is a free screening aid built to help you act fast — it is not a medical device and cannot diagnose or rule out a stroke. Results never replace emergency services or a clinician. If you or someone near you may be having a stroke, call 911 first. Your data stays on this device unless you choose to share it.',
                        'CerebroAegis es una ayuda gratuita de detección creada para ayudarle a actuar rápido — no es un dispositivo médico y no puede diagnosticar ni descartar un derrame. Los resultados nunca reemplazan a los servicios de emergencia ni a un médico. Si usted o alguien cerca puede estar sufriendo un derrame, llame primero al 911. Sus datos permanecen en este dispositivo salvo que decida compartirlos.'],
  'dm.accept':         ['I understand', 'Entiendo'],

  /* BE-FAST: balance test */
  'scr.step.balance':  ['Balance', 'Equilibrio'],
  'scr.step.eyes':     ['Eyes', 'Ojos'],
  'scr.skiptest':      ['Skip this test', 'Omitir esta prueba'],
  'bal.intro.title':   ['Balance check', 'Prueba de equilibrio'],
  'bal.intro.body':    ['Stand near a wall or sturdy chair. Hold the phone flat against your chest, feet together, and stand as still as you can for 10 seconds. The motion sensor measures sway.',
                        'Párese cerca de una pared o silla firme. Sostenga el teléfono plano contra su pecho, junte los pies y quédese lo más quieto posible por 10 segundos. El sensor mide el balanceo.'],
  'bal.start':         ['Start balance check', 'Iniciar prueba de equilibrio'],
  'bal.cant':          ["Suddenly too dizzy / can't stand — mark it", 'Mareo súbito / no puede pararse — márquelo'],
  'bal.noSensor':      ['No sensors? Observe instead', '¿Sin sensores? Observe en su lugar'],
  'bal.get':           ['Phone against your chest — hold still', 'Teléfono contra el pecho — quédese quieto'],
  'bal.hold':          ['Feet together, stand tall, stay still…', 'Pies juntos, erguido, sin moverse…'],
  'bal.done':          ['Balance check complete ✓', 'Prueba de equilibrio completa ✓'],
  'bal.err':           ['Motion sensors are not available on this device. Use observer mode.',
                        'Este dispositivo no tiene sensores de movimiento. Use el modo observador.'],
  'bal.obs.q':         ['Ask them to stand with feet together and arms crossed for 10 seconds — stay close. Do they sway heavily, grab for support, or lean to one side?',
                        'Pídale que se pare con los pies juntos y brazos cruzados por 10 segundos — quédese cerca. ¿Se balancea mucho, se agarra de algo o se inclina a un lado?'],

  /* BE-FAST: eyes test */
  'eye.intro.body':    ["Hold the phone at arm's length. Keep your eyes ON the center cross — when a dot flashes anywhere, tap the screen right away.",
                        'Sostenga el teléfono con el brazo estirado. Mantenga la vista EN la cruz del centro — cuando un punto aparezca, toque la pantalla de inmediato.'],
  'eye.start':         ['Start eyes check', 'Iniciar prueba de ojos'],
  'eye.noScreen':      ["Can't tap? Answer instead", '¿No puede tocar? Responda en su lugar'],
  'eye.fixate':        ['Eyes on the cross. Tap when a dot appears.', 'Vista en la cruz. Toque cuando aparezca un punto.'],
  'eye.done':          ['Eyes check complete ✓', 'Prueba de ojos completa ✓'],
  'eye.dv.q':          ['All dots seen ✓ — one last check: any sudden double vision, blur, or lost patch of vision right now?',
                        'Todos los puntos vistos ✓ — una última pregunta: ¿visión doble, borrosa o pérdida súbita de visión ahora mismo?'],
  'eye.obs.q':         ['Ask them: "Cover one eye. Can you see my hand on this side? And this side?" Any sudden vision loss, double vision, or a blind side?',
                        'Pregúntele: "Tape un ojo. ¿Ve mi mano de este lado? ¿Y de este?" ¿Hay pérdida súbita de visión, visión doble o un lado ciego?'],

  /* results: new lines */
  'res.line.balance':  ['Balance', 'Equilibrio'],
  'res.line.eyes':     ['Vision fields', 'Campos visuales'],
  'res.d.sway':        ['sway', 'balanceo'],
  'res.d.missed':      ['{n} missed', '{n} sin ver'],
  'res.d.allseen':     ['all dots seen', 'todos los puntos vistos'],

  /* symptom clock */
  'clock.t':           ['Symptom clock', 'Reloj de síntomas'],
  'clock.elapsed':     ['since last seen well (est.)', 'desde la última vez bien (est.)'],
  'clock.inwin':       ['inside 4.5 h window', 'dentro de la ventana de 4.5 h'],
  'clock.outwin':      ['4.5 h window passed — go anyway', 'ventana de 4.5 h pasada — vaya igual'],
  'clock.unknown':     ['Onset unknown — tell EMS "woke up with it"', 'Inicio desconocido — diga a la ambulancia "despertó así"'],

  /* emergency additions */
  'em.board':          ['Tap-to-speak', 'Tocar y hablar'],
  'em.wallet':         ['Wallet card', 'Tarjeta de billetera'],
  'wallet.working':    ['Building your wallet card…', 'Creando su tarjeta…'],
  'wallet.done':       ['Wallet card downloaded — print it and cut it out.', 'Tarjeta descargada — imprímala y recórtela.'],
  'em.er':             ['Nearest emergency room (map)', 'Sala de emergencias más cercana (mapa)'],
  'em.er.s':           ['For planning only — an ambulance is faster and starts treatment on the way.',
                        'Solo como referencia — la ambulancia es más rápida e inicia el tratamiento en el camino.'],

  /* guest screening */
  'scr.guest':         ["Guest screening — keep it off this phone's history", 'Evaluación de invitado — no guardar en este teléfono'],
  'scr.guest.note':    ['Guest screening — nothing was saved to this phone', 'Evaluación de invitado — no se guardó nada en este teléfono'],

  /* home tile */
  'home.f.board':      ['Tap-to-Speak', 'Tocar y hablar'],
  'home.f.board.s':    ["When words won't come out, the phone speaks", 'Cuando las palabras no salen, el teléfono habla'],

  /* blood pressure log */
  'bp.t':              ['Blood pressure log', 'Registro de presión arterial'],
  'bp.s':              ['High blood pressure is the #1 controllable stroke risk. Log readings from any cuff.',
                        'La presión alta es el riesgo controlable #1. Registre lecturas de cualquier tensiómetro.'],
  'bp.add':            ['Log a reading', 'Registrar una lectura'],
  'bp.sh.title':       ['Log blood pressure', 'Registrar presión arterial'],
  'bp.sh.sub':         ['Numbers from any home cuff or pharmacy machine.', 'Números de cualquier tensiómetro casero o de farmacia.'],
  'bp.sys':            ['Systolic', 'Sistólica'],
  'bp.dia':            ['Diastolic', 'Diastólica'],
  'bp.pulse':          ['Pulse', 'Pulso'],
  'bp.opt':            ['optional', 'opcional'],
  'bp.save':           ['Save reading', 'Guardar lectura'],
  'bp.saved':          ['Reading saved', 'Lectura guardada'],
  'bp.deleted':        ['Reading deleted', 'Lectura eliminada'],
  'bp.invalid':        ['Check the numbers — systolic must be higher than diastolic', 'Revise los números — la sistólica debe ser mayor que la diastólica'],
  'bp.crisis.t':       ['Hypertensive crisis reading (180/120+)', 'Lectura de crisis hipertensiva (180/120+)'],
  'bp.crisis.s':       ['Rest 5 minutes and re-check. Still that high WITH any symptom (chest pain, weakness, numbness, vision or speech trouble)? Call 911 now. No symptoms? Contact your clinician right away.',
                        'Descanse 5 minutos y vuelva a medir. ¿Sigue así de alta CON algún síntoma (dolor de pecho, debilidad, entumecimiento, problemas de visión o habla)? Llame al 911 ya. ¿Sin síntomas? Contacte a su médico de inmediato.'],
  'bp.cat.normal':     ['Normal', 'Normal'],
  'bp.cat.elevated':   ['Elevated', 'Elevada'],
  'bp.cat.high1':      ['High — Stage 1', 'Alta — Etapa 1'],
  'bp.cat.high2':      ['High — Stage 2', 'Alta — Etapa 2'],
  'bp.cat.crisis':     ['CRISIS — act now', 'CRISIS — actúe ya'],
  'bp.chart.aria':     ['Blood pressure trend, {n} readings', 'Tendencia de presión, {n} lecturas'],
  'bp.ai':             ['What does Claude see in my trend?', '¿Qué ve Claude en mi tendencia?'],

  /* ask Claude */
  'ask.tag':           ['Ask Claude about stroke', 'Pregúntele a Claude sobre el derrame'],
  'ask.s':             ['Plain-language answers about warning signs, prevention, and what to expect. Education only — never a diagnosis.',
                        'Respuestas claras sobre señales, prevención y qué esperar. Solo educación — nunca un diagnóstico.'],
  'ask.q1':            ['What does a TIA feel like?', '¿Cómo se siente un AIT?'],
  'ask.q2':            ['Why is high blood pressure dangerous?', '¿Por qué es peligrosa la presión alta?'],
  'ask.q3':            ['What happens in the ER after a stroke?', '¿Qué pasa en emergencias tras un derrame?'],
  'ask.ph':            ['Type a stroke question…', 'Escriba una pregunta sobre el derrame…'],
  'ask.note':          ['If anything is happening right now, skip the questions — call 911.',
                        'Si algo está pasando ahora mismo, olvide las preguntas — llame al 911.'],

  /* prevention plan */
  'prev.t':            ['My prevention plan', 'Mi plan de prevención'],
  'prev.s':            ['A one-page plan built from your risk factors and BP log — bring it to any clinic.',
                        'Un plan de una página según sus factores de riesgo y su presión — llévelo a cualquier clínica.'],
  'prev.btn':          ['Build my plan (PDF)', 'Crear mi plan (PDF)'],
  'prev.done':         ['Prevention plan downloaded', 'Plan de prevención descargado'],

  /* tap-to-speak board */
  'board.title':       ['Tap a tile — the phone says it', 'Toque un botón — el teléfono lo dice'],
  'board.sub':         ['For when words won\'t come out. Big text + loud voice.', 'Para cuando las palabras no salen. Texto grande + voz fuerte.'],
  'board.back':        ['← Back to the board', '← Volver al tablero'],
  'board.card.t':      ['Tap-to-speak board', 'Tablero de tocar y hablar'],
  'board.card.s':      ['Strokes can take speech first. Twelve giant tiles say the essentials out loud — practice with family.',
                        'El derrame puede llevarse el habla primero. Doce botones gigantes dicen lo esencial en voz alta — practique en familia.'],
  'board.card.btn':    ['Open the board', 'Abrir el tablero'],
  'board.p.stroke':    ['I may be having a STROKE', 'Puedo estar teniendo un DERRAME'],
  'board.p.call911':   ['CALL 911', 'LLAME AL 911'],
  'board.p.understand':['I understand you', 'Le entiendo'],
  'board.p.cantspeak': ["I can't speak, but I can hear", 'No puedo hablar, pero escucho'],
  'board.p.family':    ['Call my family', 'Llame a mi familia'],
  'board.p.family.named':['Call {name} — in my phone', 'Llame a {name} — está en mi teléfono'],
  'board.p.pain':      ['I am in pain', 'Tengo dolor'],
  'board.p.dizzy':     ['I feel dizzy', 'Estoy mareado'],
  'board.p.help':      ['I need help', 'Necesito ayuda'],
  'board.p.yes':       ['YES', 'SÍ'],
  'board.p.no':        ['NO', 'NO'],
  'board.p.meds':      ['My medication list is in this app', 'Mi lista de medicinas está en esta app'],
  'board.p.thanks':    ['Thank you', 'Gracias'],

  /* 911 script card */
  'script.t':          ['Say this to 911', 'Diga esto al 911'],
  'script.l1':         ['"I think someone is having a stroke."', '"Creo que alguien está teniendo un derrame cerebral."'],
  'script.loc':        ['"My location is {loc}."', '"Mi ubicación es {loc}."'],
  'script.screen':     ['"A screening app shows: {summary}."', '"Una app de detección muestra: {summary}."'],
  'script.tlkw':       ['"Last seen well: {tlkw}."', '"Última vez visto bien: {tlkw}."'],
  'script.door':       ['"The front door will be unlocked."', '"La puerta estará abierta."'],

  /* read results aloud */
  'res.speak':         ['Read results aloud', 'Leer resultados en voz alta'],

  /* wake-up stroke */
  'wake.t':            ['Woke up with symptoms?', '¿Despertó con síntomas?'],
  'wake.s':            ['Tell the ER team "possible wake-up stroke" and the time they went to bed feeling normal. Advanced imaging can still open treatment options — don\'t assume the window is closed.',
                        'Diga al equipo de emergencias "posible derrame del despertar" y la hora en que se acostó sintiéndose bien. Las imágenes avanzadas aún pueden abrir opciones de tratamiento — no asuma que la ventana se cerró.'],

  /* community screening mode */
  'comm.t':            ['Community screening mode', 'Modo de evaluación comunitaria'],
  'comm.s':            ["For health fairs & clinics: screen person after person, nothing saved to this phone's history",
                        'Para ferias de salud y clínicas: evalúe persona tras persona sin guardar nada en este teléfono'],
  'comm.next':         ['Screen the next person', 'Evaluar a la siguiente persona'],
  'comm.csv':          ['Export anonymous tally (CSV)', 'Exportar conteo anónimo (CSV)'],
  'comm.csv.none':     ['No community screenings tallied yet', 'Aún no hay evaluaciones comunitarias'],
  'comm.csv.done':     ['Anonymous tally downloaded', 'Conteo anónimo descargado'],
  'comm.tally':        ['{n} anonymous screenings tallied on this device', '{n} evaluaciones anónimas contadas en este dispositivo'],
  'comm.on':           ['Community mode ON — screenings are tallied anonymously, not saved', 'Modo comunitario ACTIVADO — las evaluaciones se cuentan de forma anónima'],
  'comm.off':          ['Community mode off — screenings save to this phone again', 'Modo comunitario apagado — las evaluaciones se guardan de nuevo'],

  /* medication reminder */
  'med.remind':        ['Daily medication reminder (.ics)', 'Recordatorio diario de medicinas (.ics)'],
  'med.remind.s':      ['Missed blood thinners are how AFib turns into a stroke. One tap adds a daily 9 AM reminder to any calendar.',
                        'Saltarse los anticoagulantes es como la fibrilación se vuelve derrame. Un toque agrega un recordatorio diario a las 9 AM.'],
  'med.remind.none':   ['Add your medications above first', 'Primero escriba sus medicamentos arriba'],
  'med.remind.done':   ['Daily reminder downloaded — open it to add to your calendar', 'Recordatorio diario descargado — ábralo para agregarlo'],
  'cal.med.t':         ['Take medications — CerebroAegis', 'Tomar medicamentos — CerebroAegis'],
  'cal.med.d':         ['Daily medication reminder: {meds}. Consistency prevents strokes.',
                        'Recordatorio diario de medicamentos: {meds}. La constancia previene derrames.'],

  /* roadmap / coming soon */
  'road.t':            ['Coming next', 'Próximamente'],
  'road.s':            ['Built in the open — here is what we are working toward.', 'Construido a la vista — esto es lo que viene.'],
  'road.watch':        ['Apple Watch & Wear OS companion', 'Compañero para Apple Watch y Wear OS'],
  'road.watch.s':      ['Wrist-based screening prompts and fall-linked checks', 'Avisos de evaluación en la muñeca y chequeos tras caídas'],
  'road.langs':        ['More languages', 'Más idiomas'],
  'road.langs.s':      ['Vietnamese, Korean & Haitian Creole, with native-speaker review', 'Vietnamita, coreano y criollo haitiano, con revisión de hablantes nativos'],
  'road.clinic':       ['Clinic dashboard', 'Panel para clínicas'],
  'road.clinic.s':     ['Aggregate community-screening insights for free clinics', 'Datos agregados de evaluaciones para clínicas gratuitas'],
  'road.soon':         ['Coming soon', 'Próximamente'],

  /* protect-a-parent guided setup */
  'fam.t':             ['Protect a parent', 'Proteja a un padre o madre'],
  'fam.s':             ["The 5-minute setup for someone you love — most people do it on their parent's phone during a Sunday call.",
                        'La preparación de 5 minutos para alguien que ama — la mayoría lo hace en el teléfono de su padre o madre durante una llamada.'],
  'fam.open':          ['Start the 5-minute family setup', 'Iniciar la preparación familiar de 5 minutos'],
  'fam.step1.t':       ["Put it on their phone", 'Póngalo en su teléfono'],
  'fam.step1.s':       ['Open this site on their phone and Add to Home Screen — it works offline from then on.',
                        'Abra este sitio en su teléfono y agréguelo a la pantalla de inicio — funcionará sin internet desde entonces.'],
  'fam.step2.t':       ['Add the family as contacts', 'Agregue a la familia como contactos'],
  'fam.step2.s':       ['So one tap can text everyone their GPS location in an emergency.',
                        'Para que un toque envíe su ubicación GPS a todos en una emergencia.'],
  'fam.step3.t':       ['Fill in their Medical ID', 'Complete su identificación médica'],
  'fam.step3.s':       ['Conditions, medications, allergies — the card EMS asks for first.',
                        'Condiciones, medicamentos, alergias — la tarjeta que los paramédicos piden primero.'],
  'fam.step4.t':       ['Print the fridge card', 'Imprima la tarjeta del refrigerador'],
  'fam.step4.s':       ['Big-letter warning signs + your family plan, on the fridge where everyone looks.',
                        'Señales de alerta en letras grandes + su plan familiar, en el refrigerador donde todos miran.'],
  'fam.step5.t':       ['Do one practice drill together', 'Hagan un simulacro juntos'],
  'fam.step5.s':       ["Run the check once in practice mode so it isn't scary the day it matters.",
                        'Hagan la prueba una vez en modo práctica para que no asuste el día que importe.'],
  'fam.go':            ['Do this step', 'Hacer este paso'],
  'fam.done':          ['All 5 done — they are protected. Repeat the drill monthly.',
                        'Los 5 pasos listos — está protegido. Repitan el simulacro cada mes.'],
  'fam.progress':      ['{n} of 5 done', '{n} de 5 listos'],

  /* zero-context helpers */
  'home.whatis':       ['New here? See how it works (30 seconds)', '¿Primera vez? Vea cómo funciona (30 segundos)'],
  'scr.intro.hint':    ['Two quick questions first — then the tests begin.', 'Primero dos preguntas rápidas — luego empiezan las pruebas.'],
  'tour.close':        ['Got it', 'Entendido'],

  /* misc */
  'common.yes':        ['Yes', 'Sí'],
  'common.no':         ['No', 'No'],
  'common.unsure':     ['Not sure', 'No sé'],
  'common.cancel':     ['Cancel', 'Cancelar'],
  'toast.offline':     ['CerebroAegis is now available offline', 'CerebroAegis ya funciona sin internet'],
  'ai.fail':           ['AI summary unavailable right now', 'Resumen de IA no disponible por ahora'],
};

/* speech phrases (clinical-style reading sentences) */
export const PHRASES = {
  en: [
    'The sky is blue in Boston.',
    "You can't teach an old dog new tricks.",
    'Near the table in the dining room.',
    'They heard him speak on the radio last night.',
    'The early bird catches the worm.',
    'I got home from work early today.',
  ],
  es: [
    'El cielo es azul en Boston.',
    'Perro viejo no aprende trucos nuevos.',
    'Cerca de la mesa del comedor.',
    'Lo escucharon hablar por la radio anoche.',
    'Al que madruga, Dios lo ayuda.',
    'Hoy llegué temprano del trabajo.',
  ],
  fr: [
    'Le ciel est bleu à Boston.',
    'On n\'apprend pas de nouveaux tours à un vieux singe.',
    'Près de la table de la salle à manger.',
    'Ils l\'ont entendu parler à la radio hier soir.',
    'Le monde appartient à ceux qui se lèvent tôt.',
    'Je suis rentré tôt du travail aujourd\'hui.',
  ],
};

/* voice-cue strings for speechSynthesis */
export const VOICE = {
  en: {
    armLeft: 'Left arm. Place the phone flat on your open palm, stretch your arm out, and close your eyes.',
    armRight: 'Now the right arm. Phone flat on your palm, arm out, eyes closed.',
    armHold: 'Hold steady.',
    armDone: 'Done. You can relax.',
    smile: 'Now smile big. Show your teeth.',
    relax: 'Relax your face and look at the camera.',
    balStart: 'Hold the phone against your chest, feet together, and stand as still as you can.',
    balDone: 'Balance check done. You can relax.',
    countdown: (n) => String(n),
  },
  es: {
    armLeft: 'Brazo izquierdo. Ponga el teléfono plano en su palma abierta, estire el brazo y cierre los ojos.',
    armRight: 'Ahora el brazo derecho. Teléfono en la palma, brazo estirado, ojos cerrados.',
    armHold: 'Manténgalo firme.',
    armDone: 'Listo. Puede relajarse.',
    smile: 'Ahora sonría grande. Muestre los dientes.',
    relax: 'Relaje la cara y mire a la cámara.',
    balStart: 'Sostenga el teléfono contra su pecho, junte los pies y quédese lo más quieto posible.',
    balDone: 'Prueba de equilibrio lista. Puede relajarse.',
    countdown: (n) => String(n),
  },
  fr: {
    armLeft: 'Bras gauche. Posez le téléphone à plat sur votre paume ouverte, tendez le bras et fermez les yeux.',
    armRight: 'Maintenant le bras droit. Téléphone sur la paume, bras tendu, yeux fermés.',
    armHold: 'Ne bougez plus.',
    armDone: 'Terminé. Vous pouvez vous détendre.',
    smile: 'Maintenant, souriez largement. Montrez les dents.',
    relax: 'Détendez votre visage et regardez la caméra.',
    balStart: 'Tenez le téléphone contre votre poitrine, pieds joints, et restez aussi immobile que possible.',
    balDone: 'Test d\'équilibre terminé. Vous pouvez vous détendre.',
    countdown: (n) => String(n),
  },
};

let lang = 'en';
const KNOWN = LANGS.map((l) => l.code);

export function initLang(saved) {
  if (KNOWN.includes(saved)) { lang = saved; }
  else {
    const nav = (navigator.language || 'en').toLowerCase().slice(0, 2);
    lang = KNOWN.includes(nav) ? nav : 'en';
  }
  document.documentElement.lang = lang;
  return lang;
}

export function getLang() { return lang; }

export function setLang(l) {
  lang = KNOWN.includes(l) ? l : 'en';
  document.documentElement.lang = lang;
  applyI18n();
  return lang;
}

/* BCP-47 locale for dates/numbers + speechSynthesis voice tag */
const LOCALES = { en: 'en-US', es: 'es-US', fr: 'fr-FR' };
export function locale() { return LOCALES[lang] || 'en-US'; }

export function t(key, vars) {
  const row = STRINGS[key];
  let s;
  if (lang === 'en') s = row ? row[0] : key;
  else if (lang === 'es') s = row ? row[1] : key;
  else s = (OVERLAYS[lang] && OVERLAYS[lang][key]) ?? (row ? row[0] : key);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

/* Fixed-language lookup (EN/ES pairs only) — used by the PDF builders so a
   clinician-facing document is always one consistent language even when the
   UI runs in an overlay language. */
export function tIn(code, key, vars) {
  const row = STRINGS[key];
  let s = row ? row[code === 'es' ? 1 : 0] : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

/* Re-translate every tagged node in the DOM */
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val.includes('\n')) { el.innerHTML = val.split('\n').join('<br>'); }
    else el.textContent = val;
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.getAttribute('data-i18n-html'));
  });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.placeholder = t(el.getAttribute('data-i18n-ph'));
  });
}
