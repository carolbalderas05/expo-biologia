/* =====================================================================
   LÓGICA DE LA PÁGINA
   ---------------------------------------------------------------------
   Normalmente NO necesitas tocar este archivo: el texto vive en
   js/contenido.js y el diseño en css/estilos.css.

   Modo expositor:
   - Abre la página con  ?modo=expositor  al final de la dirección,
     o presiona Shift + E en el teclado.
   Atajos (solo con teclado):  ← →  cambiar estación · F pantalla completa
                               N mostrar/ocultar notas · Shift+E cambiar modo
   ===================================================================== */
{
  const C = CONTENIDO;
  const EST = C.estaciones;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Escapa texto para que nunca se interprete como HTML
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Quita acentos y mayúsculas para comparar palabras
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  // Formato para títulos/intros:  \n → salto de línea,  *palabra* → <span class="resaltado">
  const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, '<span class="resaltado">$1</span>').replace(/\n/g, "<br>");
  const hora = (t) => new Date(t).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  // Guardado local (en el navegador de cada quien)
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

  /* ---------- Estado ---------- */
  let expositor = new URLSearchParams(location.search).get("modo") === "expositor" || leer("expo_modo") === true;
  let bingo = leer("expo_bingo") || { borrador: [], palabras: [], sellada: null, tachadas: [], completada: null };
  let actual = 0;
  let verNotas = false;
  let timer = { restante: C.bingo.minutos * 60, corriendo: false, id: null };

  const iEntrada = Math.max(0, EST.findIndex((x) => x.interactivo === "entrada"));
  const bloqueado = (i) => !expositor && !bingo.sellada && !bingo.saltado && i > iEntrada;
  const etiquetaNav = (x) => x.nav || x.num;

  // Tus PNG (elementos gráficos). Se acomodan en css/mi-diseno.css con su "clase".
  const htmlElementos = (e) => !(e.elementos || []).length ? "" : `
    <div class="capa-elementos" aria-hidden="true">${e.elementos.map((el) =>
      `<img class="elemento ${esc(el.clase || "")}" src="${esc(el.src)}" alt="">`).join("")}</div>`;

  // Fondo de la estación (proyector y versión cel)
  function pintarFondo(e) {
    const f = $("#fondoEst");
    // Se convierte a dirección completa para que la ruta funcione desde el CSS
    const url = (u) => u ? `url("${new URL(String(u), document.baseURI).href.replace(/["\\()]/g, "")}")` : "";
    f.style.removeProperty("--fondo-img");
    f.style.removeProperty("--fondo-img-cel");
    if (e.fondo) f.style.setProperty("--fondo-img", url(e.fondo));
    if (e.fondoCel) f.style.setProperty("--fondo-img-cel", url(e.fondoCel));
    f.classList.toggle("activo", !!(e.fondo || e.fondoCel));
    document.body.dataset.estacion = e.id;
  }

  /* ---------- Piezas reutilizables ---------- */
  const htmlDato = (d) => !d ? "" : `
    <div class="dato">
      <span class="dato-cifra">${esc(d.cifra)}</span>
      <span class="dato-texto">${esc(d.texto)}</span>
      ${d.fuente ? `<span class="dato-fuente">Fuente: ${esc(d.fuente)}</span>` : ""}
    </div>`;

  const htmlSeccion = (s) => {
    const titulo = s.titulo ? `<h3>${esc(s.titulo)}</h3>` : "";
    if (s.tipo === "texto") return `<div class="seccion">${titulo}<p>${esc(s.texto)}</p></div>`;
    if (s.tipo === "lista") return `<div class="seccion">${titulo}<ul class="lista">${s.items.map((it) => `<li><b>${esc(it.t)}:</b> ${esc(it.d)}</li>`).join("")}</ul></div>`;
    if (s.tipo === "tarjetas") return `<div class="seccion">${titulo}<div class="tarjetas">${s.items.map((it) => `
      <button class="tarjeta" aria-expanded="false"><span class="tarjeta-t">${esc(it.t)}</span><span class="tarjeta-d">${esc(it.d)}</span></button>`).join("")}</div></div>`;
    if (s.tipo === "linea") return `<div class="seccion">${titulo}<ol class="linea">${s.items.map((it) => `
      <li><span class="linea-a">${esc(it.a)}</span><span class="linea-t">${esc(it.t)}${it.nota ? `<span class="pill">${esc(it.nota)}</span>` : ""}</span><span class="linea-d">${esc(it.d)}</span></li>`).join("")}</ol></div>`;
    return "";
  };

  /* ---------- Dibujo principal ---------- */
  function render() {
    const e = EST[actual];
    document.body.classList.toggle("es-expositor", expositor);
    $("#marcaTitulo").textContent = C.proyecto.titulo;
    $("#marcaSub").textContent = `${C.proyecto.equipo} · ${expositor ? "Modo expositor" : C.proyecto.fecha}`;
    $("#indicador").innerHTML = e.num ? `${esc(e.num)}<small>/ ${esc(EST[EST.length - 1].num)}</small>` : "";
    pintarFondo(e);
    $("#btnNotas").hidden = !expositor;

    const etiqueta = e.expone ? `Estación ${esc(e.num)} · Expone: ${esc(e.expone)}` : `Estación ${esc(e.num)}`;
    const clases = `estacion est-${esc(e.id)}${e.ocultarTexto ? " sin-texto" : ""}`;

    if (e.interactivo === "portada") {
      const P = C.proyecto;
      $("#app").innerHTML = `
        <section class="${clases} portada" aria-labelledby="titulo-est">
          ${htmlElementos(e)}
          <div class="portada-contenido">
            <p class="portada-sup">${esc(P.equipo)} · ${esc(P.fecha)}</p>
            <h1 class="portada-titulo" id="titulo-est">${fmt(e.titulo)}</h1>
            ${e.intro ? `<p class="portada-sub">${fmt(e.intro)}</p>` : ""}
            <ul class="portada-integrantes">${(P.integrantes || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
          </div>
          <button class="btn portada-btn" id="comenzar">${esc(e.boton || "Comenzar")} →</button>
        </section>`;
      $("#comenzar").addEventListener("click", () => ir(actual + 1));
    } else {
    $("#app").innerHTML = `
      <section class="${clases}" aria-labelledby="titulo-est">
        ${htmlElementos(e)}
        <div class="est-grid">
          <div class="est-texto">
            <p class="est-etiqueta">${etiqueta}</p>
            <h1 class="est-titulo" id="titulo-est">${fmt(e.titulo)}</h1>
            ${e.intro ? `<p class="est-intro">${fmt(e.intro)}</p>` : ""}
            ${htmlDato(e.dato)}
            ${(e.secciones || []).map(htmlSeccion).join("")}
          </div>
          <div class="est-interactivo" id="interactivo"></div>
        </div>
      </section>`;

    $$(".tarjeta").forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true")));

    const zona = $("#interactivo");
    if (INTERACTIVOS[e.interactivo]) INTERACTIVOS[e.interactivo](zona, e);
    }

    // Navegación
    $("#btnAnterior").disabled = actual === 0;
    $("#btnSiguiente").disabled = actual === EST.length - 1 || bloqueado(actual + 1);
    $("#navPuntos").innerHTML = EST.map((x, i) => `
      <button class="punto" data-i="${i}" ${i === actual ? 'aria-current="true"' : ""} ${bloqueado(i) ? "disabled" : ""} aria-label="${esc(x.nav || "Estación " + x.num)}">${bloqueado(i) ? "🔒" : esc(etiquetaNav(x))}</button>`).join("");
    $$(".punto").forEach((b) => b.addEventListener("click", () => ir(+b.dataset.i)));
    const pActual = $(".punto[aria-current]");
    if (pActual) pActual.scrollIntoView({ block: "nearest", inline: "center" });

    // Bingo flotante y notas
    pintarBotonBingo();
    $("#notas").hidden = !(expositor && verNotas && e.notas);
    $("#notas").innerHTML = `<b>Notas · ${esc(e.num ? "estación " + e.num : etiquetaNav(e))}</b>${esc(e.notas || "")}`;

    try { history.replaceState(null, "", "#" + e.id); } catch (err) {}
  }

  function ir(i) {
    if (i < 0 || i >= EST.length || bloqueado(i)) return;
    actual = i;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Interactivos por estación ---------- */
  const INTERACTIVOS = {

    /* 00 · Entrada: bingo (estudiante) o instrucciones + timer (expositor) */
    entrada(zona) {
      const B = C.bingo;
      const reglas = `<ol class="reglas">${B.instrucciones.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`;
      const prohibidas = `<div class="prohibidas">${B.prohibidas.map((p) => `<span class="prohibida">${esc(p)}</span>`).join("")}</div>`;

      if (expositor) {
        zona.innerHTML = `
          <div class="vidrio">
            <p class="vidrio-t">Bingo de palabras</p>
            ${reglas}
            <p class="ayuda">No se valen</p>
            ${prohibidas}
            <div class="timer" id="timer"></div>
            <div class="chips">
              <button class="btn" id="tPlay"></button>
              <button class="btn btn-sec" id="tReset">Reiniciar</button>
            </div>
            <div class="qr-caja">
              <img src="img/qr.png" alt="Código QR de la página" onerror="this.remove()">
              <div><p class="ayuda">Escanea o entra a</p><p class="qr-url">${esc(location.origin + location.pathname)}</p></div>
            </div>
            <p style="margin-top:18px"><button class="btn btn-sec btn-chico" id="borrarPrueba">Borrar mi lista en este dispositivo (pruebas)</button></p>
          </div>`;
        pintarTimer();
        $("#tPlay").addEventListener("click", alternarTimer);
        $("#tReset").addEventListener("click", () => { pararTimer(); timer.restante = B.minutos * 60; pintarTimer(); });
        $("#borrarPrueba").addEventListener("click", () => abrirModal("¿Borrar la lista de este dispositivo?", "Solo sirve para probar. No afecta a nadie más.", "Borrar", () => {
          bingo = { borrador: [], palabras: [], sellada: null, tachadas: [], completada: null, saltado: false };
          guardar("expo_bingo", bingo); render();
        }));
        return;
      }

      // Estudiante con lista ya sellada
      if (bingo.sellada) {
        zona.innerHTML = `
          <div class="vidrio">
            <p class="vidrio-t">Tu lista está sellada${leer("expo_nombre") ? `, ${esc(leer("expo_nombre"))}` : ""}</p>
            <p class="sellada">Sellada a las ${esc(hora(bingo.sellada))}</p>
            <div class="lista-sellada">${bingo.palabras.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
            <button class="btn" id="entrar">Entrar a la exposición →</button>
          </div>`;
        $("#entrar").addEventListener("click", () => ir(iEntrada + 1));
        return;
      }

      // Estudiante que entró sin participar
      if (bingo.saltado) {
        zona.innerHTML = `
          <div class="vidrio">
            <p>Entraste sin participar en el bingo.</p>
            <button class="btn" id="entrar">Ir a la exposición →</button>
          </div>`;
        $("#entrar").addEventListener("click", () => ir(iEntrada + 1));
        return;
      }

      // Estudiante escribiendo su lista
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">Tu lista de ${B.cantidad} palabras</p>
          <label class="campo campo-nombre bingo-nombre"><span>Tu nombre</span>
            <input type="text" id="bNombre" maxlength="40" autocomplete="name" value="${esc(leer("expo_nombre") || "")}" aria-label="Tu nombre">
          </label>
          ${reglas}
          <p class="ayuda">No se valen</p>
          ${prohibidas}
          <div class="campos">${Array.from({ length: B.cantidad }, (_, i) => `
            <label class="campo"><span>${String(i + 1).padStart(2, "0")}</span>
              <input type="text" maxlength="32" autocomplete="off" autocapitalize="none" data-i="${i}" value="${esc(bingo.borrador[i] || "")}" aria-label="Palabra ${i + 1}">
            </label>`).join("")}
          </div>
          <p class="aviso" id="aviso" aria-live="polite"></p>
          <button class="btn" id="sellar" disabled>Sellar mi lista 🔒</button>
          <p style="margin-top:12px"><button class="btn btn-sec btn-chico" id="saltarBingo">Entrar sin participar</button></p>
        </div>`;

      const inputs = $$(".campo input[data-i]");
      const prohib = B.prohibidas.map(norm);
      const esProhibida = (w) => prohib.some((p) => w === p || w === p + "s" || w === p + "es");

      const validar = () => {
        const vistos = new Set();
        let errores = [], llenas = 0;
        inputs.forEach((inp) => {
          const w = norm(inp.value);
          inp.classList.remove("ok", "mal");
          if (!w) return;
          if (esProhibida(w)) { inp.classList.add("mal"); errores.push(`“${inp.value.trim()}” no se vale.`); }
          else if (vistos.has(w)) { inp.classList.add("mal"); errores.push(`“${inp.value.trim()}” está repetida.`); }
          else { inp.classList.add("ok"); llenas++; }
          vistos.add(w);
        });
        const nombre = $("#bNombre").value.trim();
        guardar("expo_nombre", nombre);
        if (nombre.length < 2) errores.unshift("Escribe tu nombre para participar.");
        $("#aviso").textContent = errores[0] || (llenas < B.cantidad ? `Llevas ${llenas} de ${B.cantidad}.` : "¡Lista completa! Ya puedes sellarla.");
        $("#aviso").style.color = errores.length ? "" : "var(--teal-luz)";
        $("#sellar").disabled = errores.length > 0 || llenas < B.cantidad;
        bingo.borrador = inputs.map((i) => i.value);
        guardar("expo_bingo", bingo);
      };
      inputs.forEach((inp) => inp.addEventListener("input", validar));
      $("#bNombre").addEventListener("input", validar);
      validar();

      $("#sellar").addEventListener("click", () => abrirModal(
        "¿Sellar tu lista?",
        "Después ya no vas a poder cambiar tus palabras.",
        "Sellar",
        () => {
          bingo.palabras = inputs.map((i) => i.value.trim());
          bingo.sellada = Date.now();
          bingo.tachadas = [];
          guardar("expo_bingo", bingo);
          avisar({ k: "bingo", n: leer("expo_nombre"), palabras: bingo.palabras, s: bingo.sellada });
          render();
        }
      ));

      $("#saltarBingo").addEventListener("click", () => abrirModal(
        "¿Entrar sin participar?",
        "Podrás ver toda la exposición, pero ya no podrás jugar el bingo.",
        "Entrar",
        () => {
          bingo.saltado = true;
          guardar("expo_bingo", bingo);
          ir(iEntrada + 1);
        }
      ));
    },

    /* 01 · Escala de tamaños */
    escala(zona, e) {
      const niveles = e.escala;
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">Haz zoom</p>
          <p class="ayuda">Mueve el control para viajar de tu tamaño al de una molécula</p>
          <div class="lente"><div class="lente-patron" id="patron"></div>
            <div class="lente-centro"><div class="lente-nombre" id="lNombre"></div><div class="lente-medida" id="lMedida"></div></div>
          </div>
          <input class="rango" type="range" min="0" max="${niveles.length - 1}" value="0" step="1" id="rango" aria-label="Nivel de zoom">
          <div class="escala-pasos">${niveles.map((n) => `<span>${esc(n.nombre)}</span>`).join("")}</div>
          <p class="escala-txt" id="lTexto"></p>
        </div>`;
      const pintar = (i) => {
        const n = niveles[i];
        $("#lNombre").textContent = n.nombre;
        $("#lMedida").textContent = n.medida;
        $("#lTexto").textContent = n.texto;
        $("#patron").style.setProperty("--t", `${14 + i * 14}px`);
        $("#patron").style.setProperty("--p", `${1.5 + i * 1.6}px`);
      };
      $("#rango").addEventListener("input", (ev) => pintar(+ev.target.value));
      pintar(0);
    },

    /* 01 · Pantalla dividida: biología celular | bioquímica */
    dividida(zona, e) {
      const D = e.dividida;
      const lado = (L, svg) => L.imagen
        ? `<img src="${esc(L.imagen)}" alt="" draggable="false">`
        : svg;
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">${esc(D.titulo)}</p>
          <p class="ayuda">${esc(D.ayuda)}</p>
          <div class="divi" id="divi" tabindex="0" role="slider" aria-label="Comparar biología celular y bioquímica" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" data-teclas-propias>
            <div class="divi-capa divi-der">${lado(D.derecha, SVG_MOLECULAS)}</div>
            <div class="divi-capa divi-izq">${lado(D.izquierda, SVG_ESTRUCTURA)}</div>
            <span class="divi-et izq">${esc(D.izquierda.etiqueta)}</span>
            <span class="divi-et der">${esc(D.derecha.etiqueta)}</span>
            <div class="divi-linea"><span class="divi-agarre">⇆</span></div>
          </div>
          <div class="divi-textos">
            <p class="divi-txt izq"><b>${esc(D.izquierda.etiqueta)}</b>${esc(D.izquierda.texto)}</p>
            <p class="divi-txt der"><b>${esc(D.derecha.etiqueta)}</b>${esc(D.derecha.texto)}</p>
          </div>
        </div>`;

      const caja = $("#divi");
      let x = 50, arrastrando = false, demo = null;
      const poner = (v) => {
        x = Math.min(100, Math.max(0, v));
        caja.style.setProperty("--x", x + "%");
        caja.setAttribute("aria-valuenow", Math.round(x));
        // Resalta el texto del lado que domina
        $(".divi-txt.izq", zona).classList.toggle("activo", x > 60);
        $(".divi-txt.der", zona).classList.toggle("activo", x < 40);
      };
      const desdeEvento = (ev) => {
        const r = caja.getBoundingClientRect();
        poner(((ev.clientX - r.left) / r.width) * 100);
      };
      const pararDemo = () => { if (demo) { cancelAnimationFrame(demo); demo = null; } };

      caja.addEventListener("pointerdown", (ev) => { pararDemo(); arrastrando = true; caja.setPointerCapture(ev.pointerId); desdeEvento(ev); });
      caja.addEventListener("pointermove", (ev) => { if (arrastrando) desdeEvento(ev); });
      caja.addEventListener("pointerup", () => { arrastrando = false; });
      caja.addEventListener("pointercancel", () => { arrastrando = false; });
      caja.addEventListener("keydown", (ev) => {
        if (ev.key === "ArrowLeft") { ev.preventDefault(); pararDemo(); poner(x - 5); }
        if (ev.key === "ArrowRight") { ev.preventDefault(); pararDemo(); poner(x + 5); }
      });

      // Pequeña demostración al entrar: la línea se mueve sola una vez
      poner(50);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const t0 = performance.now();
        const paso = (t) => {
          const k = (t - t0) / 2200;
          if (k >= 1) { poner(50); demo = null; return; }
          poner(50 + Math.sin(k * Math.PI * 2) * 28);
          demo = requestAnimationFrame(paso);
        };
        setTimeout(() => { if (document.body.contains(caja) && x === 50) demo = requestAnimationFrame(paso); }, 600);
      }
    },

    /* 02 · Célula interactiva
       Si el tipo tiene "imagen" y "puntos" en contenido.js, usa tu ilustración
       con zoom; si no, usa el dibujo SVG de respaldo. */
    celula(zona, e) {
      const D = e.celula;
      let tipo = "animal";
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">Explora la célula</p>
          <p class="ayuda" id="celAyuda">Toca los puntos que brillan</p>
          <div class="tabs" role="group" aria-label="Tipo de célula">${Object.entries(D.tipos).map(([k, t]) => `<button class="chip" data-tipo="${k}">${esc(t.nombre)}</button>`).join("")}</div>
          <div id="svgCelula"></div>
          <div class="info-org" id="infoOrg" aria-live="polite"></div>
          <div class="chips" id="chipsOrg" style="margin-top:12px"></div>
        </div>`;

      let seleccionar = () => {};

      const pintarFoto = (T) => {
        const puntos = Object.entries(T.puntos);
        $("#svgCelula").innerHTML = `
          <div class="cel-foto">
            <div class="cel-lienzo" id="celLienzo" style="--z:1">
              <img src="${esc(T.imagen)}" alt="Ilustración de una célula ${esc(T.nombre.toLowerCase())}" draggable="false">
              ${puntos.map(([org, [x, y]]) => `<button class="cel-hot" data-org="${esc(org)}" style="left:${+x}%;top:${+y}%" aria-label="${esc(D.organelos[org] ? D.organelos[org].nombre : org)}"><span></span></button>`).join("")}
            </div>
            <button class="btn btn-sec btn-chico cel-reset" id="celReset" hidden>Ver célula completa</button>
          </div>`;
        const lienzo = $("#celLienzo");
        seleccionar = (org) => {
          const p = org && T.puntos[org];
          // Acerca y centra el organelo elegido
          const z = p ? 2.1 : 1;
          lienzo.style.setProperty("--z", z);
          lienzo.style.transform = p ? `scale(${z}) translate(${50 - p[0]}%, ${50 - p[1]}%)` : "";
          lienzo.classList.toggle("zoom", !!p);
          $$(".cel-hot", lienzo).forEach((h) => h.classList.toggle("sel", h.dataset.org === org));
          $("#celReset").hidden = !p;
        };
        $$(".cel-hot", lienzo).forEach((h) => h.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const ya = h.classList.contains("sel");
          elegir(ya ? null : h.dataset.org);
        }));
        $("#celReset").addEventListener("click", () => elegir(null));
      };

      const pintarSvg = () => {
        $("#svgCelula").innerHTML = DIBUJOS[tipo].svg;
        seleccionar = (org) => {
          const svg = $(".celula-svg");
          svg.classList.toggle("hay-sel", !!org);
          $$(".org", svg).forEach((g) => g.classList.toggle("sel", g.dataset.org === org));
        };
        $$("#svgCelula [data-org]").forEach((el) => el.addEventListener("click", (ev) => { ev.stopPropagation(); elegir(el.dataset.org); }));
      };

      const elegir = (org) => {
        seleccionar(org);
        $$("#chipsOrg .chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.org === org));
        const info = org ? D.organelos[org] : null;
        $("#infoOrg").innerHTML = info
          ? `<h4>${esc(info.nombre)}</h4><p>${esc(info.texto)}</p>`
          : `<h4>${esc(D.tipos[tipo].nombre)}</h4><p>${esc(D.tipos[tipo].texto)}</p>`;
      };

      const pintar = () => {
        const T = D.tipos[tipo];
        const conFoto = T.imagen && T.puntos;
        if (conFoto) pintarFoto(T); else pintarSvg();
        const orgs = conFoto ? Object.keys(T.puntos) : DIBUJOS[tipo].orgs;
        $$(".tabs .chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.tipo === tipo));
        $("#celAyuda").textContent = conFoto ? "Toca un punto para acercarte" : "Toca los puntos que brillan";
        $("#chipsOrg").innerHTML = orgs.filter((o) => D.organelos[o]).map((o) => `<button class="chip" data-org="${esc(o)}">${esc(D.organelos[o].nombre)}</button>`).join("");
        $$("#chipsOrg .chip").forEach((c) => c.addEventListener("click", () => elegir(c.dataset.org)));
        elegir(null);
      };
      $$(".tabs .chip").forEach((c) => c.addEventListener("click", () => { tipo = c.dataset.tipo; pintar(); }));
      pintar();
    },

    /* 03 · Las 4 biomoléculas, de cerca (tarjetas que giran) */
    biomoleculas(zona, e) {
      const B = e.biomoleculas;
      zona.innerHTML = `
        <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
          <filter id="brillo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs></svg>
        <div class="vidrio">
          <p class="vidrio-t">${esc(B.titulo)}</p>
          <p class="ayuda">${esc(B.ayuda)}</p>
          <div class="bio-grid">${B.items.map((m, i) => `
            <button class="bio-carta" data-i="${i}" aria-pressed="false" aria-label="${esc(m.nombre)}: toca para ver más">
              <span class="bio-cara bio-frente">
                <span class="bio-dibujo">${m.imagen ? `<img src="${esc(m.imagen)}" alt="">` : (MOLECULAS[m.dibujo] || "")}</span>
                <span class="bio-nombre">${esc(m.nombre)}</span>
                <span class="bio-gira">Toca para girar ↻</span>
              </span>
              <span class="bio-cara bio-reverso">
                <span class="bio-nombre">${esc(m.nombre)}</span>
                <span class="bio-dato"><b>Qué hace</b>${esc(m.que)}</span>
                <span class="bio-dato"><b>Dónde está en tu cuerpo</b>${esc(m.donde)}</span>
                <span class="bio-mini">${m.imagen ? `<img src="${esc(m.imagen)}" alt="">` : (MOLECULAS[m.dibujo] || "")}</span>
              </span>
            </button>`).join("")}
          </div>
        </div>`;
      $$(".bio-carta", zona).forEach((c) => c.addEventListener("click", () => {
        c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true");
      }));
    },

    /* 03 · ¿De qué estamos hechos? */
    composicion(zona, e) {
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">Los bioelementos principales</p>
          <p class="ayuda">Toca cada elemento para ver su nombre</p>
          <div class="tabla">${e.bioelementos.map((b) => `<button class="elem" aria-pressed="false"><b>${esc(b.s)}</b><small>${esc(b.n)}</small></button>`).join("")}</div>
          <p class="ayuda">Toca cada barra para revelar el porcentaje</p>
          ${e.barras.map((b, i) => `
            <button class="barra-dato" data-i="${i}">
              <span class="barra-dato-top"><span>${esc(b.etiqueta)}</span><span class="barra-dato-num">?</span></span>
              <span class="barra-pista" style="display:block"><span class="barra-relleno" style="display:block"></span></span>
            </button>`).join("")}
        </div>`;
      $$(".elem", zona).forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true")));
      $$(".barra-dato", zona).forEach((b) => b.addEventListener("click", () => {
        const v = e.barras[+b.dataset.i].valor;
        $(".barra-relleno", b).style.width = v + "%";
        $(".barra-dato-num", b).textContent = `≈ ${v} %`;
      }));
    },

    /* 04 · Cómo funcionan las células: metabolismo + respiración celular (arrastrando) */
    funcionamiento(zona, e) {
      const F = e.funcionamiento, IMG = F.imagenes;
      let tab = "metabolismo", modo = "anabolismo";
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">${esc(F.titulo)}</p>
          <div class="tabs" role="group" aria-label="Tema">
            <button class="chip" data-tab="metabolismo">Metabolismo</button>
            <button class="chip" data-tab="respiracion">Respiración celular</button>
          </div>
          <div id="fnZona"></div>
        </div>`;

      /* Arrastre genérico: llama mover(dx, dy, ev) y soltar(ev) */
      const arrastrable = (el, { mover, soltar, empezar }) => {
        let x0 = 0, y0 = 0, activo = false;
        el.addEventListener("pointerdown", (ev) => {
          activo = true; x0 = ev.clientX; y0 = ev.clientY;
          el.setPointerCapture(ev.pointerId); el.classList.add("arrastrando");
          if (empezar) empezar(ev);
        });
        el.addEventListener("pointermove", (ev) => { if (activo) mover(ev.clientX - x0, ev.clientY - y0, ev); });
        const fin = (ev) => { if (!activo) return; activo = false; el.classList.remove("arrastrando"); if (soltar) soltar(ev); };
        el.addEventListener("pointerup", fin);
        el.addEventListener("pointercancel", fin);
      };

      /* ---------- Pestaña 1: Metabolismo ---------- */
      const pintarMetabolismo = () => {
        const M = F.metabolismo[modo];
        const ana = modo === "anabolismo";
        $("#fnZona").innerHTML = `
          <div class="chips" style="margin-bottom:10px">
            <button class="chip" data-modo="anabolismo" aria-pressed="${ana}">Anabolismo</button>
            <button class="chip" data-modo="catabolismo" aria-pressed="${!ana}">Catabolismo</button>
          </div>
          <p class="ayuda" id="metaAyuda">${esc(M.instruccion)}</p>
          <div class="fn-escena meta-escena ${modo}">
            <p class="fn-nota">${esc(M.nota)}</p>
            ${ana ? `
              <div class="meta-meta"></div>
              ${[0, 1, 2].map((i) => `<div class="meta-pieza p${i}" data-i="${i}"><span></span></div>`).join("")}
              <img class="meta-resultado" src="${IMG.proteina}" alt="">
              <img class="meta-atp" src="${IMG.atp}" alt="">`
            : `
              <img class="meta-glucosa" src="${IMG.glucosa}" alt="Glucosa" draggable="false">
              <img class="meta-mitad m1" src="${IMG.mitad}" alt="">
              <img class="meta-mitad m2" src="${IMG.mitad}" alt="">
              <img class="meta-atp" src="${IMG.atp}" alt="">`}
          </div>
          <div class="info-org"><h4>${esc(M.nombre)}</h4><p id="metaTexto">${esc(M.texto)}</p><p class="fn-ejemplo"><b>Ejemplo:</b> ${esc(M.ejemplo)}</p></div>
          <p class="fn-pie">${esc(F.metabolismo.pie)} <button class="fn-repetir" id="metaRep" hidden>↺ Repetir</button></p>`;
        $$("[data-modo]", zona).forEach((b) => b.addEventListener("click", () => { modo = b.dataset.modo; pintarMetabolismo(); }));
        $("#metaRep").addEventListener("click", pintarMetabolismo);
        const esc_ = $(".meta-escena", zona);
        const listo = () => {
          esc_.classList.add("hecho");
          $("#metaAyuda").textContent = M.listo;
          $("#metaRep").hidden = false;
        };

        if (ana) {
          let unidas = 0;
          $$(".meta-pieza", esc_).forEach((p) => {
            arrastrable(p, {
              mover: (dx, dy) => { if (!p.classList.contains("puesta")) p.style.translate = `${dx}px ${dy}px`; },
              soltar: () => {
                if (p.classList.contains("puesta")) return;
                const r = p.getBoundingClientRect(), m = $(".meta-meta", esc_).getBoundingClientRect();
                const cerca = Math.hypot((r.left + r.width / 2) - (m.left + m.width / 2), (r.top + r.height / 2) - (m.top + m.height / 2)) < m.width * 0.75;
                p.style.translate = "";
                if (cerca) {
                  p.classList.add("puesta", "slot" + unidas); unidas++;
                  if (unidas === 3) setTimeout(listo, 350);
                }
              }
            });
          });
        } else {
          const g = $(".meta-glucosa", esc_);
          arrastrable(g, {
            mover: (dx, dy) => {
              if (esc_.classList.contains("hecho")) return;
              const d = Math.hypot(dx, dy);
              g.style.translate = `${dx * .35}px ${dy * .35}px`;
              g.style.scale = `${1 + Math.min(d, 90) / 300} ${1 - Math.min(d, 90) / 500}`;
              if (d > 80) { g.style.translate = ""; g.style.scale = ""; listo(); }
            },
            soltar: () => { g.style.translate = ""; g.style.scale = ""; }
          });
        }
      };

      /* ---------- Pestaña 2: Respiración celular (arma el proceso: arrastrar y soltar) ---------- */
      const pintarRespiracion = () => {
        const R = F.respiracion, P = R.pasos;
        const etapas = [R.inicio, ...P, R.final];
        const atp = (cls, n) => Array.from({ length: n }, (_, i) => `<div class="r-obj resp-atp ${cls} n${i}" style="--i:${i}"><img src="${IMG.atp}" alt=""></div>`).join("");
        $("#fnZona").innerHTML = `
          <p class="ayuda" id="respAyuda"></p>
          <div class="fn-escena resp-escena" data-paso="0">
            <span class="resp-et et-cito">Citoplasma</span>
            <span class="resp-et et-mito">Mitocondria</span>
            <img class="resp-mito" src="${IMG.mitocondria}" alt="">
            <div class="resp-chispas">${[0, 1, 2, 3, 4, 5].map((i) => `<i style="--i:${i}"></i>`).join("")}</div>
            <div class="resp-meta t1"><span>Suéltala aquí</span></div>
            <div class="resp-meta t2"><span>Suéltalas aquí</span></div>
            <div class="resp-meta t3"><span>Suéltalo aquí</span></div>
            ${atp("a1", 2)}${atp("a2", 2)}${atp("a3", 6)}
            ${[0, 1, 2].map((i) => `<div class="r-obj resp-co2 n${i}" style="--i:${i}"><img src="${IMG.co2}" alt=""></div>`).join("")}
            ${[0, 1].map((i) => `<div class="r-obj resp-h2o n${i}" style="--i:${i}"><img src="${IMG.h2o}" alt=""></div>`).join("")}
            <div class="r-pieza pz-glucosa" data-meta="t1" data-paso-activo="0"><img src="${IMG.glucosa}" alt="Glucosa" draggable="false"></div>
            <div class="r-pieza pz-mitades" data-meta="t2" data-paso-activo="1">
              <img class="m1" src="${IMG.mitad}" alt="" draggable="false"><img class="m2" src="${IMG.mitad}" alt="" draggable="false">
            </div>
            <div class="r-pieza pz-o2" data-meta="t3" data-paso-activo="2"><img src="${IMG.o2}" alt="Oxígeno" draggable="false"></div>
          </div>
          <div class="resp-pasos">${P.map((p, i) => `<span data-n="${i + 1}">${i + 1}</span>`).join("")}</div>
          <div class="info-org" id="respInfo"></div>
          <p class="fn-pie"><span></span><button class="fn-repetir" id="respRep" hidden>↺ Repetir</button></p>`;

        const esc_ = $(".resp-escena", zona);
        let paso = 0, timer = null;
        const pintarPaso = () => {
          esc_.dataset.paso = paso;
          const t = etapas[paso];
          $("#respAyuda").textContent = R.instrucciones[paso] || "";
          $("#respInfo").innerHTML = paso === 4
            ? `<h4>${esc(t.titulo)}</h4><p class="fn-ecuacion">${esc(t.ecuacion)}</p><p>${esc(t.texto)}</p>`
            : `<h4>${esc(t.titulo)}</h4><p class="fn-lugar">${esc(t.lugar)}</p><p>${esc(t.texto)}</p>`;
          $$(".resp-pasos span", zona).forEach((s) => {
            const n = +s.dataset.n;
            s.classList.toggle("ok", n < paso || paso === 4);
            s.classList.toggle("act", n === paso);
          });
          $("#respRep").hidden = paso < 3;
          if (paso === 3) { clearTimeout(timer); timer = setTimeout(() => { if (paso === 3 && document.body.contains(esc_)) { paso = 4; pintarPaso(); } }, 3200); }
        };
        $("#respRep").addEventListener("click", () => { clearTimeout(timer); pintarRespiracion(); });

        $$(".r-pieza", esc_).forEach((pz) => {
          const meta = $("." + pz.dataset.meta, esc_);
          let movio = false;
          const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };
          const soltarEnMeta = () => {
            pz.style.transform = "";
            pz.classList.add("puesta");
            paso = +pz.dataset.pasoActivo + 1; pintarPaso();
          };
          arrastrable(pz, {
            empezar: () => { movio = false; },
            mover: (dx, dy) => {
              if (+pz.dataset.pasoActivo !== paso) return;
              if (Math.hypot(dx, dy) > 6) movio = true;
              pz.style.transform = `translate(${dx}px, ${dy}px)`;
              const [x1, y1] = centro(pz), [x2, y2, w] = centro(meta);
              meta.classList.toggle("cerca", Math.hypot(x1 - x2, y1 - y2) < w * .8);
            },
            soltar: () => {
              if (+pz.dataset.pasoActivo !== paso) return;
              meta.classList.remove("cerca");
              const [x1, y1] = centro(pz), [x2, y2, w] = centro(meta);
              if (!movio || Math.hypot(x1 - x2, y1 - y2) < w * .8) soltarEnMeta(); // tocar sin arrastrar también funciona (útil en el proyector)
              else { pz.style.transform = ""; pz.classList.add("fallo"); setTimeout(() => pz.classList.remove("fallo"), 400); }
            }
          });
        });
        pintarPaso();
      };

      const pintar = () => {
        $$("[data-tab]", zona).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
        if (tab === "metabolismo") pintarMetabolismo(); else pintarRespiracion();
      };
      $$("[data-tab]", zona).forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; pintar(); }));
      pintar();
    },

    /* 04 · Respiración ↔ fotosíntesis */
    espejo(zona, e) {
      const E = e.espejo;
      let cual = "respiracion";
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t" id="eqNombre"></p>
          <p class="lugar" id="eqLugar"></p>
          <div class="ecuacion" id="eq" aria-live="polite"></div>
          <button class="btn" id="voltear">Voltear la ecuación ⇄</button>
          <p class="remate" id="remate" hidden>${esc(E.remate)}</p>
        </div>`;
      const pintar = () => {
        const q = E[cual];
        $("#eqNombre").textContent = q.nombre;
        $("#eqLugar").textContent = q.lugar;
        const lado = (arr, cls) => arr.map((m, i) => `${i ? '<span class="mas">+</span>' : ""}<span class="mol ${cls}" style="animation-delay:${i * 80}ms">${esc(m)}</span>`).join("");
        $("#eq").innerHTML = `${lado(q.entra, "")}<span class="flecha">→</span>${lado(q.sale, "sale")}`;
      };
      $("#voltear").addEventListener("click", () => {
        cual = cual === "respiracion" ? "fotosintesis" : "respiracion";
        $("#remate").hidden = false;
        pintar();
      });
      pintar();
    },

    /* 05 · Juego de pares del ADN */
    adn(zona) {
      const PAR = { A: "T", T: "A", C: "G", G: "C" };
      let cadena, puestos, turno;
      const nueva = () => {
        cadena = Array.from({ length: 8 }, () => "ATCG"[Math.floor(Math.random() * 4)]);
        puestos = Array(8).fill(null);
        turno = 0;
        pintar();
      };
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">Completa la cadena</p>
          <p class="ayuda">Elige la base que hace par con la que brilla</p>
          <div class="adn">
            <div class="adn-fila" id="fila1"></div>
            <div class="peldanos">${"<i></i>".repeat(8)}</div>
            <div class="adn-fila" id="fila2"></div>
          </div>
          <div class="teclas">${"ATCG".split("").map((b) => `<button class="tecla base ${b}" data-b="${b}">${b}</button>`).join("")}</div>
          <p class="aviso" id="adnMsg" aria-live="polite" style="color:var(--teal-luz);margin-top:12px"></p>
          <button class="btn btn-sec btn-chico" id="otra">Otra cadena</button>
        </div>`;
      const pintar = () => {
        $("#fila1").innerHTML = cadena.map((b, i) => `<span class="base ${b} ${i === turno ? "turno" : ""}">${b}</span>`).join("");
        $("#fila2").innerHTML = puestos.map((b) => `<span class="base ${b || "vacia"}">${b || "·"}</span>`).join("");
        $("#adnMsg").textContent = turno >= 8 ? "¡Cadena completa! A con T, C con G." : "";
      };
      $$(".tecla", zona).forEach((t) => t.addEventListener("click", () => {
        if (turno >= 8) return;
        if (t.dataset.b === PAR[cadena[turno]]) { puestos[turno] = t.dataset.b; turno++; pintar(); }
        else {
          const casilla = $$("#fila2 .base")[turno];
          casilla.classList.remove("mal"); void casilla.offsetWidth; casilla.classList.add("mal");
          $("#adnMsg").textContent = `${cadena[turno]} no va con ${t.dataset.b}. Intenta otra.`;
        }
      }));
      $("#otra").addEventListener("click", nueva);
      nueva();
    },

    /* 05 · Así empieza todo: arma el ADN + experimento de Miller-Urey */
    vida(zona, e) {
      const V = e.vida, IMG = V.imagenes;
      const PAR = { A: "T", T: "A", C: "G", G: "C" };
      let tab = "adn";
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">${esc(V.titulo)}</p>
          <div class="tabs" role="group" aria-label="Tema">
            <button class="chip" data-vtab="adn">ADN</button>
            <button class="chip" data-vtab="origen">Origen de la vida</button>
          </div>
          <div id="vdZona"></div>
        </div>`;

      const arrastrable = (el, { mover, soltar, empezar }) => {
        let x0 = 0, y0 = 0, activo = false;
        el.addEventListener("pointerdown", (ev) => {
          activo = true; x0 = ev.clientX; y0 = ev.clientY;
          el.setPointerCapture(ev.pointerId); el.classList.add("arrastrando");
          if (empezar) empezar(ev);
        });
        el.addEventListener("pointermove", (ev) => { if (activo) mover(ev.clientX - x0, ev.clientY - y0, ev); });
        const fin = (ev) => { if (!activo) return; activo = false; el.classList.remove("arrastrando"); if (soltar) soltar(ev); };
        el.addEventListener("pointerup", fin);
        el.addEventListener("pointercancel", fin);
      };
      const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; };
      const info = (t) => `<h4>${esc(t.titulo)}</h4><p>${esc(t.texto)}</p>`;
      const base = (b) => `<img src="${IMG["base" + b]}" alt="" draggable="false"><b>${b}</b>`;

      /* ---------- Pestaña ADN: arma la escalera ---------- */
      const pintarADN = () => {
        const A = V.adn, izq = A.cadena.split(""), bandeja = A.bandeja.split("");
        $("#vdZona").innerHTML = `
          <p class="ayuda" id="vdAyuda">${esc(A.ayuda)}</p>
          <div class="vd-regla"><span class="b-A">A</span>↔<span class="b-T">T</span><i></i><span class="b-C">C</span>↔<span class="b-G">G</span></div>
          <div class="fn-escena vd-escena vd-adn">
            <div class="vd-escalera">
              <i class="vd-espina e1"></i><i class="vd-espina e2"></i>
              ${izq.map((b, i) => `
                <div class="vd-base fija b-${b}" style="--f:${i}">${base(b)}</div>
                <div class="vd-hueco" data-i="${i}" data-quiere="${PAR[b]}" style="--f:${i}"></div>`).join("")}
            </div>
            ${bandeja.map((b, i) => `<div class="vd-base suelta b-${b}" data-b="${b}" style="--f:${i}">${base(b)}</div>`).join("")}
            <img class="vd-helice" src="${IMG.helice}" alt="Doble hélice del ADN">
          </div>
          <div class="info-org" id="vdInfo">${info(A.inicio)}</div>
          <p class="fn-pie"><span>${esc(A.pie)}</span><button class="fn-repetir" id="vdRep" hidden>↺ Repetir</button></p>`;
        $("#vdRep").addEventListener("click", pintarADN);
        const esc_ = $(".vd-escena", zona), huecos = $$(".vd-hueco", esc_);
        let puestas = 0;
        $$(".vd-base.suelta", esc_).forEach((p) => {
          let movio = false;
          const mio = () => huecos.find((h) => !h.classList.contains("lleno") && h.dataset.quiere === p.dataset.b);
          const masCerca = () => {
            const [x, y] = centro(p); let mejor = null, dmin = Infinity;
            huecos.forEach((h) => { if (h.classList.contains("lleno")) return; const [hx, hy, hw] = centro(h); const d = Math.hypot(x - hx, y - hy); if (d < hw * .9 && d < dmin) { dmin = d; mejor = h; } });
            return mejor;
          };
          const poner = (h) => {
            p.style.transform = ""; h.classList.add("lleno"); h.classList.remove("cerca");
            p.classList.add("puesta"); p.style.setProperty("--f", h.dataset.i);
            puestas++;
            if (puestas === huecos.length) setTimeout(() => {
              esc_.classList.add("hecho");
              $("#vdAyuda").textContent = A.ayudaListo;
              $("#vdInfo").innerHTML = info(A.listo);
              $("#vdRep").hidden = false;
            }, 600);
          };
          arrastrable(p, {
            empezar: () => { movio = false; },
            mover: (dx, dy) => {
              if (p.classList.contains("puesta")) return;
              if (Math.hypot(dx, dy) > 6) movio = true;
              p.style.transform = `translate(${dx}px, ${dy}px)`;
              const c = masCerca();
              huecos.forEach((h) => h.classList.toggle("cerca", h === c && h.dataset.quiere === p.dataset.b));
            },
            soltar: () => {
              if (p.classList.contains("puesta")) return;
              const c = masCerca();
              if (!movio) { const h = mio(); if (h) poner(h); return; } // tocar sin arrastrar: se coloca sola (útil en el proyector)
              if (c && c.dataset.quiere === p.dataset.b) poner(c);
              else {
                p.style.transform = ""; huecos.forEach((h) => h.classList.remove("cerca"));
                if (c) { p.classList.add("fallo"); setTimeout(() => p.classList.remove("fallo"), 400); $("#vdAyuda").textContent = `${p.dataset.b} no va con ${PAR[c.dataset.quiere]}. Revisa la regla de arriba.`; }
              }
            }
          });
        });
      };

      /* ---------- Pestaña Origen: experimento de Miller-Urey ---------- */
      const pintarOrigen = () => {
        const O = V.origen, G = O.gases;
        $("#vdZona").innerHTML = `
          <p class="ayuda" id="vdAyuda">${esc(O.ayuda)}</p>
          <div class="fn-escena vd-escena vd-origen" data-etapa="0">
            <div class="vd-matraz">
              <img src="${IMG.matraz}" alt="Matraz" draggable="false">
              ${G.map((g, i) => `<img class="vd-dentro d${i}" src="${IMG[g.img]}" alt="" style="--i:${i}">`).join("")}
              <svg class="vd-rayos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <polyline points="41,44 37,48 43,50 36,55 42,57"/><polyline points="58.5,44 63,48 57,51 64,55 58,58"/>
                <polyline points="41,44 46,46 50,44 54,47 58.5,44"/>
              </svg>
              ${[0, 1, 2].map((i) => `<img class="vd-amino a${i}" src="${IMG.aminoacido}" alt="" style="--i:${i}">`).join("")}
              <span class="vd-chispa c1"></span><span class="vd-chispa c2"></span>
            </div>
            ${G.map((g, i) => `
              <div class="vd-gas g${i}" data-i="${i}">
                <img src="${IMG[g.img]}" alt="${esc(g.nombre)}" draggable="false"><span>${esc(g.nombre)}</span>
              </div>`).join("")}
            <span class="vd-cuenta" id="vdCuenta">0 / ${G.length} gases</span>
          </div>
          <div class="info-org" id="vdInfo">${info(O.etapas[0])}</div>
          <p class="fn-pie"><span>${esc(O.pie)}</span><button class="fn-repetir" id="vdRep" hidden>↺ Repetir</button></p>`;
        $("#vdRep").addEventListener("click", pintarOrigen);
        const esc_ = $(".vd-escena", zona), matraz = $(".vd-matraz", esc_);
        let dentro = 0, etapa = 0;
        const irA = (n) => {
          etapa = n; esc_.dataset.etapa = n;
          $("#vdAyuda").textContent = O.ayudas[n];
          $("#vdInfo").innerHTML = info(O.etapas[n]);
          $("#vdRep").hidden = n < 2;
        };
        $$(".vd-gas", esc_).forEach((g) => {
          let movio = false;
          const meter = () => {
            g.style.transform = ""; g.classList.add("puesto"); matraz.classList.remove("cerca");
            esc_.classList.add("con" + g.dataset.i);
            dentro++; $("#vdCuenta").textContent = `${dentro} / ${G.length} gases`;
            if (dentro === G.length) setTimeout(() => irA(1), 500);
          };
          const sobre = () => { const [x, y] = centro(g), r = matraz.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };
          arrastrable(g, {
            empezar: () => { movio = false; },
            mover: (dx, dy) => {
              if (g.classList.contains("puesto")) return;
              if (Math.hypot(dx, dy) > 6) movio = true;
              g.style.transform = `translate(${dx}px, ${dy}px)`;
              matraz.classList.toggle("cerca", sobre());
            },
            soltar: () => {
              if (g.classList.contains("puesto")) return;
              if (!movio || sobre()) meter();
              else { g.style.transform = ""; matraz.classList.remove("cerca"); }
            }
          });
        });
        matraz.addEventListener("click", () => {
          if (etapa !== 1) return;
          esc_.classList.add("rayos");
          setTimeout(() => { esc_.classList.remove("rayos"); irA(2); }, 1600);
        });
      };

      const pintar = () => {
        $$("[data-vtab]", zona).forEach((b) => b.setAttribute("aria-pressed", b.dataset.vtab === tab));
        if (tab === "adn") pintarADN(); else pintarOrigen();
      };
      $$("[data-vtab]", zona).forEach((b) => b.addEventListener("click", () => { tab = b.dataset.vtab; pintar(); }));
      pintar();
    },

    /* 06 · Ciencia y fe: 4 modelos de Barbour + científicos de fe */
    fe(zona, e) {
      const F = e.fe, IMG = F.imagenes;
      let tab = "modelos";
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">${esc(F.titulo)}</p>
          <div class="tabs" role="group" aria-label="Tema">
            <button class="chip" data-ftab="modelos">Los 4 modelos</button>
            <button class="chip" data-ftab="cientificos">Científicos de fe</button>
          </div>
          <div id="feZona"></div>
        </div>`;

      /* ---------- Pestaña 1: los 4 modelos de Barbour (arrastra las esferas) ---------- */
      const pintarModelos = () => {
        const M = F.modelos;
        const POS = { conflicto: [39, 61], independencia: [20, 80], dialogo: [34, 66], integracion: [44, 56] };
        const modeloDe = (d) => (d < 14 ? "integracion" : d < 26 ? "conflicto" : d < 45 ? "dialogo" : "independencia");
        let x = [28, 72], actual = "";
        $("#feZona").innerHTML = `
          <p class="ayuda">${esc(M.ayuda)}</p>
          <div class="chips fe-chips">${M.lista.map((m) => `<button class="chip" data-modelo="${m.id}" aria-pressed="false">${esc(m.nombre)}</button>`).join("")}</div>
          <div class="fn-escena fe-escena" data-m="">
            <span class="fe-halo"></span>
            <svg class="fe-rayo" viewBox="0 0 40 60" aria-hidden="true"><path d="M24 2 L6 34 H19 L14 58 L34 22 H21 Z"/></svg>
            ${[0, 1].map((i) => `
              <div class="fe-orbe o${i + 1}" data-i="${i}">
                <span class="fe-anillo"></span>
                <span class="fe-burbuja">${esc(M.preguntas[i])}</span>
                <img src="${i ? IMG.religion : IMG.ciencia}" alt="${i ? "Religión" : "Ciencia"}" draggable="false">
                <span class="fe-nombre">${i ? "Religión" : "Ciencia"}</span>
              </div>`).join("")}
            <span class="fe-union">${esc(M.union)}</span>
            <span class="fe-pista">← Arrastra las esferas →</span>
          </div>
          <div class="info-org" id="feInfo"><h4>${esc(M.inicio.titulo)}</h4><p>${esc(M.inicio.texto)}</p></div>
          <p class="fn-pie"><span>${esc(M.pie)}</span></p>`;
        const esc_ = $(".fe-escena", zona), orbes = $$(".fe-orbe", esc_);
        const pintarX = () => {
          orbes.forEach((o, i) => o.style.left = x[i] + "%");
          esc_.style.setProperty("--mid", (x[0] + x[1]) / 2 + "%");
        };
        const ponerModelo = (id) => {
          if (id === actual) return;
          actual = id; esc_.dataset.m = id;
          const m = M.lista.find((k) => k.id === id);
          $$(".fe-chips .chip", zona).forEach((c) => c.setAttribute("aria-pressed", c.dataset.modelo === id));
          $("#feInfo").innerHTML = `<h4>${esc(m.nombre)}</h4><p class="fn-lugar">${esc(m.frase)}</p><p>${esc(m.texto)}</p>`;
        };
        $$(".fe-chips .chip", zona).forEach((c) => c.addEventListener("click", () => {
          x = POS[c.dataset.modelo].slice(); pintarX(); ponerModelo(c.dataset.modelo);
        }));
        orbes.forEach((o, i) => {
          let x0 = 0, inicio = 0, activo = false;
          o.addEventListener("pointerdown", (ev) => {
            activo = true; x0 = ev.clientX; inicio = x[i];
            o.setPointerCapture(ev.pointerId); o.classList.add("arrastrando"); esc_.classList.add("tocada");
          });
          o.addEventListener("pointermove", (ev) => {
            if (!activo) return;
            const w = esc_.getBoundingClientRect().width;
            x[i] = Math.max(12, Math.min(88, inicio + (ev.clientX - x0) / w * 100));
            pintarX(); ponerModelo(modeloDe(Math.abs(x[1] - x[0])));
          });
          const fin = () => {
            if (!activo) return; activo = false; o.classList.remove("arrastrando");
            if (actual) { x = POS[actual].slice(); pintarX(); } // se acomodan solas en la pose del modelo
          };
          o.addEventListener("pointerup", fin); o.addEventListener("pointercancel", fin);
        });
        pintarX();
      };

      /* ---------- Pestaña 2: científicos de fe (tarjetas que se voltean) ---------- */
      const pintarCientificos = () => {
        const C = F.cientificos;
        $("#feZona").innerHTML = `
          <p class="ayuda">${esc(C.ayuda)}</p>
          <div class="fe-cartas">${C.lista.map((c) => `
            <button class="fe-carta" aria-pressed="false">
              <span class="fe-cara frente">
                <img src="${IMG[c.img]}" alt="" draggable="false">
                <span class="fe-txt"><small>${esc(c.area)}</small><b>${esc(c.nombre)}</b></span>
              </span>
              <span class="fe-cara atras">
                <small>${esc(c.area)}</small><b>${esc(c.nombre)}</b>
                <span>${esc(c.texto)}</span>
              </span>
            </button>`).join("")}</div>
          <p class="fn-pie"><span>${esc(C.pie)}</span></p>`;
        $$(".fe-carta", zona).forEach((c) => c.addEventListener("click", () => {
          c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true");
        }));
      };

      const pintar = () => {
        $$("[data-ftab]", zona).forEach((b) => b.setAttribute("aria-pressed", b.dataset.ftab === tab));
        if (tab === "modelos") pintarModelos(); else pintarCientificos();
      };
      $$("[data-ftab]", zona).forEach((b) => b.addEventListener("click", () => { tab = b.dataset.ftab; pintar(); }));
      pintar();
    },

    /* 06 · Modelos de Barbour */
    modelos(zona, e) {
      const M = e.modelos;
      zona.innerHTML = `
        <div class="vidrio">
          <p class="vidrio-t">${esc(M.titulo)}</p>
          <p class="ayuda">Toca un modelo</p>
          <div class="modelos">${M.items.map((m, i) => `<button class="modelo" data-i="${i}" aria-pressed="false">${esc(m.t)}</button>`).join("")}</div>
          <div class="info-org" id="infoModelo" aria-live="polite"><p>Hay cuatro formas de entender la relación entre ciencia y religión.</p></div>
        </div>`;
      $$(".modelo", zona).forEach((b) => b.addEventListener("click", () => {
        $$(".modelo", zona).forEach((x) => x.setAttribute("aria-pressed", x === b));
        const m = M.items[+b.dataset.i];
        $("#infoModelo").innerHTML = `<h4>${esc(m.t)}</h4><p>${esc(m.d)}</p>`;
      }));
    },

    /* 07 · Cierre: reto final con nombre + podio en vivo + fuentes */
    cierre(zona, e) {
      const R = e.reto, Q = R.preguntas;
      const URL_CANAL = "https://ntfy.sh/" + encodeURIComponent(R.canal);
      const modelo = C.modelo3d && C.modelo3d.archivo;
      // Identificador del dispositivo (para no contar dos veces al mismo)
      let idDisp = leer("expo_id");
      if (!idDisp) { idDisp = Math.random().toString(36).slice(2, 10); guardar("expo_id", idDisp); }
      zona.innerHTML = `
        ${expositor ? `<div class="vidrio" id="podio"></div>` : ""}
        <div class="vidrio" id="quiz" ${expositor ? 'style="margin-top:18px"' : ""}></div>
        ${modelo ? `<div class="vidrio" style="margin-top:18px"><p class="vidrio-t">La célula en 3D</p><p class="ayuda">${esc(C.modelo3d.texto)}</p>
          <model-viewer class="visor3d" src="${esc(C.modelo3d.archivo)}" ar ar-modes="webxr scene-viewer quick-look" camera-controls auto-rotate shadow-intensity="1"></model-viewer></div>` : ""}
        <details class="vidrio fuentes-caja" style="margin-top:18px">
          <summary class="vidrio-t">Ver fuentes</summary>
          <ul class="fuentes">${C.fuentes.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          ${expositor && C.pendienteFuentes ? `<p class="pendiente">Pendiente: ${esc(C.pendienteFuentes)}</p>` : ""}
        </details>`;
      if (modelo && !document.querySelector("script[data-mv]")) {
        const s = document.createElement("script");
        s.type = "module"; s.dataset.mv = "1";
        s.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
        document.head.appendChild(s);
      }

      /* ---------- Expositor: podio en vivo ---------- */
      if (expositor) {
        const box = $("#podio");
        let desde = leer("expo_desde") || 0, lista = new Map();
        const pintarPodio = () => {
          // De cada dispositivo cuenta su primer intento después de "desde"
          const todos = [...lista.values()].map((v) => v.filter((r) => r.t >= desde).sort((a, b) => a.t - b.t)[0]).filter(Boolean);
          const perfectos = todos.filter((r) => r.p === Q.length).sort((a, b) => a.t - b.t);
          const medallas = ["🥇", "🥈", "🥉"];
          box.innerHTML = `
            <p class="vidrio-t">${esc(R.tituloPodio)}</p>
            <p class="ayuda">Los primeros ${R.premios} en sacar ${Q.length}/${Q.length}. Se actualiza solo.</p>
            <ol class="podio">${Array.from({ length: R.premios }, (_, k) => {
              const r = perfectos[k];
              return `<li class="${r ? "lleno" : ""}"><span class="podio-m">${medallas[k] || k + 1}</span>
                <span class="podio-n">${r ? esc(r.n) : "Esperando…"}</span>
                <span class="podio-h">${r ? esc(hora(r.t)) : ""}</span></li>`;
            }).join("")}</ol>
            <p class="podio-cuenta"><b>${todos.length}</b> ya terminaron · <b>${perfectos.length}</b> con ${Q.length}/${Q.length}</p>
            <p class="podio-estado" id="podioEstado"></p>
            <button class="btn btn-sec btn-chico" id="podioReset">Reiniciar podio</button>`;
          $("#podioReset").addEventListener("click", () => abrirModal("¿Reiniciar el podio?", "Se ignoran los resultados anteriores a este momento. Úsalo antes de empezar la expo de verdad.", "Reiniciar", () => {
            desde = Date.now(); guardar("expo_desde", desde); pintarPodio();
          }));
        };
        pintarPodio();
        try {
          const fuente = new EventSource(URL_CANAL + "/sse?since=all");
          fuente.onopen = () => { const s = $("#podioEstado"); if (s) s.textContent = "● Conectado"; };
          fuente.onerror = () => { const s = $("#podioEstado"); if (s) s.textContent = "Sin conexión. Reintentando…"; };
          fuente.onmessage = (ev) => {
            try {
              const r = JSON.parse(JSON.parse(ev.data).message);
              if (!r || !r.id || r.k || r.p === undefined) return; // solo resultados del reto
              const previos = lista.get(r.id) || [];
              previos.push({ n: String(r.n || "Sin nombre").slice(0, 40), p: +r.p, t: +r.t });
              lista.set(r.id, previos);
              pintarPodio();
            } catch (err) {}
          };
          // Cierra la conexión al cambiar de estación
          const vigilar = setInterval(() => { if (!document.body.contains(box)) { fuente.close(); clearInterval(vigilar); } }, 2000);
        } catch (err) {}
      }

      /* ---------- Preguntas ---------- */
      let i = 0, puntos = 0, contestada = false;
      let estado = leer("expo_reto"); // { puntos, t, enviado }
      const box = $("#quiz");

      const enviar = () => {
        if (!estado || estado.enviado) return;
        fetch(URL_CANAL, { method: "POST", body: JSON.stringify({ n: leer("expo_nombre"), p: estado.puntos, t: estado.t, id: idDisp }) })
          .then((r) => { if (r.ok) { estado.enviado = true; guardar("expo_reto", estado); const s = $("#envio"); if (s) s.textContent = "✓ Tu resultado ya le llegó al equipo"; } else throw 0; })
          .catch(() => { const s = $("#envio"); if (s) s.textContent = "Sin conexión: enséñale esta pantalla al equipo."; });
      };

      const pintarFinal = () => {
        const perfecto = estado.puntos === Q.length;
        box.innerHTML = `
          <p class="vidrio-t">${perfecto ? `¡Perfecto, ${esc(leer("expo_nombre"))}!` : `Sacaste ${estado.puntos} de ${Q.length}`}</p>
          <p class="reto-hora">${perfecto ? `${Q.length}/${Q.length} · terminaste a las <b>${esc(hora(estado.t))}</b>` : esc(R.textoNoPerfecto)}</p>
          ${perfecto ? `<p class="ayuda">${esc(R.textoPerfecto)}</p>` : ""}
          <p class="reto-envio" id="envio">${estado.enviado ? "✓ Tu resultado ya le llegó al equipo" : "Enviando tu resultado…"}</p>
          <button class="fn-repetir" id="retoReset">Reiniciar en este dispositivo (solo pruebas)</button>`;
        $("#retoReset").addEventListener("click", () => abrirModal("¿Reiniciar el reto en este dispositivo?", "Solo para pruebas. Si ya enviaste un resultado, el podio sigue contando el primero.", "Reiniciar", () => {
          localStorage.removeItem("expo_reto"); estado = null; i = 0; puntos = 0; contestada = false; pintar();
        }));
        enviar();
      };

      const pedirNombre = () => {
        box.innerHTML = `
          <p class="vidrio-t">${esc(R.titulo)}</p>
          <p class="ayuda">${esc(R.pideNombre)}</p>
          <label class="campo campo-nombre"><span>Nombre</span><input type="text" id="retoNombre" maxlength="40" autocomplete="name" value="${esc(leer("expo_nombre") || "")}"></label>
          <button class="btn" id="retoEmpezar" style="margin-top:14px">Empezar el reto →</button>
          <p class="aviso" id="retoAviso" aria-live="polite"></p>`;
        $("#retoEmpezar").addEventListener("click", () => {
          const n = $("#retoNombre").value.trim();
          if (n.length < 2) { $("#retoAviso").textContent = "Escribe tu nombre para entrar al podio."; return; }
          guardar("expo_nombre", n); pintar(true);
        });
      };

      const pintar = (yaConNombre) => {
        if (!expositor && estado) return pintarFinal();
        if (!expositor && i === 0 && !yaConNombre && !contestada) return pedirNombre();
        if (i >= Q.length) {
          if (expositor) {
            box.innerHTML = `<p class="vidrio-t">¡Listo!</p><p class="ayuda">Revisemos el podio y a los ganadores del bingo.</p>
              <button class="btn btn-sec" id="repetir">Volver a proyectar</button>`;
            $("#repetir").addEventListener("click", () => { i = 0; pintar(true); });
            return;
          }
          estado = { puntos, t: Date.now(), enviado: false }; guardar("expo_reto", estado);
          return pintarFinal();
        }
        const q = Q[i];
        box.innerHTML = `
          <p class="vidrio-t">${esc(R.titulo)}</p>
          <p class="quiz-cuenta">Pregunta ${i + 1} de ${Q.length} <span class="reto-est">${esc(q.est || "")}</span></p>
          <p class="quiz-p">${esc(q.p)}</p>
          <div class="opciones">${q.o.map((o, k) => `<button class="opcion" data-k="${k}">${esc(o)}</button>`).join("")}</div>
          <div class="quiz-pie">
            ${expositor ? `<button class="btn btn-sec" id="revelar">Revelar respuesta</button>` : `<span class="quiz-cuenta">Aciertos: ${puntos}</span>`}
            <button class="btn" id="sig" ${expositor ? "" : "disabled"}>${i === Q.length - 1 ? "Terminar" : "Siguiente →"}</button>
          </div>`;
        const mostrar = (elegida) => {
          contestada = true;
          $$(".opcion", box).forEach((b) => {
            const k = +b.dataset.k;
            if (k === q.r) b.classList.add("bien");
            else if (k === elegida) b.classList.add("mal");
            b.disabled = true;
          });
          $("#sig").disabled = false;
        };
        $$(".opcion", box).forEach((b) => b.addEventListener("click", () => {
          if (contestada || expositor) return;
          const k = +b.dataset.k;
          if (k === q.r) puntos++;
          mostrar(k);
          $(".quiz-pie .quiz-cuenta", box).textContent = `Aciertos: ${puntos}`;
        }));
        if (expositor) $("#revelar").addEventListener("click", () => mostrar(-1));
        $("#sig").addEventListener("click", () => { i++; contestada = false; pintar(true); });
      };
      pintar();
    }
  };

  /* ---------- Dibujos temporales de la pantalla dividida ----------
     Se ven mientras no pongas tus imágenes en contenido.js → dividida. */
  const CONTORNO = "M200 28C292 26 368 82 370 150C372 222 296 274 204 274C112 276 30 224 30 152C28 82 108 30 200 28Z";
  const SVG_ESTRUCTURA = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill="#2A0C33"/>
      <path d="${CONTORNO}" fill="rgba(107,47,176,.45)" stroke="#E46AD8" stroke-width="5"/>
      <circle cx="196" cy="150" r="52" fill="#7A1F74" stroke="#E46AD8" stroke-width="3"/>
      <circle cx="186" cy="142" r="15" fill="#16051B" opacity=".7"/>
      <g transform="translate(300 196) rotate(24)"><ellipse rx="34" ry="15" fill="#2E7C86" stroke="#7FD0DA" stroke-width="2.5"/><path d="M-24 0l6-8l6 16l6-16l6 16l6-16l6 16l6-8" fill="none" stroke="#C9F2F6" stroke-width="2"/></g>
      <g transform="translate(96 108) rotate(-20)"><ellipse rx="30" ry="13" fill="#2E7C86" stroke="#7FD0DA" stroke-width="2.5"/></g>
      <path d="M262 92q14 9 0 18q-14 9 0 18q14 9 0 18q-14 9 0 18" fill="none" stroke="#7FD0DA" stroke-width="5" stroke-linecap="round"/>
      <path d="M86 196q30-18 60 0M90 208q26-14 52 0M94 220q22-10 44 0" fill="none" stroke="#E46AD8" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  const hexa = (x, y, r) => { let d = ""; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; d += (i ? "L" : "M") + (x + r * Math.cos(a)).toFixed(1) + " " + (y + r * Math.sin(a)).toFixed(1); } return d + "Z"; };
  const cadena = (pts, color) => pts.map(([x, y], i) => `${i ? `<line x1="${pts[i - 1][0]}" y1="${pts[i - 1][1]}" x2="${x}" y2="${y}" stroke="${color}" stroke-width="2"/>` : ""}<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`).join("");
  const SVG_MOLECULAS = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill="#0E2A30"/>
      <path d="${CONTORNO}" fill="none" stroke="#7FD0DA" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>
      ${Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; const x = 200 + Math.cos(a) * 168, y = 151 + Math.sin(a) * 120; const x2 = 200 + Math.cos(a) * 152, y2 = 151 + Math.sin(a) * 106; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#B79BFF"/><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#B79BFF" stroke-width="1.5"/>`; }).join("")}
      ${[[110, 110], [128, 120], [290, 110], [112, 196], [300, 186], [250, 222]].map(([x, y]) => `<path d="${hexa(x, y, 11)}" fill="none" stroke="#7FD0DA" stroke-width="2.5"/>`).join("")}
      ${cadena([[150, 222], [166, 212], [182, 226], [198, 214], [214, 228], [230, 216]], "#E46AD8")}
      ${cadena([[250, 80], [264, 92], [262, 110], [276, 122], [272, 140]], "#E46AD8")}
      <g transform="translate(196 150)">
        <circle r="52" fill="none" stroke="#7FD0DA" stroke-width="1.5" stroke-dasharray="3 6"/>
        <path d="M-34 -14C-17 -34 0 34 17 14S34 -14 34 -14" fill="none" stroke="#FF8FD8" stroke-width="3"/>
        <path d="M-34 14C-17 34 0 -34 17 -14S34 14 34 14" fill="none" stroke="#B79BFF" stroke-width="3"/>
        ${[-26, -13, 0, 13, 26].map((x) => `<line x1="${x}" y1="-9" x2="${x}" y2="9" stroke="#C7B3CF" stroke-width="2"/>`).join("")}
      </g>
    </svg>`;

  /* ---------- Dibujos de las 4 biomoléculas (estación 03) ---------- */
  const hexM = (x, y, r) => { let d = ""; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; d += (i ? "L" : "M") + (x + r * Math.cos(a)).toFixed(1) + " " + (y + r * Math.sin(a)).toFixed(1); } return d + "Z"; };
  const MOLECULAS = {
    carbohidrato: `<svg viewBox="0 0 200 130" aria-hidden="true">
      <g fill="none" stroke="#7FD0DA" stroke-width="4" stroke-linejoin="round" filter="url(#brillo)">
        ${[[38, 72], [100, 58], [162, 72]].map(([x, y]) => `<path d="${hexM(x, y, 24)}"/>`).join("")}
        <path d="M62 66 L76 62 M124 62 L138 66"/>
      </g>
      ${[[38, 72], [100, 58], [162, 72]].map(([x, y]) => `<circle cx="${x + 26}" cy="${y - 20}" r="5" fill="#C9F2F6"/>`).join("")}
    </svg>`,
    lipido: `<svg viewBox="0 0 200 130" aria-hidden="true">
      <g filter="url(#brillo)">
        ${[52, 100, 148].map((x) => `
          <path d="M${x - 7} 48 q-6 14 0 28 t0 28 M${x + 7} 48 q6 14 0 28 t0 28" fill="none" stroke="#E6DAFF" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="${x}" cy="34" r="17" fill="#B79BFF"/>`).join("")}
      </g>
    </svg>`,
    proteina: `<svg viewBox="0 0 200 130" aria-hidden="true">
      <g filter="url(#brillo)">
        ${(() => { const p = [[22, 94], [44, 78], [62, 96], [80, 74], [98, 92], [104, 64], [86, 44], [106, 28], [128, 40], [140, 64], [158, 48], [178, 62]]; return p.map(([x, y], i) => `${i ? `<line x1="${p[i - 1][0]}" y1="${p[i - 1][1]}" x2="${x}" y2="${y}" stroke="#F4B8EE" stroke-width="3"/>` : ""}`).join("") + p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${["#E46AD8", "#FF8FD8", "#B79BFF"][i % 3]}"/>`).join(""); })()}
      </g>
    </svg>`,
    nucleico: `<svg viewBox="0 0 200 130" aria-hidden="true">
      <g filter="url(#brillo)">
        ${(() => { let r = ""; const c = ["#FF8FD8", "#7FD0DA", "#B79BFF", "#C9D23A"]; for (let i = 0; i <= 16; i++) { const x = 16 + i * 10.5, a = i / 16 * Math.PI * 3, y1 = 65 + Math.sin(a) * 34, y2 = 65 - Math.sin(a) * 34; if (Math.abs(Math.sin(a)) > .25) r += `<line x1="${x}" y1="${y1.toFixed(1)}" x2="${x}" y2="${y2.toFixed(1)}" stroke="${c[i % 4]}" stroke-width="3.5"/>`; } return r; })()}
        <path d="${(() => { let d = ""; for (let i = 0; i <= 64; i++) { const x = 16 + i * 2.625, y = 65 + Math.sin(i / 64 * Math.PI * 3) * 34; d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return d; })()}" fill="none" stroke="#FF8FD8" stroke-width="4.5" stroke-linecap="round"/>
        <path d="${(() => { let d = ""; for (let i = 0; i <= 64; i++) { const x = 16 + i * 2.625, y = 65 - Math.sin(i / 64 * Math.PI * 3) * 34; d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); } return d; })()}" fill="none" stroke="#B79BFF" stroke-width="4.5" stroke-linecap="round"/>
      </g>
    </svg>`
  };

  /* ---------- Dibujos de la célula (SVG) ----------
     Cada organelo es un <g class="org" data-org="..."> y tiene un punto
     brillante (.hot) encima. Si cambias un organelo aquí, su texto se
     edita en contenido.js → celula.organelos. */
  const hot = (org, x, y) => `<g data-org="${org}"><circle class="hot" cx="${x}" cy="${y}" r="9"/><circle class="hot-c" cx="${x}" cy="${y}" r="3.5"/></g>`;
  const ribos = (pts) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#F4EAF7"/>`).join("");
  const defs = `<defs>
      <radialGradient id="gCito" cx="45%" cy="40%"><stop offset="0" stop-color="#6B2FB0" stop-opacity=".55"/><stop offset="1" stop-color="#4A1450" stop-opacity=".55"/></radialGradient>
      <radialGradient id="gNuc" cx="40%" cy="35%"><stop offset="0" stop-color="#A8259C"/><stop offset="1" stop-color="#4A1450"/></radialGradient>
    </defs>`;
  const mito = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="32" ry="15" fill="#2E7C86" stroke="#7FD0DA" stroke-width="2.5"/><path d="M-22 0 l6 -8 l6 16 l6 -16 l6 16 l6 -16 l6 16 l6 -8" fill="none" stroke="#C9F2F6" stroke-width="2"/></g>`;

  const DIBUJOS = {
    animal: {
      orgs: ["membrana", "citoplasma", "nucleo", "mitocondria", "ribosomas", "re", "golgi", "lisosomas"],
      svg: `<svg class="celula-svg" viewBox="0 0 400 400" role="img" aria-label="Célula animal">${defs}
        <g class="org" data-org="citoplasma"><path d="M200 40C290 38 360 100 362 190C364 285 300 360 205 362C110 364 40 300 38 205C36 110 110 42 200 40Z" fill="url(#gCito)"/></g>
        <g class="org" data-org="membrana"><path d="M200 40C290 38 360 100 362 190C364 285 300 360 205 362C110 364 40 300 38 205C36 110 110 42 200 40Z" fill="none" stroke="#E46AD8" stroke-width="5"/><path d="M200 40C290 38 360 100 362 190C364 285 300 360 205 362C110 364 40 300 38 205C36 110 110 42 200 40Z" fill="none" stroke="transparent" stroke-width="18"/></g>
        <g class="org" data-org="re"><path d="M262 132q16 10 0 20q-16 10 0 20q16 10 0 20q-16 10 0 20q16 10 0 20" fill="none" stroke="#7FD0DA" stroke-width="5" stroke-linecap="round"/><path d="M282 128q16 12 0 24q-16 12 0 24q16 12 0 24q-16 12 0 24q16 12 0 24" fill="none" stroke="#7FD0DA" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>
        <g class="org" data-org="ribosomas">${ribos([[262, 142], [276, 162], [262, 186], [276, 208], [296, 150], [298, 196], [150, 92], [240, 300], [330, 250], [80, 250], [180, 330]])}</g>
        <g class="org" data-org="nucleo"><circle cx="190" cy="190" r="62" fill="url(#gNuc)" stroke="#E46AD8" stroke-width="3"/><circle cx="178" cy="182" r="17" fill="#16051B" opacity=".75"/><path d="M160 214q14 -12 28 0t28 0M154 160q18 -10 34 2" fill="none" stroke="#F4B8EE" stroke-width="2.5" stroke-linecap="round"/></g>
        <g class="org" data-org="golgi"><path d="M78 272q34 -22 68 0M82 284q30 -18 60 0M86 296q26 -14 52 0M90 308q22 -10 44 0" fill="none" stroke="#E46AD8" stroke-width="6" stroke-linecap="round"/></g>
        <g class="org" data-org="mitocondria">${mito(292, 288, 28)}${mito(112, 118, -22)}</g>
        <g class="org" data-org="lisosomas"><circle cx="246" cy="326" r="11" fill="#4A1450" stroke="#B79BFF" stroke-width="3"/><circle cx="318" cy="210" r="9" fill="#4A1450" stroke="#B79BFF" stroke-width="3"/></g>
        ${hot("membrana", 361, 192)}${hot("citoplasma", 92, 196)}${hot("nucleo", 212, 224)}${hot("re", 290, 236)}${hot("golgi", 112, 262)}${hot("mitocondria", 292, 288)}${hot("lisosomas", 246, 326)}${hot("ribosomas", 150, 92)}
      </svg>`
    },
    vegetal: {
      orgs: ["pared", "membrana", "citoplasma", "nucleo", "vacuola", "cloroplasto", "mitocondria", "ribosomas"],
      svg: `<svg class="celula-svg" viewBox="0 0 400 400" role="img" aria-label="Célula vegetal">${defs}
        <g class="org" data-org="pared"><rect x="36" y="46" width="328" height="308" rx="22" fill="none" stroke="#4FA3AE" stroke-width="12"/></g>
        <g class="org" data-org="citoplasma"><rect x="54" y="64" width="292" height="272" rx="14" fill="url(#gCito)"/></g>
        <g class="org" data-org="membrana"><rect x="54" y="64" width="292" height="272" rx="14" fill="none" stroke="#E46AD8" stroke-width="4"/></g>
        <g class="org" data-org="vacuola"><rect x="140" y="120" width="180" height="160" rx="60" fill="rgba(183,155,255,.18)" stroke="#B79BFF" stroke-width="3"/></g>
        <g class="org" data-org="nucleo"><circle cx="100" cy="112" r="32" fill="url(#gNuc)" stroke="#E46AD8" stroke-width="3"/><circle cx="94" cy="108" r="9" fill="#16051B" opacity=".75"/></g>
        <g class="org" data-org="cloroplasto">${[[96, 200, 70], [100, 290, -10], [190, 310, 5], [300, 310, -15], [320, 92, 10]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="26" ry="13" fill="#2E7C86" stroke="#7FD0DA" stroke-width="2.5"/><path d="M-14 -5v10M-6 -6v12M2 -6v12M10 -5v10" stroke="#C9F2F6" stroke-width="3"/></g>`).join("")}</g>
        <g class="org" data-org="mitocondria">${mito(220, 96, 8)}</g>
        <g class="org" data-org="ribosomas">${ribos([[150, 300], [250, 300], [70, 160], [330, 160], [330, 240], [270, 80]])}</g>
        ${hot("pared", 364, 200)}${hot("membrana", 200, 336)}${hot("citoplasma", 76, 246)}${hot("vacuola", 230, 200)}${hot("nucleo", 100, 112)}${hot("cloroplasto", 100, 290)}${hot("mitocondria", 220, 96)}${hot("ribosomas", 330, 160)}
      </svg>`
    },
    procariota: {
      orgs: ["pared", "membrana", "citoplasma", "nucleoide", "ribosomas"],
      svg: `<svg class="celula-svg" viewBox="0 0 400 400" role="img" aria-label="Célula procariota">${defs}
        <g class="org" data-org="pared"><rect x="50" y="124" width="300" height="152" rx="76" fill="none" stroke="#4FA3AE" stroke-width="12"/></g>
        <g class="org" data-org="citoplasma"><rect x="66" y="140" width="268" height="120" rx="60" fill="url(#gCito)"/></g>
        <g class="org" data-org="membrana"><rect x="66" y="140" width="268" height="120" rx="60" fill="none" stroke="#E46AD8" stroke-width="4"/></g>
        <g class="org" data-org="nucleoide"><path d="M150 200c10-30 40-30 50-6s40 26 52 -4s-30 -30 -46 -4s-36 40 -60 18s10 -40 34 -20" fill="none" stroke="#F4B8EE" stroke-width="4" stroke-linecap="round"/></g>
        <g class="org" data-org="ribosomas">${ribos([[100, 190], [112, 228], [290, 176], [300, 222], [270, 240], [130, 160], [240, 160]])}</g>
        ${hot("pared", 200, 124)}${hot("membrana", 200, 260)}${hot("citoplasma", 96, 210)}${hot("nucleoide", 200, 196)}${hot("ribosomas", 300, 222)}
      </svg>`
    }
  };

  /* ---------- Timer (expositor) ---------- */
  function pintarTimer() {
    const el = $("#timer"); if (!el) return;
    const m = Math.floor(timer.restante / 60), s = timer.restante % 60;
    el.textContent = `${m}:${String(s).padStart(2, "0")}`;
    el.classList.toggle("fin", timer.restante === 0);
    const b = $("#tPlay"); if (b) b.textContent = timer.corriendo ? "Pausar" : "Iniciar tiempo";
  }
  function alternarTimer() {
    if (timer.corriendo) { pararTimer(); pintarTimer(); return; }
    if (timer.restante === 0) timer.restante = C.bingo.minutos * 60;
    timer.corriendo = true;
    timer.id = setInterval(() => {
      timer.restante = Math.max(0, timer.restante - 1);
      if (timer.restante === 0) pararTimer();
      pintarTimer();
    }, 1000);
    pintarTimer();
  }
  function pararTimer() { clearInterval(timer.id); timer.corriendo = false; }

  /* ---------- Bingo: botón flotante y cartilla ---------- */
  function pintarBotonBingo() {
    const b = $("#bingoFlotante");
    const visible = !expositor && !!bingo.sellada && !bingo.saltado && actual > iEntrada;
    b.hidden = !visible;
    if (visible) b.textContent = `Mi bingo · ${bingo.tachadas.length}/${bingo.palabras.length}`;
  }
  function abrirBingo() {
    const p = $("#panelBingo");
    p.innerHTML = `
      <div class="hoja" role="dialog" aria-modal="true" aria-labelledby="tBingo">
        <h3 id="tBingo">Mi bingo</h3>
        <p class="ayuda">Toca una palabra cuando la escuches en la expo</p>
        <div class="cartilla">${bingo.palabras.map((w, i) => `<button class="casilla" data-i="${i}" aria-pressed="${bingo.tachadas.includes(i)}">${esc(w)}</button>`).join("")}</div>
        <div class="fila-btns"><button class="btn" id="cerrarBingo">Listo</button></div>
      </div>`;
    p.hidden = false;
    $$(".casilla", p).forEach((c) => c.addEventListener("click", () => {
      const i = +c.dataset.i;
      bingo.tachadas = bingo.tachadas.includes(i) ? bingo.tachadas.filter((x) => x !== i) : [...bingo.tachadas, i];
      c.setAttribute("aria-pressed", bingo.tachadas.includes(i));
      const completo = bingo.tachadas.length === bingo.palabras.length;
      if (completo && !bingo.completada) {
        bingo.completada = Date.now();
        avisar({ k: "bingoFin", n: leer("expo_nombre"), palabras: bingo.palabras, s: bingo.sellada, c: bingo.completada });
      }
      if (!completo) bingo.completada = null;
      guardar("expo_bingo", bingo);
      pintarBotonBingo();
      if (completo) mostrarGanador();
    }));
    $("#cerrarBingo").addEventListener("click", cerrarBingo);
    p.addEventListener("click", (ev) => { if (ev.target === p) cerrarBingo(); }, { once: true });
  }
  function cerrarBingo() { $("#panelBingo").hidden = true; }
  function mostrarGanador() {
    cerrarBingo();
    const m = $("#modal");
    m.innerHTML = `
      <div class="hoja ganador" role="dialog" aria-modal="true">
        <p class="ganador-t">¡BINGO!</p>
        ${leer("expo_nombre") ? `<p class="ganador-nombre">${esc(leer("expo_nombre"))}</p>` : ""}
        <div class="horas"><span>Lista sellada: ${esc(hora(bingo.sellada))}</span><span>Completada: ${esc(hora(bingo.completada))}</span></div>
        <div class="lista-sellada">${bingo.palabras.map((p) => `<span>${esc(p)}</span>`).join("")}</div>
        <p>Levanta la mano y enséñale esta pantalla al equipo. Para cobrar tu premio, explica una de tus palabras.</p>
        <div class="fila-btns" style="justify-content:center"><button class="btn" id="cerrarModal">Cerrar</button></div>
      </div>`;
    m.hidden = false;
    $("#cerrarModal").addEventListener("click", () => { m.hidden = true; });
  }

  /* ---------- Ventana de confirmación ---------- */
  function abrirModal(titulo, texto, accion, alConfirmar) {
    const m = $("#modal");
    m.innerHTML = `
      <div class="hoja" role="dialog" aria-modal="true">
        <h3>${esc(titulo)}</h3>
        <p>${esc(texto)}</p>
        <div class="fila-btns"><button class="btn btn-sec" id="mNo">Cancelar</button><button class="btn" id="mSi">${esc(accion)}</button></div>
      </div>`;
    m.hidden = false;
    $("#mNo").addEventListener("click", () => { m.hidden = true; });
    $("#mSi").addEventListener("click", () => { m.hidden = true; alConfirmar(); });
  }

  /* ---------- Avisos en vivo (alumnos → expositor) ----------
     Usa el mismo canal que el reto final (contenido.js → reto.canal). */
  const ESTRETO = EST.find((x) => x.reto);
  const CANAL = ESTRETO ? "https://ntfy.sh/" + encodeURIComponent(ESTRETO.reto.canal) : "";
  const idDispositivo = () => {
    let id = leer("expo_id");
    if (!id) { id = Math.random().toString(36).slice(2, 10); guardar("expo_id", id); }
    return id;
  };
  function avisar(datos) {
    if (!CANAL) return;
    try { fetch(CANAL, { method: "POST", body: JSON.stringify({ ...datos, id: idDispositivo() }) }).catch(() => {}); } catch (err) {}
  }
  function escuchar(alRecibir) {
    if (!CANAL || !window.EventSource) return null;
    try {
      const fuente = new EventSource(CANAL + "/sse?since=all");
      fuente.onmessage = (ev) => { try { alRecibir(JSON.parse(JSON.parse(ev.data).message)); } catch (err) {} };
      return fuente;
    } catch (err) { return null; }
  }

  // Alumno: si el expositor termina la expo, se borra todo y regresa a la portada
  if (!expositor) {
    escuchar((m) => {
      if (!m || m.k !== "reset" || m.rid === leer("expo_reset_hecho")) return;
      const b = leer("expo_bingo") || {}, r = leer("expo_reto") || {};
      const inicioAlumno = Math.min(...[b.sellada, r.t, leer("expo_inicio")].filter(Boolean), Infinity);
      guardar("expo_reset_hecho", m.rid);
      if (!(m.t > inicioAlumno)) return; // el reinicio es de antes de que esta persona empezara
      ["expo_bingo", "expo_reto", "expo_nombre", "expo_inicio"].forEach((k) => localStorage.removeItem(k));
      location.hash = ""; location.reload();
    });
    if (!leer("expo_inicio")) guardar("expo_inicio", Date.now());
  }

  // Expositor: panel de resultados (bingo + reto) y botón para terminar la expo
  const R_EXPO = { bingo: new Map(), reto: new Map() };
  let pestanaRes = "bingo";
  function pintarResultados() {
    const p = $("#panelResultados"); if (!p || p.hidden) return;
    const desde = leer("expo_desde") || 0;
    const bingos = [...R_EXPO.bingo.values()].filter((x) => x.s >= desde)
      .sort((a, b) => (a.c || Infinity) - (b.c || Infinity) || a.s - b.s);
    const retos = [...R_EXPO.reto.values()].map((v) => v.filter((x) => x.t >= desde).sort((a, b) => a.t - b.t)[0]).filter(Boolean)
      .sort((a, b) => b.p - a.p || a.t - b.t);
    const nTotal = ESTRETO ? ESTRETO.reto.preguntas.length : 5;
    const lista = pestanaRes === "bingo"
      ? (bingos.length ? bingos.map((x, i) => `
          <li class="res-fila ${x.c ? "completo" : ""}">
            <div class="res-cab"><b>${x.c ? ["🥇", "🥈", "🥉"][i] || "✓" : "·"} ${esc(x.n || "Sin nombre")}</b>
              <span>Selló ${esc(hora(x.s))}${x.c ? ` · <em>Completó ${esc(hora(x.c))}</em>` : " · en juego"}</span></div>
            <div class="res-palabras">${(x.palabras || []).map((w) => `<span>${esc(w)}</span>`).join("")}</div>
          </li>`).join("") : `<li class="res-vacio">Todavía nadie sella su lista.</li>`)
      : (retos.length ? retos.map((x) => `
          <li class="res-fila ${x.p === nTotal ? "completo" : ""}">
            <div class="res-cab"><b>${esc(x.n || "Sin nombre")}</b><span>${x.p}/${nTotal} · ${esc(hora(x.t))}</span></div>
          </li>`).join("") : `<li class="res-vacio">Todavía nadie termina el reto.</li>`);
    p.innerHTML = `
      <div class="hoja hoja-res" role="dialog" aria-modal="true" aria-labelledby="tRes">
        <h3 id="tRes">Resultados</h3>
        <div class="tabs" style="margin:6px 0 12px">
          <button class="chip" data-res="bingo" aria-pressed="${pestanaRes === "bingo"}">Bingo (${bingos.length})</button>
          <button class="chip" data-res="reto" aria-pressed="${pestanaRes === "reto"}">Reto final (${retos.length})</button>
        </div>
        <ul class="res-lista">${lista}</ul>
        <div class="fila-btns res-acciones">
          <button class="btn btn-sec btn-chico" id="resLimpiar">Limpiar pruebas</button>
          <button class="btn btn-sec btn-chico res-terminar" id="resTerminar">Terminar expo y reiniciar a todos</button>
          <button class="btn" id="resCerrar">Cerrar</button>
        </div>
      </div>`;
    $$("[data-res]", p).forEach((b) => b.addEventListener("click", () => { pestanaRes = b.dataset.res; pintarResultados(); }));
    $("#resCerrar").addEventListener("click", () => { p.hidden = true; });
    $("#resLimpiar").addEventListener("click", () => abrirModal("¿Limpiar las pruebas?", "Se ocultan los resultados anteriores a este momento (bingo, reto y podio). Úsalo justo antes de empezar la expo.", "Limpiar", () => {
      guardar("expo_desde", Date.now()); pintarResultados(); render();
    }));
    $("#resTerminar").addEventListener("click", () => abrirModal("¿Terminar la expo?", "A todos los alumnos se les borra su bingo, su nombre y su reto, y su página regresa al inicio. No se puede deshacer.", "Terminar", () => {
      avisar({ k: "reset", t: Date.now(), rid: Math.random().toString(36).slice(2, 10) });
      guardar("expo_desde", Date.now()); pintarResultados(); render();
    }));
  }
  if (expositor) {
    const btn = document.createElement("button");
    btn.className = "chip-modo"; btn.id = "btnResultados"; btn.textContent = "Resultados";
    $("#btnNotas").before(btn);
    const panel = document.createElement("div");
    panel.className = "panel-bingo"; panel.id = "panelResultados"; panel.hidden = true;
    document.body.appendChild(panel);
    btn.addEventListener("click", () => { panel.hidden = false; pintarResultados(); });
    panel.addEventListener("click", (ev) => { if (ev.target === panel) panel.hidden = true; });
    escuchar((m) => {
      if (!m || !m.id) return;
      if (m.k === "bingo" || m.k === "bingoFin") {
        const prev = R_EXPO.bingo.get(m.id) || {};
        R_EXPO.bingo.set(m.id, { ...prev, n: m.n || prev.n, palabras: m.palabras || prev.palabras, s: +m.s || prev.s, c: m.c ? +m.c : prev.c });
      } else if (!m.k && m.p !== undefined) {
        const previos = R_EXPO.reto.get(m.id) || [];
        previos.push({ n: m.n, p: +m.p, t: +m.t });
        R_EXPO.reto.set(m.id, previos);
      }
      pintarResultados();
    });
  }

  /* ---------- Eventos generales ---------- */
  $("#btnAnterior").addEventListener("click", () => ir(actual - 1));
  $("#btnSiguiente").addEventListener("click", () => ir(actual + 1));
  $("#bingoFlotante").addEventListener("click", abrirBingo);
  $("#btnNotas").addEventListener("click", () => { verNotas = !verNotas; render(); });

  document.addEventListener("keydown", (ev) => {
    if (ev.target.matches("input, textarea, [data-teclas-propias]")) return;
    if (ev.key === "ArrowRight" || ev.key === "PageDown") { ev.preventDefault(); ir(actual + 1); }
    else if (ev.key === "ArrowLeft" || ev.key === "PageUp") { ev.preventDefault(); ir(actual - 1); }
    else if (ev.key === "E" && ev.shiftKey) { expositor = !expositor; guardar("expo_modo", expositor); render(); }
    else if (ev.key.toLowerCase() === "n" && expositor) { verNotas = !verNotas; render(); }
    else if (ev.key.toLowerCase() === "f") {
      try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (err) {}
    }
    else if (ev.key === "Escape") { cerrarBingo(); $("#modal").hidden = true; }
  });

  // Arranque: si la dirección trae #e03, abre esa estación (si no está bloqueada)
  const inicio = EST.findIndex((x) => "#" + x.id === location.hash);
  actual = inicio >= 0 && !bloqueado(inicio) ? inicio : 0;
  render();
}
