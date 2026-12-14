/* Orientador local. Las respuestas y los destinos pertenecen al kit. */
(function () {
  "use strict";
  const fichas = [
    ["Horas de sol de hoy", "#provincia", "Elige la provincia en «Mi zona» para consultar los horarios de su capital.", "cuanta luz queda|cuanta luz nos queda|cuando anochece|a que hora anochece|puesta de sol|cuando sale el sol|sale el sol|se pone el sol|horas de sol|amanecer|atardecer"],
    ["Primeras acciones", "kit/primeras-acciones.html", "La ficha ordena los pasos por tiempo, desde ahora hasta las primeras 24 horas.", "por donde empiezo|que hago ahora|primeros pasos|primeras acciones"],
    ["Apagón", "kit/guias/urbana.html#apagon", "Abre la ficha de apagón para consultar los primeros pasos y cómo organizarte en casa.", "apagon|apagones|sin luz|no tengo luz|se ha ido la luz|sin electricidad|corte de luz|sin corriente"],
    ["Corte de agua", "kit/guias/urbana.html#corte-agua", "Consulta cómo organizar el agua disponible mientras dura el corte.", "corte de agua|sin agua|no sale agua|no tengo agua|grifo"],
    ["Agua para beber", "kit/guias/agua.html#beber", "La guía distingue el agua para beber de la que puedes destinar a otros usos.", "agua|beber|potable|potabilizar|hervir"],
    ["Calcular la reserva de agua", "kit/guias/urbana.html#reserva-agua", "Indica cuántas personas hay en casa para calcular la reserva de tres días.", "reserva de agua|calcular el agua|cuanta agua necesito en casa|cuanta agua guardar|cuanta agua almacenar|cuantos litros de agua preparo|agua para tres dias|agua para 72 horas"],
    ["Agua con posible contaminación química", "kit/guias/agua.html#quimica", "Consulta la ficha específica de contaminación química o por combustible.", "agua contaminada|gasolina|combustible|contaminacion quimica"],
    ["Comida y nevera", "kit/guias/urbana.html#alimentos", "La ficha explica cómo gestionar los alimentos si deja de funcionar el frigorífico.", "comida|nevera|alimentos|congelador|frigorifico"],
    ["Sin teléfono ni internet", "kit/guias/urbana.html#sin-comunicaciones", "Consulta las alternativas de comunicación que recoge la guía.", "sin cobertura|sin internet|sin telefono|no tengo cobertura|no tengo internet"],
    ["Radio por provincia", "kit/radio.html#escucha", "Elige tu provincia para ver las emisoras y sus frecuencias.", "radio|emisora|emisoras|frecuencia|frecuencias|fm|sintonizar"],
    ["Walkies familiares", "kit/radio.html#pmr446", "La ficha incluye una plantilla para acordar canales y horas de escucha.", "walkie|walkies|pmr|pmr446|canal de reserva"],
    ["Alerta en el móvil", "kit/radio.html#es-alert", "Abre la explicación del aviso ES-Alert y de cómo leer sus instrucciones.", "alerta|alertas|es alert|aviso en el movil"],
    ["Lluvia e inundación", "kit/guias/urbana.html#inundacion", "Consulta la ficha del kit sobre lluvia fuerte e inundaciones.", "inundacion|inundaciones|riada|dana|lluvia fuerte"],
    ["Evacuación", "kit/guias/urbana.html#evacuacion", "La ficha reúne los preparativos para una orden de evacuación.", "evacuar|evacuacion|desalojar|desalojo"],
    ["Mapa sin conexión", "kit/mapas.html", "Abre el visor y elige mapas/espana/espana.pmtiles en el paso 1. También puedes buscar una localidad sin abrir el archivo.", "mapa|mapas|pmtiles|coordenadas|ruta|rutas|calle|calles|farmacia|farmacias|hospital|hospitales"],
    ["Mis marcas y rutas", "kit/mapas.html#mis-rutas", "Aquí puedes exportar las marcas y rutas guardadas o importar un archivo GPX o GeoJSON.", "gpx|geojson|exportar ruta|exportar una ruta|exportar mi ruta|exportar rutas|importar ruta|importar una ruta|importar rutas|exportar marcas|exportar una marca|compartir una ruta|compartir una marca|importar marcas|pasar una ruta|llevar una ruta"],
    ["Lista de la mochila", "#h-kit", "Activa «Solo pendientes» para revisar lo que falta.", "mochila|lista de materiales|kit de emergencia|kit de 72 horas|que llevar|que me falta|que nos falta|que falta por preparar|que queda por preparar|lista de pendientes|que tengo preparado|que tenemos preparado|que he preparado|que hemos preparado|que he marcado|que llevo ya|articulos preparados"],
    ["Plan familiar", "#plan", "Aquí puedes anotar puntos de encuentro, horarios y un contacto fuera de la zona.", "plan familiar|mi plan|familia|contacto|separado|separados|punto de encuentro"],
    ["Fichas en papel", "#fichas", "Elige una de las tres fichas A4. Cada una tiene una versión PDF lista para imprimir.", "imprimir|impresora|papel|pdf|ficha|fichas"],
    ["Botiquín", "kit/guias/urbana.html#botiquin", "Abre la lista de material del botiquín para preparar el tuyo.", "botiquin|vendas|gasas"],
    ["Antes de salir al campo", "kit/guias/aire-libre.html#antes", "Abre la lista de preparativos para una salida.", "antes de salir al campo|antes de salir al monte|preparar una excursion|preparar una salida al campo|voy de excursion|voy de senderismo"],
    ["Orientación en el campo", "kit/guias/aire-libre.html#orientacion", "Consulta la ficha de orientación sin GPS.", "brujula|orientacion|sin gps|me he perdido en el monte|me he perdido en el campo"],
    ["Abrigo y refugio", "kit/guias/aire-libre.html#abrigo", "Consulta la ficha de abrigo y refugio al aire libre.", "abrigo|refugio|resguardarme|protegerme del frio|buscar cobijo"],
    ["Hacerte ver y pedir ayuda", "kit/guias/aire-libre.html#senalizacion", "Abre la ficha de señalización al aire libre.", "hacerme ver|hacernos ver|senalizacion en el monte|pedir ayuda en el monte|pedir ayuda en el campo|silbato"],
    ["Agua y comida para una salida", "kit/guias/aire-libre.html#agua-comida", "Consulta la ficha de provisiones para una excursión.", "provisiones para una excursion|agua y comida para una salida|agua para una excursion|comida para una excursion"],
    ["Barrancos y riadas", "kit/guias/aire-libre.html#barrancos", "Abre la ficha sobre barrancos y crecidas.", "barranco|barrancos|riada en un barranco|crecida en un barranco"],
    ["112 y emergencias", "kit/radio.html#emergencias", "El panel indica que ante peligro para la vida llames al 112 desde un lugar seguro.", "112|ambulancia|emergencia medica|no respira|peligro para la vida"]
  ];
  const pregunta = document.getElementById("pregunta-kit");
  const respuesta = document.getElementById("respuesta-kit");
  let consultabaRadio = false;
  let ultimaSintonia = null;
  let recursoPendiente = "";
  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim();
  }
  function enlace(titulo, url, detalle, destino = respuesta) {
    const parrafo = document.createElement("p");
    const a = document.createElement("a");
    a.href = url;
    a.textContent = titulo;
    parrafo.append(a, " · " + detalle);
    destino.appendChild(parrafo);
    return parrafo;
  }
  function actualizarResumenMochila() {
    const resumen = document.getElementById("respuesta-mochila");
    if (!resumen) return;
    const cajas = Array.from(document.querySelectorAll("#kit-lista input"));
    const preparados = resumen.dataset.mostrar === "preparados";
    const seleccion = cajas.filter(c => c.checked === preparados);
    const desplegado = resumen.querySelector("details")?.open || false;
    const teniaFoco = resumen.querySelector("summary") === document.activeElement;
    resumen.replaceChildren();
    if (preparados && !seleccion.length) {
      resumen.textContent = "Todavía no has marcado ningún artículo como preparado.";
      return;
    }
    if (!seleccion.length) {
      resumen.textContent = "Has marcado los " + cajas.length + " artículos como preparados.";
      return;
    }
    resumen.append((preparados ? "Marcados como preparados: " : "Por preparar según tus marcas: ") + seleccion.length + " de " + cajas.length + ".");
    function listaDeArticulos(articulos) {
      const lista = document.createElement("ul");
      articulos.forEach(c => {
        const li = document.createElement("li");
        li.textContent = c.labels[0].textContent.trim();
        lista.appendChild(li);
      });
      return lista;
    }
    resumen.appendChild(listaDeArticulos(preparados ? seleccion : seleccion.slice(0, 3)));
    if (!preparados && seleccion.length > 3) {
      const resto = document.createElement("details");
      const control = document.createElement("summary");
      const cantidad = seleccion.length - 3;
      control.textContent = cantidad === 1 ? "Ver un pendiente más" : "Ver " + cantidad + " pendientes más";
      resto.open = desplegado;
      resto.append(control, listaDeArticulos(seleccion.slice(3)));
      resumen.appendChild(resto);
      if (teniaFoco) control.focus();
    }
  }
  document.getElementById("kit-lista").addEventListener("change", actualizarResumenMochila);
  function actualizarPendientesPlan() {
    const resumen = document.getElementById("respuesta-plan");
    if (!resumen) return;
    const campos = Array.from(document.querySelectorAll("#plan-editor label input"));
    const pendientes = campos.filter(campo => !campo.value.trim());
    const clave = pendientes.map(campo => campo.id).join(" ");
    if (resumen.dataset.campos === clave) return;
    resumen.dataset.campos = clave;
    resumen.replaceChildren();
    if (pendientes.length) {
      resumen.append("Campos sin rellenar en tu plan: " + pendientes.length + " de " + campos.length + ".");
      const lista = document.createElement("ul");
      pendientes.forEach(campo => {
        const item = document.createElement("li");
        const acceso = document.createElement("a");
        acceso.href = "#" + campo.id;
        acceso.textContent = campo.labels[0].textContent.trim();
        item.appendChild(acceso);
        lista.appendChild(item);
      });
      resumen.appendChild(lista);
    } else {
      enlace("Revisar mi plan", "#plan", "Los " + campos.length + " campos tienen texto. Comprueba que los datos siguen al día.", resumen);
    }
  }
  function actualizarRespuestaPlan() {
    actualizarPendientesPlan();
    respuesta.querySelectorAll("[data-campo-plan]").forEach(salida => {
      const valor = document.getElementById(salida.dataset.campoPlan).value.trim();
      const detalle = valor || "Sin anotar en el plan.";
      if (salida.textContent !== detalle) salida.textContent = detalle;
    });
    const texto = document.getElementById("respuesta-emisora");
    if (!texto) return;
    const guardada = document.getElementById("p-emisora").value.trim();
    const detalle = guardada || "Todavía no has anotado qué emisora recibes en casa.";
    if (texto.textContent !== detalle) texto.textContent = detalle;
    document.getElementById("buscar-emisora").hidden = Boolean(guardada);
  }
  document.getElementById("plan-editor").addEventListener("input", actualizarRespuestaPlan);
  document.getElementById("p-borrar").addEventListener("click", actualizarRespuestaPlan);
  window.addEventListener("storage", function (evento) {
    if (evento.key === null || evento.key === "kit.kit72" || evento.key.startsWith("kit.kit72.")) actualizarResumenMochila();
    if (evento.key === null || evento.key === "kit.plan" || evento.key.startsWith("kit.plan.")) actualizarRespuestaPlan();
  });
  function listar(fichas, destino) {
    const lista = document.createElement("ul");
    fichas.forEach(([titulo, url]) => {
      const item = document.createElement("li");
      const acceso = document.createElement("a");
      acceso.href = url;
      acceso.textContent = titulo;
      item.appendChild(acceso);
      lista.appendChild(item);
    });
    destino.appendChild(lista);
  }
  function ofrecerConsultas(destino, consultas) {
    consultas.forEach(texto => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = texto;
      destino.append(boton, " ");
    });
  }
  function mostrarEjemplos() {
    enlace("Ver las guías", "kit/guias.html", "También puedes elegir una consulta o escribir la tuya.");
    ofrecerConsultas(respuesta, ["Consultar emisoras", "Necesito una farmacia", "Mi plan familiar", "Imprimir mi plan"]);
    const temasDisponibles = document.createElement("details");
    const encabezado = document.createElement("summary");
    encabezado.textContent = "Ver todos los temas (" + fichas.length + ")";
    temasDisponibles.appendChild(encabezado);
    listar(fichas, temasDisponibles);
    respuesta.appendChild(temasDisponibles);
  }
  const clavesDeTemas = fichas.flatMap(ficha => ficha[3].split("|"));
  const temas = [...new Set(clavesDeTemas)].filter(clave => /^[a-z]{5,}$/.test(clave));
  function errataSimple(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
    if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const busquedaGuiasDisponible = Array.isArray(window.KIT_INDICE_GUIAS) &&
    window.KIT_INDICE_GUIAS.length > 0 && typeof window.buscarFichasLocales === "function";
  function buscarEnGuias(consulta) {
    if (!busquedaGuiasDisponible) return false;
    const fichasEncontradas = window.buscarFichasLocales(consulta);
    if (fichasEncontradas.length) {
      const total = fichasEncontradas.length;
      respuesta.append(total === 1 ? "Una ficha coincide con tu consulta." : total + " fichas coinciden con tu consulta.");
      listar(fichasEncontradas.slice(0, 5), respuesta);
      if (total > 5) {
        const resto = document.createElement("details");
        const resumen = document.createElement("summary");
        resumen.textContent = total === 6 ? "Ver una ficha más" : "Ver " + (total - 5) + " fichas más";
        resto.appendChild(resumen);
        listar(fichasEncontradas.slice(5), resto);
        respuesta.appendChild(resto);
      }
      return true;
    }
    return false;
  }
  function consultar() {
    document.getElementById("nueva-consulta").hidden = false;
    const texto = " " + normalizar(pregunta.value) + " ";
    if (/^(cancelar|cancela|olvidalo|dejalo|otra consulta|nueva consulta|cambiar de tema)$/.test(texto.trim())) {
      document.getElementById("consulta-kit").reset();
      respuesta.textContent = "Consulta cerrada. Puedes escribir otra pregunta.";
      return;
    }
    const contiene = frase => texto.includes(" " + frase + " ");
    const lugarSolo = texto.trim().replace(/^(?:y )?(?:en |para |de )?/, "");
    const provincias = window.KIT_PROVINCIAS || [];
    const miZona = contiene("mi provincia") || contiene("mi zona");
    const seleccionZona = document.getElementById("provincia").value;
    const provinciaDelPanel = miZona && seleccionZona !== "" ? provincias[seleccionZona] : null;
    function nombres(p) {
      return (p.p + "/" + p.cap).split("/").map(n => normalizar(n.replace(/^(.+) \((.+)\)$/, "$2 $1")));
    }
    const continuacion = consultabaRadio && provincias.find(p => nombres(p).includes(lugarSolo));
    const anteriorFM = /^(?:otra frecuencia|otra emisora)$/.test(texto.trim()) ? ultimaSintonia : null;
    ultimaSintonia = null;
    const resultados = fichas.map(([titulo, url, detalle, claves]) => {
      const aciertos = claves.split("|").filter(contiene);
      if ((continuacion || (consultabaRadio && /^(mi provincia|mi zona)$/.test(lugarSolo))) && url === "kit/radio.html#escucha") aciertos.push("radio");
      const peso = aciertos.reduce((max, frase) => Math.max(max, frase.split(" ").length), 0);
      return { titulo, url, detalle, peso, cantidad: aciertos.length };
    }).filter(r => r.peso).sort((a, b) =>
      Number(b.url.endsWith("#emergencias")) - Number(a.url.endsWith("#emergencias")) ||
      b.peso - a.peso || b.cantidad - a.cantidad);
    respuesta.replaceChildren();
    consultabaRadio = resultados[0]?.url === "kit/radio.html#escucha";
    const recurso = texto.trim().match(/\b(farmacias?|hospital(?:es)?|centros? de salud|clinicas?|tiendas? de alimentacion|supermercados?|gasolineras?|ayuntamientos?)(?: (?:en|cerca de) (.+)| (?:cercanas?|cercanos?|cerca de mi))?$/);
    const anterior = recursoPendiente;
    recursoPendiente = "";
    const enGuias = texto.trim().match(/^busca(?:r)? en (?:las )?(?:guias|fichas)(?: (.+))?$/);
    if (enGuias && !resultados.some(r => r.url.endsWith("#emergencias"))) {
      consultabaRadio = false;
      if (!busquedaGuiasDisponible) {
        enlace("Abrir las guías por tema", "kit/guias.html",
          "La búsqueda por palabras no se ha cargado en esta copia. Puedes elegir una ficha del listado.");
        return;
      }
      if (!enGuias[1]) {
        enlace("Buscar en las fichas", "kit/guias.html#filtro",
          "Escribe una palabra, por ejemplo «linternas», para ver las fichas que la mencionan.");
        return;
      }
      if (!buscarEnGuias(enGuias[1])) {
        respuesta.append("No se encontraron esos términos en las fichas. ");
        mostrarEjemplos();
      }
      return;
    }
    const consultaPlan = texto.trim().replace(/ por favor$/, "");
    if (/^(?:mi |nuestro |el )?plan(?: familiar)?$/.test(consultaPlan) && !document.getElementById("plan-editor").hidden) {
      enlace("Abrir mi plan familiar", "#plan", "Puedes completar los datos o consultar lo que ya has anotado.");
      ofrecerConsultas(respuesta, ["¿Dónde quedamos?", "¿Quién es nuestro contacto fuera de la zona?",
        "¿Qué canal hemos acordado?", "¿A qué hora escuchamos la radio?", "¿Quién necesita apoyo?",
        "¿Qué encargos tenemos antes de salir?", "¿Qué falta en mi plan?", "Imprimir mi plan"]);
      return;
    }
    const camposPlan = [
      [/^(?:quien necesita apoyo|quien acompana a quien|que apoyos hemos anotado)(?: en (?:mi|el) plan)?$/, ["p-apoyo"]],
      [/^(?:que encargos tenemos antes de salir|encargos antes de salir|quien se encarga de que)(?: en (?:mi|el) plan)?$/, ["p-encargos"]],
      [/^(?:donde quedamos|donde nos (?:encontramos|reunimos)|(?:cual es|donde esta) (?:el|mi|nuestro) punto de encuentro|(?:mis|nuestros) puntos de encuentro)(?: (?:del plan|si nos separamos))?$/, ["p-punto1", "p-punto2"]],
      [/^(?:(?:quien|cual) es (?:el|mi|nuestro) contacto fuera de la zona|(?:mi|nuestro) contacto fuera de la zona|a quien llamamos (?:fuera de la zona|segun el plan))$/, ["p-contacto"]],
      [/^(?:a que hora (?:escuchamos la radio|encendemos los walkies)|(?:nuestro horario|mis horas|horas) de escucha)(?: del plan)?$/, ["p-horas"]],
      [/^(?:que canal (?:hemos acordado|usamos en los walkies)|(?:mi|nuestro) canal de walkie)(?: del plan)?$/, ["p-canal"]]
    ].find(([patron]) => patron.test(consultaPlan));
    if (camposPlan && !document.getElementById("plan-editor").hidden) {
      camposPlan[1].forEach(id => {
        const campo = document.getElementById(id);
        const fila = enlace(campo.labels[0].textContent.trim(), "#" + id, "");
        const salida = document.createElement("span");
        salida.dataset.campoPlan = id;
        fila.appendChild(salida);
      });
      actualizarRespuestaPlan();
      return;
    }
    const preguntaSintonia = ["emisora", "frecuencia"].some(contiene) &&
      ["guarde", "anote", "guardada", "anotada", "mi plan", "tenemos en casa"].some(contiene);
    if (preguntaSintonia && !resultados.some(r => r.url === "#fichas" || r.url.endsWith("#emergencias")) && !document.getElementById("plan-editor").hidden) {
      const parrafo = enlace("Emisora de mi plan", "#p-emisora", "");
      const emisora = document.createElement("span");
      emisora.id = "respuesta-emisora";
      parrafo.appendChild(emisora);
      const consultarFM = document.createElement("button");
      consultarFM.type = "button";
      consultarFM.id = "buscar-emisora";
      consultarFM.textContent = "Radio en mi provincia";
      respuesta.appendChild(consultarFM);
      actualizarRespuestaPlan();
      return;
    }
    const preguntaFuente = /\b(de donde (salen|vienen|proceden)|procedencia|de que fecha|fecha (del mapa|de los datos|de las emisoras)|fuentes? (del kit|del mapa|de los datos|de las guias|de las frecuencias|de las emisoras))\b/.test(texto);
    const temaDocumentado = ["kit", "datos", "guias", "mapa", "mapas", "callejero", "radio", "emisoras", "frecuencias", "rne", "fm"].some(contiene);
    if (((preguntaFuente && temaDocumentado) || texto.trim() === "fuentes") && !resultados.some(r => r.url.endsWith("#emergencias"))) {
      consultabaRadio = false;
      if (["mapa", "mapas", "callejero"].some(contiene)) {
        enlace("Fuentes y fecha del mapa", "kit/fuentes.html#datos-mapa", "Consulta la edición del mapa, el origen del índice de búsqueda y sus licencias.");
      } else if (["radio", "emisoras", "frecuencias", "rne", "fm"].some(contiene)) {
        enlace("Fuentes y fechas de las emisoras", "kit/fuentes.html#datos-radio", "Consulta los listados de radio y sus fechas en la tabla de fuentes.");
      } else {
        enlace("Fuentes del kit", "kit/fuentes.html#fuentes-contenido", "La tabla identifica cada documento, su fecha y las fichas que lo utilizan.");
      }
      return;
    }
    const entrada = pregunta.value.trim().replace(/−/g, "-");
    const parPegado = /^[+\-\d.,;\s]+$/.test(entrada) && /\d[,;\s]+[+-]?\d/.test(entrada);
    if (contiene("coordenadas") || parPegado) {
      const numeros = entrada.replace(/^.*?\bcoordenadas\s*:?\s*/i, "").replace(/[?!]$/, "");
      const comaAmbigua = /^[+-]?\d+,\d+$/.test(numeros);
      const par = numeros.match(/^([+-]?\d+(?:[.,]\d+)?)(?:\s*;\s*|\s+)([+-]?\d+(?:[.,]\d+)?)$/) ||
        (!comaAmbigua && numeros.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/));
      const emergencia = resultados.some(r => r.url.endsWith("#emergencias"));
      const soloPar = parPegado || /^coordenadas\s*[:\d+-]/i.test(entrada);
      if (par && (!emergencia || (soloPar && Math.abs(Number(par[1].replace(",", "."))) <= 90))) {
        const lat = Number(par[1].replace(",", "."));
        const lon = Number(par[2].replace(",", "."));
        if (!window.kitGeo.dentroDelVisor(lon, lat)) {
          respuesta.textContent = window.kitGeo.dentroDelVisor(lat, lon)
            ? "El punto queda fuera del visor. ¿Has escrito primero la longitud? Comprueba el orden y vuelve a introducir la latitud seguida de la longitud."
            : "El punto queda fuera de los límites del visor. Revisa las coordenadas y sus signos.";
          pregunta.focus();
          pregunta.select();
          return;
        }
        enlace("Revisar coordenadas en el visor", "kit/mapas.html#lat=" + encodeURIComponent(par[1]) + "&lon=" + encodeURIComponent(par[2]),
          "Latitud " + par[1] + ", longitud " + par[2] + ". Comprueba ambos valores y pulsa «Ir a las coordenadas».");
        return;
      }
      if (!emergencia && !contiene("busca") && !contiene("calle") && !contiene("de")) {
        enlace("Introducir coordenadas", "kit/mapas.html#ir-lat", "Escribe la latitud y la longitud en grados decimales en el paso 5.");
        return;
      }
    }
    const guardado = pregunta.value.trim().match(/^(?:busca(?:r)?|encuentra|localiza)\s+mi\s+(ruta|marca)\s+(.+)$/i);
    if (guardado && !resultados.some(r => r.url.endsWith("#emergencias"))) {
      const tipo = guardado[1].toLowerCase();
      const nombre = guardado[2].trim();
      enlace("Buscar en mis marcas y rutas", "kit/mapas.html#guardado=" + encodeURIComponent(nombre) + "&tipo=" + tipo,
        "Abre las coincidencias de «" + nombre + "» guardadas en este navegador.");
      return;
    }
    if (/^(?:hola|ayuda|ejemplos|que puedes hacer|que sabes hacer|como funciona|como se usa|que puedo preguntar)$/.test(texto.trim())) {
      mostrarEjemplos();
      return;
    }
    if (resultados.some(r => r.url === "#fichas") && !resultados[0].url.endsWith("#emergencias")) {
      if (contiene("imprimir") && !contiene("plan") &&
          ["mochila", "lista pendiente", "los pendientes", "lo que falta"].some(contiene)) {
        enlace("Imprimir lo que falta en la mochila", "#imprimir-mochila", "Pulsa «Imprimir lo que falta» para obtener la lista de artículos pendientes.");
        return;
      }
      const numero = texto.match(/\bficha (?:numero )?([123])\b/);
      let ficha = numero ? Number(numero[1]) : 0;
      if (!ficha) {
        if (contiene("mapa") || contiene("mapas")) ficha = 2;
        else if (contiene("plan") || contiene("familiar") || contiene("contactos")) ficha = 3;
        else if (contiene("24 horas") || contiene("primeras acciones")) ficha = 1;
      }
      if (ficha) {
        consultabaRadio = false;
        if (ficha === 2) enlace("Imprimir el mapa de mi zona", "kit/mapas.html",
          "Abre el mapa, centra la vista en tu localidad y pulsa «Imprimir vista».");
        if (ficha === 3 && contiene("mi plan")) enlace("Imprimir mi plan con mis datos", "#imprimir-plan",
          "Usa el botón del plan para incluir los campos que has rellenado y la lista pendiente.");
        const pdf = document.querySelector('#fichas a[href^="imprimir/ficha-' + ficha + '-"][href$=".pdf"]');
        const titulos = ["", "Primeras 24 horas", "Mapa de ejemplo de Gandia", "Plan familiar para rellenar a mano"];
        if (pdf) {
          enlace(titulos[ficha] + " (PDF)", pdf.getAttribute("href"), "Abre la ficha A4 para consultarla o imprimirla.");
          return;
        }
      }
    }
    if (contiene("plan") && /\b(falta|faltan|pendiente|pendientes|revisar|revisa|vacio|vacios|completo)\b/.test(texto) &&
        !resultados.some(r => r.url.endsWith("#emergencias")) && !document.getElementById("plan-editor").hidden) {
      const resumen = document.createElement("div");
      resumen.id = "respuesta-plan";
      respuesta.appendChild(resumen);
      actualizarPendientesPlan();
      return;
    }
    if (/^(?:(?:como|quiero) )?(?:busco|buscar|busca|encontrar|encuentra) (?:una |la )?(?:calle|direccion)(?: en el mapa)?$/.test(texto.trim())) {
      const form = document.createElement("form");
      function campo(nombre, ejemplo) {
        const label = document.createElement("label");
        label.className = "campo";
        const input = document.createElement("input");
        input.required = true;
        input.maxLength = 100;
        input.placeholder = ejemplo;
        label.append(nombre, input);
        form.appendChild(label);
        return input;
      }
      const calle = campo("Nombre de la calle", "Major");
      const localidad = campo("Localidad", "Gandia");
      const buscar = document.createElement("button");
      buscar.type = "submit";
      buscar.textContent = "Buscar en el callejero";
      form.appendChild(buscar);
      form.addEventListener("submit", function (evento) {
        evento.preventDefault();
        for (const campo of [calle, localidad]) {
          if (!campo.value.trim()) {
            campo.value = "";
            campo.reportValidity();
            return;
          }
        }
        location.href = "kit/mapas.html#buscar=" + encodeURIComponent(calle.value.trim() + ", " + localidad.value.trim());
      });
      respuesta.appendChild(form);
      calle.focus();
      return;
    }
    const seguir = anterior && !recurso && !resultados.length && lugarSolo && !/^(?:busca|buscar|mapa)\b/.test(lugarSolo);
    if ((recurso || seguir) && (!resultados.length || resultados[0].url === "kit/mapas.html")) {
      const nombre = recurso ? recurso[1] : anterior;
      const localidad = recurso ? recurso[2] : lugarSolo;
      const referenciaLocal = /^(?:mi|aqui|mi (?:zona|provincia|localidad|pueblo|ciudad|ubicacion)|donde estoy)$/.test(localidad || "");
      if (!localidad || referenciaLocal) {
        recursoPendiente = nombre;
        respuesta.textContent = "¿En qué localidad quieres buscar? Escribe su nombre, por ejemplo «Gandia».";
        const zona = seleccionZona !== "" && provincias[seleccionZona];
        if (referenciaLocal && zona) {
          respuesta.append(" Para consultar la capital de la provincia guardada, elige ");
          ofrecerConsultas(respuesta, [nombre + " en " + zona.cap.split("/")[0].trim()]);
        }
        pregunta.focus();
        pregunta.select();
        return;
      }
      const categoria = nombre.replace(/^hospitales$/, "hospital").replace(/^centros de salud$/, "centro de salud")
        .replace(/^tiendas? de alimentacion$/, "tienda de alimentación").replace(/s$/, "");
      const consulta = categoria + ", " + localidad;
      const tipo = { "centro de salud": "salud", clinica: "salud", supermercado: "alimentacion", "tienda de alimentación": "alimentacion" }[categoria] || categoria;
      enlace("Ver " + nombre + " en la zona de " + localidad, "kit/mapas.html#buscar=" + encodeURIComponent(consulta) + "&tipo=" + tipo,
        "Consulta los puntos del mapa local. El índice carece de información en tiempo real sobre apertura o disponibilidad.");
      return;
    }
    const lugar = pregunta.value.trim().match(/^[¿¡]?(?:busca(?:r)?\s+(?:en el mapa\s+)?|mapa de\s+)(.+?)[?!.]*$/i);
    if (lugar && (!resultados.length || resultados[0].url === "kit/mapas.html")) {
      const nombre = lugar[1].trim();
      enlace("Buscar «" + nombre + "» en el mapa", "kit/mapas.html#buscar=" + encodeURIComponent(nombre),
        "Abre los resultados del índice local. Para una calle, escribe el nombre seguido de una coma y la localidad.");
      return;
    }
    if (!resultados.length) {
      if (buscarEnGuias(texto.trim())) return;
      const palabra = texto.trim().replace(/ /g, "");
      const posibles = /^[a-z]{4,24}$/.test(palabra) ? temas.filter(tema => errataSimple(palabra, tema)) : [];
      if (posibles.length === 1) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = posibles[0];
        respuesta.append("¿Querías consultar este tema? ", boton);
        return;
      }
      mostrarEjemplos();
      return;
    }
    resultados.slice(0, 3).forEach(r => {
      if (r.url.endsWith("#mis-rutas")) {
        if (contiene("importar") || contiene("cargar") || contiene("abrir")) {
          enlace("Importar marcas y rutas", "kit/mapas.html#importar", "Elige tu archivo GPX o GeoJSON en el paso 3. El visor indica cuántas marcas y rutas ha añadido.");
        } else if (contiene("exportar") || contiene("descargar") || contiene("compartir") || contiene("pasar") || contiene("llevar")) {
          const json = contiene("geojson");
          if (contiene("una ruta") || contiene("mi ruta") || contiene("una marca") || contiene("mi marca")) {
            const formato = json ? "GeoJSON" : "GPX";
            enlace("Elegir qué guardar en " + formato, r.url, "Pulsa «Guardar " + formato + "» junto al nombre de la ruta o marca que quieres compartir.");
            return;
          }
          enlace("Exportar " + (json ? "GeoJSON" : "GPX"), "kit/mapas.html#b-" + (json ? "geojson" : "gpx"),
            "Pulsa el botón para descargar todas las marcas y rutas guardadas. Lleva el archivo al otro equipo para importarlo.");
        } else enlace(r.titulo, r.url, r.detalle);
        return;
      }
      if (r.url === "#provincia") {
        const consultaLugar = texto.trim().replace(/ por favor$/, "").replace(/\bpor la manana\b/g, "")
          .replace(/\b(?:para )?(?:hoy|pasado manana|manana)(?: por la manana)?\b/g, "").replace(/\s+/g, " ").trim();
        const destino = consultaLugar.match(/\b(?:en|para) (.+)$/);
        const zonaPedida = destino ? destino[1] : "";
        const dia = contiene("pasado manana") ? 2 : /\bmanana\b/.test(texto.replace(/\bla manana\b/g, "")) ? 1 : 0;
        let provincia;
        if (zonaPedida && !["mi zona", "mi provincia"].includes(zonaPedida)) {
          provincia = provincias.find(p => nombres(p).includes(zonaPedida) || normalizar(p.p) === zonaPedida);
          if (!provincia) {
            enlace("Consultar horarios en " + zonaPedida, "kit/mapas.html#buscar=" + encodeURIComponent(zonaPedida) + "&sol=" + dia,
              "Abre las coincidencias del índice local. Cada lugar muestra sus coordenadas y sus horas aproximadas de sol.");
            return;
          }
        } else {
          provincia = provincias.find(p => nombres(p).some(contiene) || contiene(normalizar(p.p))) || provincias[seleccionZona];
        }
        const sol = provincia && window.kitSolProvincia?.(provincia, new Date(), dia);
        const titulo = dia ? "Horas de sol de " + (dia === 1 ? "mañana" : "pasado mañana") : r.titulo;
        enlace(titulo, r.url, sol ? provincia.cap + (sol.fecha ? ", " + sol.fecha : "") +
          " (hora local aproximada, según la fecha del equipo). Sale a las " +
          sol.salida + " y se pone a las " + sol.puesta + "." + (sol.luz ? " " + sol.luz : "") : r.detalle);
        return;
      }
      if (r.url === "#h-kit") {
        const preparados = ["que tengo preparado", "que tenemos preparado", "que he preparado", "que hemos preparado",
          "que he marcado", "que llevo ya", "articulos preparados", "ya tengo en la mochila"].some(contiene) &&
          !["falta", "faltan", "pendientes"].some(contiene);
        const parrafo = enlace(r.titulo, r.url, preparados ? "Puedes revisar tus marcas en la lista." : r.detalle);
        const resumen = document.createElement("div");
        resumen.id = "respuesta-mochila";
        resumen.dataset.mostrar = preparados ? "preparados" : "pendientes";
        parrafo.after(resumen);
        actualizarResumenMochila();
        return;
      }
      if (r.url === "kit/radio.html#escucha") {
        const consultaRadio = texto.trim().replace(/ por favor$/, "");
        const destino = consultaRadio.match(/.*\b(?:en|para) (.+)$/) ||
          consultaRadio.match(/\b(?:radio|emisoras?|frecuencias?) de (.+)$/);
        const lugar = destino ? destino[1].replace(/^(?:la )?provincia de /, "") : "";
        const zonaPropia = lugar === "mi zona" || lugar === "mi provincia";
        const provinciaNombrada = lugar && !zonaPropia
          ? provincias.find(p => nombres(p).includes(lugar) || normalizar(p.p) === lugar)
          : provincias.find(p => nombres(p).some(contiene) || contiene(normalizar(p.p)));
        const provincia = anteriorFM?.provincia || continuacion || provinciaNombrada || ((!lugar || zonaPropia) && provinciaDelPanel);
        if (!Array.isArray(window.KIT_RADIO?.rne_fm)) {
          enlace("Abrir las frecuencias en texto", "kit/datos/radio-fm.txt",
            "El listado interactivo no se ha cargado. Usa la búsqueda del navegador para encontrar " +
            (provincia ? "«Provincia: " + provincia.p + "»." : "tu provincia o repetidor."));
          return;
        }
        if (provincia) {
          const repetidores = window.KIT_RADIO.rne_fm.filter(e => e.prov === provincia.p)
            .sort((a, b) => (b.kw || 0) - (a.kw || 0) || a.f - b.f);
          const vistos = new Set();
          const frecuencias = repetidores.filter(e => {
            if (vistos.has(e.f)) return false;
            vistos.add(e.f);
            return true;
          });
          const indice = anteriorFM ? anteriorFM.indice + 1 : 0;
          const emisora = frecuencias[indice];
          const sintonia = emisora ? emisora.f.toLocaleString("es-ES") + " " + emisora.u : "";
          ultimaSintonia = { provincia, indice };
          enlace("Emisoras de " + provincia.p, "kit/radio.html#p=" + encodeURIComponent(provincia.p),
            emisora ? "Prueba RNE en " + sintonia +
              " (repetidor " + emisora.nombre + ")." : anteriorFM ? "Ya has visto todas las frecuencias distintas de RNE que recoge el kit para esta provincia." :
              "Consulta el listado local de esta provincia.");
          if (indice + 1 < frecuencias.length) {
            const otra = document.createElement("button");
            otra.type = "button";
            otra.textContent = "Otra frecuencia";
            respuesta.appendChild(otra);
          }
          if (emisora && !document.getElementById("plan-editor").hidden) {
            const anotar = document.createElement("button");
            anotar.type = "button";
            anotar.textContent = "Se oye en casa: anotar en mi plan";
            anotar.addEventListener("click", function (evento) {
              evento.stopPropagation();
              const campo = document.getElementById("p-emisora");
              const valor = "RNE · " + sintonia + " · " + emisora.nombre;
              if (campo.value !== valor) {
                if (campo.value.trim() && !confirm("¿Sustituir la emisora que ya figura en tu plan familiar?")) return;
                campo.value = valor;
                campo.dispatchEvent(new Event("input", { bubbles: true }));
              }
              campo.focus();
            });
            respuesta.append(" ", anotar);
          }
          return;
        }
        enlace(r.titulo, r.url, "¿En qué provincia? También puedes escribir su nombre en la consulta.");
        if (provincias.length) {
          const formulario = document.createElement("form");
          const etiqueta = document.createElement("label");
          etiqueta.className = "campo";
          const selector = document.createElement("select");
          selector.required = true;
          selector.add(new Option("— Elige —", ""));
          provincias.forEach(p => selector.add(new Option(p.p, p.p)));
          const boton = document.createElement("button");
          boton.type = "submit";
          boton.textContent = "Ver emisoras";
          formulario.addEventListener("submit", function (evento) {
            evento.preventDefault();
            pregunta.value = "Radio en " + selector.value;
            pregunta.focus();
            consultar();
          });
          etiqueta.append("Provincia para esta consulta", selector);
          formulario.append(etiqueta, boton);
          respuesta.appendChild(formulario);
        }
        return;
      }
      enlace(r.titulo, r.url, r.detalle);
    });
  }
  document.getElementById("consulta-kit").addEventListener("submit", function (evento) {
    evento.preventDefault();
    consultar();
  });
  document.getElementById("consulta-kit").addEventListener("reset", function () {
    consultabaRadio = false;
    ultimaSintonia = null;
    recursoPendiente = "";
    respuesta.replaceChildren();
    document.getElementById("nueva-consulta").hidden = true;
    pregunta.focus();
  });
  function usarEjemplo(evento) {
    if (evento.target.tagName !== "BUTTON" || evento.target.type !== "button") return;
    pregunta.value = evento.target.textContent;
    pregunta.focus();
    pregunta.select();
    consultar();
  }
  document.getElementById("ejemplos-kit").addEventListener("click", usarEjemplo);
  respuesta.addEventListener("click", usarEjemplo);
  document.getElementById("asistente").hidden = false;
  if (location.hash === "#ayuda-mapa") {
    document.getElementById("ayuda-mapa").hidden = false;
    pregunta.placeholder = "Ej. ¿Cómo puedo imprimir el mapa?";
    const ejemplos = document.getElementById("ejemplos-kit");
    ejemplos.replaceChildren();
    ofrecerConsultas(ejemplos, ["Buscar una calle", "Introducir coordenadas", "Compartir una ruta", "Imprimir el mapa", "¿Qué puedo preguntar?"]);
    pregunta.focus();
  }
})();
