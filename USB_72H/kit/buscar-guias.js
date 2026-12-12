(function () {
  "use strict";
  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim();
  }
  // Limitar las equivalencias a nombres del kit evita confundir palabras como «gas» y «gasa».
  const numeroGramatical = new Map();
  for (const singular of "linterna pila bateria vela manta botella mochila venda gasa medicina documento alimento animal ascensor hospital inundacion luz".split(" ")) {
    const plural = singular.endsWith("z") ? singular.slice(0, -1) + "ces" :
      singular + (/[aeiou]$/.test(singular) ? "s" : "es");
    const formas = [singular, plural];
    formas.forEach(forma => numeroGramatical.set(forma, formas));
  }
  function buscar(consulta, permitirPrefijo = false) {
    const texto = normalizar(consulta);
    const palabras = texto.split(" ").filter(p =>
      p.length >= 3 && !/^(?:las|los|que|del|con|una|por|para|como|hay|sobre|puedo|tengo)$/.test(p));
    const terminos = palabras.map(p => numeroGramatical.get(p) || [p]);
    const indice = window.KIT_INDICE_GUIAS || [];
    function coincide(ficha, grupos) {
      const contenido = " " + ficha[2] + " ";
      return grupos.every(formas => formas.some(p => contenido.includes(" " + p + " ")));
    }
    let fichasEncontradas = terminos.length ? indice.filter(f => coincide(f, terminos)) : [];
    const ultima = texto.split(" ").pop();
    if (permitirPrefijo && !fichasEncontradas.length && ultima.length >= 4 && palabras.at(-1) === ultima) {
      const anteriores = terminos.slice(0, -1);
      fichasEncontradas = indice.filter(f => coincide(f, anteriores) && (" " + f[2]).includes(" " + ultima));
    }
    function aciertosEnTitulo(ficha) {
      const titulo = normalizar(ficha[0]).split(" ");
      return terminos.filter(formas => formas.some(p => titulo.includes(p))).length;
    }
    fichasEncontradas.sort((a, b) => aciertosEnTitulo(b) - aciertosEnTitulo(a));
    return fichasEncontradas;
  }
  window.buscarFichasLocales = buscar;
})();
