/* ═══════════════════════════════════════════════════════════════════════════
   raumskizze.js - Erkundung für die Seiten der analytischen Geometrie
   (Vektoren, Geraden, Ebenen)
   ───────────────────────────────────────────────────────────────────────────
   Punkte, Vektoren, Geraden und Ebenen eintippen und gleichzeitig im
   Koordinatensystem sehen - im 3D-Modus drehbar wie im Visualisierungstool
   (Ebenen gerastert), im 2D-Modus in der Ebene. In der Skizze ziehen:
     ●  Spitze      ändert die Koordinaten - im Raum an den kleinen Pfeilen
                    entlang einer Achse (sie erscheinen, wenn man über den
                    Griff fährt oder ihn antippt), in der Ebene frei
     ■  Anfang      verschiebt (Vektor, Stützpunkt)
     ◆  Mitte       verlängert oder verkürzt (Vielfaches)
   Ebenen stehen immer in allen drei Formen da; welche davon im Bild steht
   (mit ihren Hilfsvektoren), wählt man per Klick - die Ansicht bleibt dabei.
   Ein Schloss hält eine Gerade oder Ebene fest: Ziehen ändert dann nur noch
   die Darstellung, nicht das Objekt - der Stützpunkt wandert auf der Geraden
   bzw. in der Ebene, Richtungs- und Normalenvektor lassen sich nur strecken,
   Spannvektoren bleiben in der Ebene. In der Koordinatenform zeigt die
   festgehaltene Ebene dazu Stützpunkt und Normalenvektor samt Probe.
   Die Datei ist ein Zusatz: fehlt sie, haben die Seiten einfach keinen
   Erkundungsmodus. Sie braucht keine andere Datei; MathJax und die Sprach-
   umschaltung (theme-language.js) nutzt sie, wenn sie da sind.
     1. Zahlen und Vektoren
     2. Ebenen in drei Formen
     3. Lesen und Schreiben der Zeilen (Schreibweise der Visualisierungsseite)
     4. Ansicht: Projektion, Ebene und Gerade im Kasten, Raster, Verdeckung
     5. Aufbau: Bild, Ziehen, Drehen, Eingabefelder
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
if (window.Raumskizze) return;

var EPS = 1e-9;
function T(de, en){ return (typeof window.tlText === 'function') ? window.tlText(de, en) : de; }
function EN(){ return (typeof window.tlSprache === 'function') && window.tlSprache() === 'en'; }
function DUNKEL(){ return document.documentElement.classList.contains('dark'); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ── 1. Zahlen und Vektoren ─────────────────────────────────────────────── */
function ggT(a, b){ a = Math.abs(a); b = Math.abs(b); while (b > EPS){ var h = a % b; a = b; b = h; } return a; }
/** Rundungsfehler glätten: kleine Brüche genau treffen. */
function rund(x){
  if (!isFinite(x)) return x;
  if (Math.abs(x) < 1e-10) return 0;
  for (var d = 1; d <= 24; d++){
    var n = Math.round(x * d);
    if (Math.abs(x * d - n) < 1e-7) return n / d;
  }
  return Math.round(x * 1e6) / 1e6;
}
function bruch(x){
  for (var d = 1; d <= 1000; d++){
    var n = Math.round(x * d);
    if (Math.abs(x * d - n) < 1e-7 * Math.max(1, Math.abs(n))) return { n: n, d: d };
  }
  return null;
}
/** Zahl für ein Eingabefeld und für Texte: 3, -1,5 (englisch -1.5), 7/3 */
function zahlText(x){
  x = rund(x);
  if (Math.abs(x - Math.round(x)) < EPS) return String(Math.round(x));
  var b = bruch(x);
  var dez = String(Math.round(x * 1000) / 1000);
  if (b && b.d <= 24 && Math.abs(b.n / b.d - Number(dez)) > 1e-9) return b.n + '/' + b.d;
  return EN() ? dez : dez.replace('.', ',');
}
/** eingetippte Zahl lesen: 3 | -1,5 | 1.5 | 3/4 | −2 */
function zahlLesen(s){
  var t = String(s == null ? '' : s).trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(',', '.');
  if (t === '' || t === '-' || t === '+') return null;
  var m = t.match(/^([+-]?\d*\.?\d+)\/(\d*\.?\d+)$/);
  if (m){ var q = parseFloat(m[1]) / parseFloat(m[2]); return isFinite(q) ? q : null; }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  var z = parseFloat(t);
  return isFinite(z) ? z : null;
}
function add(a, b){ return [rund(a[0] + b[0]), rund(a[1] + b[1]), rund(a[2] + b[2])]; }
function sub(a, b){ return [rund(a[0] - b[0]), rund(a[1] - b[1]), rund(a[2] - b[2])]; }
function mul(a, k){ return [rund(a[0] * k), rund(a[1] * k), rund(a[2] * k)]; }
function dot(a, b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function kreuz(a, b){ return [rund(a[1] * b[2] - a[2] * b[1]), rund(a[2] * b[0] - a[0] * b[2]), rund(a[0] * b[1] - a[1] * b[0])]; }
function laenge(a){ return Math.sqrt(dot(a, a)); }
function istNull(a){ return Math.abs(a[0]) < EPS && Math.abs(a[1]) < EPS && Math.abs(a[2]) < EPS; }
function kopie(a){ return a.slice(); }
/** Vektor ohne Brüche und ohne gemeinsamen Teiler - für Normalen- und
    Spannvektoren, die die Seite selbst wählt. */
function schoen(v){
  var m = 1;
  v.forEach(function(x){ var b = bruch(x); if (b && b.d > 1 && b.d < 1000) m = m * b.d / ggT(m, b.d); });
  var w = v.map(function(x){ return Math.round(x * m * 1e6) / 1e6; });
  if (w.every(function(x){ return Math.abs(x - Math.round(x)) < 1e-6; })){
    w = w.map(Math.round);
    var g = w.reduce(function(a, x){ return ggT(a, x); }, 0);
    if (g > 1) w = w.map(function(x){ return x / g; });
    return w;
  }
  return v.map(rund);
}
/** erste von 0 verschiedene Koordinate positiv */
function vorzeichenPlus(v){
  for (var i = 0; i < 3; i++) if (Math.abs(v[i]) > EPS) return (v[i] < 0) ? mul(v, -1) : v;
  return v;
}

/* ── 2. Ebenen in drei Formen ───────────────────────────────────────────── */
/* punkt {typ, name, p} · vektor {typ, name, a (Anfang), u, von?, bis?}
   gerade {typ, name, p, u, pName?} · ebene {typ, name, p, u, v, n, d, form, pName?}
   Ebenen haben immer alle drei Formen: aus der Form, an der man gerade
   arbeitet, werden die beiden anderen berechnet. */
/** Zwei Spannvektoren senkrecht zu n - möglichst kleine ganze Zahlen. */
function spannAus(n){
  var k = [[n[1], -n[0], 0], [n[2], 0, -n[0]], [0, n[2], -n[1]]]
    .filter(function(v){ return !istNull(v); }).map(function(v){ return vorzeichenPlus(schoen(v)); });
  k.sort(function(a, b){ return (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2])) - (Math.abs(b[0]) + Math.abs(b[1]) + Math.abs(b[2])); });
  var u = k[0] || [1, 0, 0], v = null;
  for (var i = 1; i < k.length && !v; i++) if (!istNull(kreuz(u, k[i]))) v = k[i];
  if (!v) v = vorzeichenPlus(schoen(kreuz(n, u)));
  return [u, v];
}
/** Ein Punkt der Ebene n·x = d - möglichst ein Spurpunkt oder sonst ein
    Punkt mit kleinen ganzen Koordinaten. */
function punktAuf(n, d){
  var i;
  for (i = 0; i < 3; i++) if (Math.abs(n[i]) > EPS){
    var q = d / n[i];
    if (Math.abs(q - Math.round(q)) < 1e-9 && Math.abs(q) <= 12){ var p = [0, 0, 0]; p[i] = Math.round(q); return p; }
  }
  for (var r = 0; r <= 4; r++)
    for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++){
      for (i = 2; i >= 0; i--){
        if (Math.abs(n[i]) < EPS) continue;
        var j = (i + 1) % 3, k = (i + 2) % 3, w = [0, 0, 0];
        w[j] = a; w[k] = b;
        var z = (d - n[j] * a - n[k] * b) / n[i];
        if (Math.abs(z - Math.round(z)) < 1e-9){ w[i] = Math.round(z); return w; }
      }
    }
  return mul(n, d / dot(n, n));
}
function ebeneAusPar(e){
  var n = kreuz(e.u, e.v);
  if (istNull(n)) return false;
  e.n = schoen(n); e.d = rund(dot(e.n, e.p));
  return true;
}
function ebeneAusNor(e){
  if (istNull(e.n)) return false;
  e.d = rund(dot(e.n, e.p));
  var uv = spannAus(e.n); e.u = uv[0]; e.v = uv[1];
  return true;
}
function ebeneAusKoo(e){
  if (istNull(e.n)) return false;
  e.p = punktAuf(e.n, e.d);
  var uv = spannAus(e.n); e.u = uv[0]; e.v = uv[1];
  return true;
}
/** Achsenabschnitte (Spurpunkte) der Ebene: [a, b, c], null wo keiner ist. */
function spuren(e){
  return [0, 1, 2].map(function(i){
    if (Math.abs(e.n[i]) < EPS || Math.abs(e.d) < EPS) return null;
    return rund(e.d / e.n[i]);
  });
}

/* ── 3. Lesen und Schreiben der Zeilen ──────────────────────────────────── */
/* Die Seiten beschreiben die Objekte einer Aufgabe für die Visualisierungs-
   seite in Zeilen wie „A = Punkt(1|2|3) {farbe:…}", „u = Vektor(A; 2|0|1)",
   „g = Gerade(A; u)" oder „E = Ebene(x + 2y - z = 4)". Dieselben Zeilen
   liest die Erkundung - und schreibt ihren Stand wieder so (für den Link). */
var ERGEBNIS_FARBE = /#c62828/i;
function teileArgs(s){
  var l = [], tiefe = 0, akt = '';
  for (var i = 0; i < s.length; i++){
    var c = s[i];
    if (c === '(') tiefe++;
    if (c === ')') tiefe--;
    if (c === ';' && tiefe === 0){ l.push(akt.trim()); akt = ''; continue; }
    akt += c;
  }
  if (akt.trim()) l.push(akt.trim());
  return l;
}
function koordLesen(s){
  var t = String(s).trim();
  if (!/^[^|]+\|[^|]+\|[^|]+$/.test(t)) return null;
  var v = t.split('|').map(function(x){ return zahlLesen(x); });
  return v.some(function(x){ return x === null; }) ? null : v.map(rund);
}
/** „x + 2y - z = 4" (auch mit x1/x₁ …) → { n, d } */
function gleichungLesen(s){
  var t = String(s).replace(/\s+/g, '').replace(/[−–]/g, '-')
    .replace(/x_?\{?1\}?|x₁/g, 'x').replace(/x_?\{?2\}?|x₂/g, 'y').replace(/x_?\{?3\}?|x₃/g, 'z');
  var m = t.split('=');
  if (m.length !== 2) return null;
  var n = [0, 0, 0], d = 0, ok = true;
  [[m[0], 1], [m[1], -1]].forEach(function(seite){
    var teile = seite[0].match(/[+-]?[^+-]+/g) || [];
    teile.forEach(function(tt){
      var r = tt.match(/^([+-]?)([\d.,\/]*)\*?([xyz]?)$/);
      if (!r){ ok = false; return; }
      var c = (r[2] === '') ? 1 : zahlLesen(r[2]);
      if (c === null){ ok = false; return; }
      if (r[1] === '-') c = -c;
      if (r[3]) n['xyz'.indexOf(r[3])] += c * seite[1];
      else d -= c * seite[1];
    });
  });
  if (!ok || istNull(n)) return null;
  return { n: n.map(rund), d: rund(d) };
}
/** Zeilen → Objekte. Was nur Baustein einer Geraden oder Ebene ist (Stütz-
    punkt, Richtungs-, Spann-, Normalenvektor), steckt dort schon mit drin;
    ebenso der Anfangspunkt eines Vektors. Ortsvektoren, Vektoren mit dem
    Parameter t und der Ursprung O sind ohnehin zu sehen, Ergebnisse (rot)
    rechnet man ja gerade selbst aus - außer opt.ergebnisPunkte (Punktprobe:
    der zu prüfende Punkt ist rot, gehört aber zur Aufgabe). Bleibt dann
    nichts übrig, kommen die Ergebnisse doch dazu. */
function ausZeilen(zeilen, opt){
  opt = opt || {};
  var namen = {}, liste = [];
  (zeilen || []).forEach(function(z){
    var m = String(z).match(/^\s*([^\s=(){};]+)\s*=\s*(Punkt|Vektor|Gerade|Ebene)\s*\((.*)\)\s*(\{[^{}]*\})?\s*$/);
    if (!m) return;
    var name = m[1], art = m[2], inhalt = m[3], args = teileArgs(inhalt), extra = m[4] || '';
    if (art === 'Vektor' && /\dt\b/.test(inhalt)) return;           /* Vektor mit Parameter t */
    var refs = [], e = { name: name, erg: ERGEBNIS_FARBE.test(extra), refs: refs, ort: false, o: null };
    var holePunkt = function(a){
      var c = koordLesen(a);
      if (c) return c;
      var q = namen[String(a).trim()];
      if (q && q.o.typ === 'punkt'){ refs.push(q); return kopie(q.o.p); }
      return null;
    };
    var holeVektor = function(a){
      var c = koordLesen(a);
      if (c) return c;
      var q = namen[String(a).trim()];
      if (q && q.o.typ === 'vektor'){ refs.push(q); return kopie(q.o.u); }
      return null;
    };
    var nameVon = function(a){ var t = String(a).trim(); return (koordLesen(t) || t === 'O') ? null : t; };
    var o = null;
    if (art === 'Punkt' && args.length === 1){
      var p = koordLesen(args[0]);
      if (p) o = { typ: 'punkt', name: name, p: p };
    } else if (art === 'Vektor'){
      if (args.length === 1 && args[0].indexOf('->') >= 0){
        var ab = args[0].split('->'), A = holePunkt(ab[0]), B = holePunkt(ab[1]);
        if (A && B) o = { typ: 'vektor', name: name, a: A, u: sub(B, A), von: nameVon(ab[0]), bis: nameVon(ab[1]) };
      } else if (args.length === 1){
        var c1 = koordLesen(args[0]);
        if (c1) o = { typ: 'vektor', name: name, a: [0, 0, 0], u: c1 };
        else if (namen[args[0]] && namen[args[0]].o.typ === 'punkt'){
          /* Ortsvektor eines Punktes: ohne eigene Rolle, der Punkt bleibt */
          o = { typ: 'vektor', name: name, a: [0, 0, 0], u: kopie(namen[args[0]].o.p) };
          e.ort = true;
        }
      } else if (args.length === 2){
        var S = holePunkt(args[0]), u = holeVektor(args[1]);
        if (S && u) o = { typ: 'vektor', name: name, a: S, u: u, von: nameVon(args[0]) };
      }
    } else if (art === 'Gerade'){
      if (args.length === 1 && args[0].indexOf('->') >= 0){
        var gg = args[0].split('->'), G1 = holePunkt(gg[0]), G2 = holePunkt(gg[1]);
        if (G1 && G2 && !istNull(sub(G2, G1))) o = { typ: 'gerade', name: name, p: G1, u: sub(G2, G1), pName: nameVon(gg[0]) };
      } else if (args.length === 2){
        var gp = holePunkt(args[0]), gu = holeVektor(args[1]);
        if (gp && !gu){ var G3 = holePunkt(args[1]); if (G3) gu = sub(G3, gp); }
        if (gp && gu && !istNull(gu)) o = { typ: 'gerade', name: name, p: gp, u: gu, pName: nameVon(args[0]) };
      }
    } else if (art === 'Ebene'){
      var eb = null;
      if (args.length === 1 && args[0].indexOf('->') >= 0){
        var q3 = args[0].split('->').map(holePunkt);
        if (q3.length === 3 && q3.every(Boolean))
          eb = { typ: 'ebene', name: name, p: q3[0], u: sub(q3[1], q3[0]), v: sub(q3[2], q3[0]), form: 'par', pName: nameVon(args[0].split('->')[0]) };
      } else if (args.length === 1 && args[0].indexOf('=') >= 0){
        var gl = gleichungLesen(args[0]);
        if (gl) eb = { typ: 'ebene', name: name, n: gl.n, d: gl.d, form: 'koo' };
      } else if (args.length === 3){
        var ep = holePunkt(args[0]), eu = holeVektor(args[1]), ev = holeVektor(args[2]);
        if (ep && (!eu || !ev)){
          /* drei Punkte, mit Strichpunkt getrennt */
          var P2 = holePunkt(args[1]), P3 = holePunkt(args[2]);
          if (P2 && P3){ eu = sub(P2, ep); ev = sub(P3, ep); }
        }
        if (ep && eu && ev) eb = { typ: 'ebene', name: name, p: ep, u: eu, v: ev, form: 'par', pName: nameVon(args[0]) };
      } else if (args.length === 2){
        var np = holePunkt(args[0]), nn = holeVektor(args[1]);
        if (np && nn && !istNull(nn)) eb = { typ: 'ebene', name: name, p: np, n: nn, form: 'nor', pName: nameVon(args[0]) };
      }
      if (eb){
        var ok = (eb.form === 'par') ? ebeneAusPar(eb) : (eb.form === 'nor') ? ebeneAusNor(eb) : ebeneAusKoo(eb);
        o = ok ? eb : null;
      }
    }
    if (!o) return;
    e.o = o;
    e.nr = liste.length;
    namen[name] = e;
    liste.push(e);
  });

  function auswahl(mitErgebnis){
    var drin = liste.map(function(e){
      if (e.ort) return false;
      if (e.o.typ === 'punkt' && e.name === 'O' && istNull(e.o.p)) return false;
      if (e.erg && !mitErgebnis && !(opt.ergebnisPunkte && e.o.typ === 'punkt')) return false;
      return true;
    });
    /* von hinten nach vorne: was ein sichtbares Objekt benutzt, steckt darin */
    var sichtbar = liste.map(function(){ return false; }), verbraucht = liste.map(function(){ return false; });
    for (var i = liste.length - 1; i >= 0; i--){
      if (!drin[i] || verbraucht[i]) continue;
      sichtbar[i] = true;
      liste[i].refs.forEach(function(r){ verbraucht[r.nr] = true; });
    }
    return liste.filter(function(e, i){ return sichtbar[i]; });
  }
  var l = auswahl(false);
  if (!l.length) l = auswahl(true);
  return l.map(function(e){
    var c = JSON.parse(JSON.stringify(e.o));
    ['von', 'bis', 'pName'].forEach(function(k){ if (c[k] == null) delete c[k]; });
    return c;
  });
}
function nText(x){
  x = rund(x);
  if (Math.abs(x - Math.round(x)) < EPS) return String(Math.round(x));
  var b = bruch(x);
  return (b && b.d <= 1000) ? (b.n + '/' + b.d) : String(x);
}
function koordText(v){ return v.map(nText).join('|'); }
function gleichungText(n, d){
  var t = '';
  ['x', 'y', 'z'].forEach(function(ax, i){
    var c = rund(n[i]);
    if (Math.abs(c) < EPS) return;
    var a = Math.abs(c), z = (Math.abs(a - 1) < EPS) ? '' : nText(a);
    t += (c < 0 ? (t ? ' - ' : '-') : (t ? ' + ' : '')) + z + ax;
  });
  return (t || '0') + ' = ' + nText(d);
}
/** der Stand als Zeilen - so versteht ihn auch die Visualisierungsseite */
function zuZeilen(objekte){
  return (objekte || []).map(function(o){
    if (o.typ === 'punkt') return o.name + ' = Punkt(' + koordText(o.p) + ')';
    if (o.typ === 'vektor') return o.name + ' = Vektor(' + koordText(o.a) + '; ' + koordText(o.u) + ')';
    if (o.typ === 'gerade') return o.name + ' = Gerade(' + koordText(o.p) + '; ' + koordText(o.u) + ')';
    if (o.typ === 'ebene'){
      if (o.form === 'nor') return o.name + ' = Ebene(' + koordText(o.p) + '; ' + koordText(o.n) + ')';
      if (o.form === 'koo') return o.name + ' = Ebene(' + gleichungText(o.n, o.d) + ')';
      return o.name + ' = Ebene(' + koordText(o.p) + '; ' + koordText(o.u) + '; ' + koordText(o.v) + ')';
    }
    return '';
  }).filter(Boolean);
}

/* ── 4. Ansicht ─────────────────────────────────────────────────────────── */
/* Wie im Visualisierungstool: die erste Achse zeigt nach vorne, die zweite
   nach rechts, die dritte nach oben. az dreht um die senkrechte Achse, el
   kippt den Blick von oben. Im 2D-Modus liegt alles in der x-y-Ebene. */
var KAM0 = { az: 0.393, el: 0.433 };
var FARBEN_HELL   = ['#2e7d32', '#ef6c00', '#6a1b9a', '#00838f', '#ad1457', '#1565c0'];
var FARBEN_DUNKEL = ['#81c784', '#ffb74d', '#ce93d8', '#80deea', '#f48fb1', '#90caf9'];
function farbeVon(i){ var l = DUNKEL() ? FARBEN_DUNKEL : FARBEN_HELL; return l[i % l.length]; }
function ROT(){ return DUNKEL() ? '#ef9a9a' : '#c62828'; }
function kamera(k){
  var ca = Math.cos(k.az), sa = Math.sin(k.az), ce = Math.cos(k.el), se = Math.sin(k.el);
  return { r: [-sa, ca, 0], o: [-ca * se, -sa * se, ce], n: [ca * ce, sa * ce, se] };
}
/* schnelles Rechnen ohne Glätten - fürs Zeichnen */
function va(a, b){ return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vs(a, b){ return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vm(a, k){ return [a[0] * k, a[1] * k, a[2] * k]; }
function vk(a, b){ return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
/** Gerade p + t·u im Kasten [lo, hi]: Anfang und Ende oder null */
function geradeImKasten(p, u, lo, hi){
  var t0 = -Infinity, t1 = Infinity;
  for (var i = 0; i < 3; i++){
    if (Math.abs(u[i]) < EPS){ if (p[i] < lo[i] - EPS || p[i] > hi[i] + EPS) return null; continue; }
    var a = (lo[i] - p[i]) / u[i], b = (hi[i] - p[i]) / u[i];
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  if (!(t1 > t0)) return null;
  return [va(p, vm(u, t0)), va(p, vm(u, t1))];
}
/** Schnitt der Ebene n·x = d mit dem Kasten [lo, hi] als Vieleck */
function ebeneImKasten(n, d, lo, hi){
  var ecken = [], pts = [];
  [lo[0], hi[0]].forEach(function(x){ [lo[1], hi[1]].forEach(function(y){ [lo[2], hi[2]].forEach(function(z){ ecken.push([x, y, z]); }); }); });
  for (var i = 0; i < 8; i++) for (var j = i + 1; j < 8; j++){
    var a = ecken[i], b = ecken[j], gleich = 0;
    for (var k = 0; k < 3; k++) if (a[k] === b[k]) gleich++;
    if (gleich !== 2) continue;                                    /* nur Kanten */
    var fa = dot(n, a) - d, fb = dot(n, b) - d;
    if (Math.abs(fa) < 1e-9) pts.push(a);
    if (fa * fb < 0 && Math.abs(fa) > 1e-9 && Math.abs(fb) > 1e-9){ var t = fa / (fa - fb); pts.push(va(a, vm(vs(b, a), t))); }
  }
  var l = [];
  pts.forEach(function(p){ if (!l.some(function(q){ return laenge(vs(p, q)) < 1e-6; })) l.push(p); });
  if (l.length < 3) return null;
  var m = [0, 0, 0]; l.forEach(function(p){ m = va(m, p); }); m = vm(m, 1 / l.length);
  var e1 = spannAus(n)[0], e2 = vk(n, e1);
  l.sort(function(p, q){
    var a = vs(p, m), b = vs(q, m);
    return Math.atan2(dot(a, e2), dot(a, e1)) - Math.atan2(dot(b, e2), dot(b, e1));
  });
  return l;
}
/** Raster auf der Ebene wie im Visualisierungstool: Schnittlinien mit den
    Ebenen ganzzahliger Koordinaten - für die beiden Achsen mit dem
    kleinsten Normalenanteil, das ergibt das gleichmäßigste Netz. */
function rasterLinien(poly, n, s){
  var out = [], ord = [0, 1, 2].sort(function(i, j){ return Math.abs(n[i]) - Math.abs(n[j]); });
  ord.slice(0, 2).forEach(function(i){
    var lo = Infinity, hi = -Infinity;
    poly.forEach(function(p){ lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); });
    var k0 = Math.ceil(lo / s - 1e-9), k1 = Math.floor(hi / s + 1e-9);
    if (k1 - k0 > 80) return;
    for (var k = k0; k <= k1; k++){
      var c = k * s, pts = [];
      for (var e = 0; e < poly.length; e++){
        var a = poly[e], b = poly[(e + 1) % poly.length], fa = a[i] - c, fb = b[i] - c;
        if (Math.abs(fa) < 1e-9) pts.push(a);
        else if (fa * fb < 0){ var t = fa / (fa - fb); pts.push(va(a, vm(vs(b, a), t))); }
      }
      var bi = -1, bj = -1, bd = 1e-12;
      for (var x = 0; x < pts.length; x++) for (var y = x + 1; y < pts.length; y++){
        var dd = laenge(vs(pts[x], pts[y]));
        if (dd > bd){ bd = dd; bi = x; bj = y; }
      }
      if (bi >= 0) out.push([pts[bi], pts[bj]]);
    }
  });
  return out;
}
/** Liegt q (in der Ebene des konvexen Vielecks) darin? */
function imVieleck(q, poly, n){
  var vz = 0;
  for (var i = 0; i < poly.length; i++){
    var a = poly[i], b = poly[(i + 1) % poly.length], s = dot(n, vk(vs(b, a), vs(q, a)));
    if (Math.abs(s) < 1e-9) continue;
    if (!vz) vz = s > 0 ? 1 : -1;
    else if ((s > 0 ? 1 : -1) !== vz) return false;
  }
  return true;
}
/** Liegt eine Fläche zwischen q und dem Betrachter (Blickrichtung N)? */
function verdeckt(q, N, flaechen){
  for (var i = 0; i < flaechen.length; i++){
    var F = flaechen[i], den = dot(F.n, N);
    if (Math.abs(den) < 1e-9) continue;
    var t = (F.d - dot(F.n, q)) / den;
    if (t > 1e-6 * (1 + Math.abs(F.d)) && imVieleck(va(q, vm(N, t)), F.poly, F.n)) return true;
  }
  return false;
}
function schrittFuer(spanne, max){
  var L = [0.5, 1, 2, 5, 10, 20];
  for (var i = 0; i < L.length; i++) if (spanne / L[i] <= max) return L[i];
  return 20;
}

/* ── 5. Aufbau ──────────────────────────────────────────────────────────── */
var STIL_DA = false;
function stilEinfuegen(){
  if (STIL_DA) return; STIL_DA = true;
  var css =
  '.rs-wrap{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start;margin:4px 0;}' +
  '.rs-bild{flex:1 1 440px;min-width:0;position:relative;}' +
  '.rs-liste{flex:1 1 300px;min-width:0;display:flex;flex-direction:column;gap:10px;}' +
  '.rs-svg{display:block;width:100%;height:auto;border:1.5px solid var(--ab-neutral-r,#c4ccc6);border-radius:10px;background:var(--ab-weiss,#fff);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;}' +
  '.rs-svg.zweid{cursor:move;}' +
  '.rs-svg .rs-griff, .rs-svg .rs-pfeil{cursor:grab;}' +
  '.rs-svg.zieht, .rs-svg.zieht .rs-griff, .rs-svg.zieht .rs-pfeil{cursor:grabbing;}' +
  '.rs-zoom{position:absolute;top:8px;right:8px;display:flex;flex-direction:column;gap:5px;}' +
  '.rs-zoom button{margin:0;width:32px;height:32px;padding:0;border-radius:7px;background:var(--ab-weiss,#fff);color:var(--ab-text,#222);border:1.5px solid var(--ab-neutral-r,#b5bdb7);font-size:17px;line-height:1;font-weight:normal;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.12);}' +
  '.rs-zoom button:hover{border-color:var(--ab-gr,#4a9a4a);filter:none;}' +
  '.rs-leiste{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:center;margin:2px 0 10px;font-size:.92em;}' +
  '.rs-leiste .rs-lbl{font-weight:bold;}' +
  '.rs-seg{display:inline-flex;border:1.5px solid var(--ab-gr,#4a9a4a);border-radius:8px;overflow:hidden;}' +
  '.rs-seg button{margin:0;border:none;border-radius:0;background:var(--ab-neutral,#f7f7f7);color:var(--ab-text,#222);padding:5px 11px;font-size:.92em;font-weight:normal;cursor:pointer;box-shadow:-1px 0 0 var(--ab-gr,#4a9a4a);}' +
  '.rs-seg button:first-child{box-shadow:none;}' +
  '.rs-seg button.on{background:var(--ab-gr-an,#c8f0c8);color:var(--ab-gr-dunkel,#1a4a1a);font-weight:bold;}' +
  '.rs-seg button:disabled{opacity:.45;cursor:default;}' +
  '.rs-seg button:not(.on):not(:disabled):hover{background:#e8f0e8;filter:none;}' +
  'html.dark .rs-seg button:not(.on):hover{background:#242d27;}' +
  '.rs-legende{font-size:.82em;color:var(--ab-leise,#777);text-align:center;margin:6px 0 0;line-height:1.5;}' +
  '.rs-karte{border:1.5px solid var(--ab-neutral-r,#aaa);border-left-width:5px;border-radius:9px;padding:7px 9px;background:var(--ab-weiss,#fff);}' +
  '.rs-kopf{display:flex;align-items:center;gap:8px;font-weight:bold;margin-bottom:4px;}' +
  '.rs-kopf .rs-art{font-weight:normal;color:var(--ab-leise,#777);font-size:.88em;}' +
  '.rs-kopf .rs-weg{margin:0 0 0 auto;padding:1px 8px;font-size:.9em;line-height:1.4;background:none;border:1.5px solid var(--ab-neutral-r,#aaa);color:var(--ab-leise,#777);border-radius:6px;cursor:pointer;font-weight:normal;}' +
  '.rs-zeile{display:flex;flex-wrap:wrap;align-items:center;gap:4px 5px;margin:3px 0;}' +
  '.rs-zeile .rs-t{white-space:nowrap;}' +
  '.rs-form{border:1.5px solid transparent;border-radius:8px;padding:4px 6px;margin:3px 0;cursor:pointer;}' +
  '.rs-form:hover{border-color:var(--ab-gr-rand,#b8d8b8);}' +
  '.rs-form.on{border-color:var(--ab-gr,#4a9a4a);background:var(--ab-gr-hell,#eef4ee);}' +
  '.rs-form .rs-fkopf{font-size:.85em;color:var(--ab-leise,#777);display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;cursor:pointer;}' +
  '.rs-form .rs-fkopf input{margin:0;}' +
  '.rs-form.on .rs-fkopf{color:var(--ab-gr-dunkel,#1a4a1a);font-weight:bold;}' +
  '.rs-schloss{margin:0 0 0 auto;white-space:nowrap;padding:2px 8px;font-size:.92em;line-height:1.35;border-radius:6px;border:1.5px solid var(--ab-neutral-r,#aaa);background:var(--ab-weiss,#fff);color:var(--ab-text,#222);cursor:pointer;font-weight:normal;}' +
  '.rs-schloss.zu{border-color:#b06c00;background:#fff4e0;color:#7a4a00;font-weight:bold;}' +
  'html.dark .rs-schloss.zu{background:#3a2a10;color:#ffd08a;border-color:#c98a2a;}' +
  '.rs-kopf .rs-schloss{margin:0 0 0 6px;}' +
  '.rs-probe{font-size:.88em;color:var(--ab-leise,#666);margin:3px 0 1px;}' +
  '.rs-probe b{color:var(--ab-gr-dunkel,#1a4a1a);}' +
  '.rs-vek{display:inline-flex;align-items:stretch;gap:1px;vertical-align:middle;}' +
  '.rs-vek .rs-sp{display:flex;flex-direction:column;gap:2px;padding:2px 1px;}' +
  '.rs-vek .rs-kl{width:6px;border:1.8px solid currentColor;opacity:.75;}' +
  '.rs-vek .rs-kl.l{border-right:none;border-radius:8px 0 0 8px;}' +
  '.rs-vek .rs-kl.r{border-left:none;border-radius:0 8px 8px 0;}' +
  '.rs-gruppe{display:inline-flex;align-items:center;gap:4px;}' +
  '.rs-ek{align-self:stretch;width:5px;border:1.8px solid currentColor;opacity:.75;}' +
  '.rs-ek.l{border-right:none;}' +
  '.rs-ek.r{border-left:none;}' +
  '.rs-in{width:44px;box-sizing:border-box;font-family:inherit;font-size:.92em;padding:4px 2px;margin:0;text-align:center;border:1.5px solid var(--ab-neutral-r,#aaa);border-radius:5px;background:var(--ab-weiss,#fff);color:var(--ab-text,#222);}' +
  '.rs-in.err{border-color:#c0392b;background:#fdeaea;}' +
  'html.dark .rs-in.err{background:#3a2224;}' +
  '.rs-in:focus{outline:none;border-color:var(--ab-gr,#4a9a4a);box-shadow:0 0 0 2px rgba(74,154,74,.25);}' +
  '.rs-klein{font-size:.84em;color:var(--ab-leise,#777);}' +
  '.rs-bez{font-size:.86em;margin-top:2px;}' +
  '.rs-bez .ja{color:#2e7d32;font-weight:bold;}' +
  'html.dark .rs-bez .ja{color:#81c784;}' +
  '.rs-neu{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;}' +
  '.rs-neu button{margin:0;}' +
  '.rs-erg{font-size:.95em;text-align:center;}' +
  '.rs-links{text-align:center;margin-top:10px;}' +
  /* derselbe blaue Knopf wie unten im Lösungsweg („Visualisieren im 3D-Koordinatensystem") */
  '.rs-links a{display:inline-block;background:#3a7ac0;color:#fff;text-decoration:none;font-size:.85em;padding:8px 15px;border-radius:5px;}' +
  '@media (hover:hover){.rs-links a:hover{background:#2a5a9a;}}' +
  'html.dark .rs-links a{background:#3a7ac0;color:#fff;}' +
  '.rs-links[hidden]{display:none;}' +
  '@media (max-width:520px){.rs-in{width:38px;padding:4px 1px;}.rs-wrap{gap:10px;}.rs-leiste{gap:6px 10px;}.rs-zoom button{width:30px;height:30px;}}';
  var st = document.createElement('style');
  st.id = 'raumskizze-stil';
  st.textContent = css;
  document.head.appendChild(st);
}

function baue(host, opt){
  opt = opt || {};
  stilEinfuegen();
  var I = {
    objekte: [],
    typen: opt.typen || ['punkt', 'vektor', 'gerade', 'ebene'],
    rechnen: !!opt.rechnen,
    rech: { op: 'keine', a: 0, b: 1, k: 2 },
    schritt: 1,
    zweiD: !!opt.zweiD,
    dim: 3,
    listen: { 2: null, 3: null },        /* der Stand des jeweils anderen Modus */
    kam: { az: KAM0.az, el: KAM0.el },
    zoom: 1, pan: [0, 0],
    /* box: Kasten um die Objekte; fit: der Kasten beim letzten Einpassen
       (Maßstab k0 und Bildmitte gehören zu ihm); lo/hi: der gezeichnete
       Kasten - er wächst und schrumpft mit dem Zoom (siehe kastenAktuell) */
    box: { lo: [-2, -2, -2], hi: [5, 5, 5] }, fit: { lo: [-2, -2, -2], hi: [5, 5, 5] }, spanne: 7,
    lo: [-2, -2, -2], hi: [5, 5, 5], mitte: [1.5, 1.5, 1.5],
    W: 600, H: 460, k0: 40,
    fokus: null, gewaehlt: null,         /* Griff unter der Maus bzw. angetippt */
    ziehen: null, drehen: null, pinch: null,
    sichtbar: true
  };
  /* Schreibweisen der Seite: Parameter, x-Vektor, Achsen, Normalenform */
  function N(){
    var d = { par: 'r', par2: 's', x: '\\vec{x}', sp: '\\circ', axTeX: ['x', 'y', 'z'], ax: ['x', 'y', 'z'], norSide: 'x', sep: '|' };
    var n = null;
    try { n = opt.notation ? opt.notation() : null; } catch (e) {}
    if (n) for (var k in n) if (n[k] != null) d[k] = n[k];
    return d;
  }
  function mathe(node){
    if (opt.mathe){ try { opt.mathe(node); } catch (e) {} return; }
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([node]).catch(function(){});
  }
  function geaendert(){ if (opt.beiAenderung) try { opt.beiAenderung(); } catch (e) {} }
  function D2(){ return I.dim === 2; }
  function koords(p){ return D2() ? p.slice(0, 2) : p; }
  function punktText(p){ var s = N().sep === ';' ? '; ' : ' | '; return '(' + koords(p).map(zahlText).join(s) + ')'; }
  function punktKurz(p){ return '(' + koords(p).map(zahlText).join('|') + ')'; }

  host.innerHTML = '';
  var leiste = document.createElement('div'); leiste.className = 'rs-leiste';
  var wrap = document.createElement('div'); wrap.className = 'rs-wrap';
  var bild = document.createElement('div'); bild.className = 'rs-bild';
  var liste = document.createElement('div'); liste.className = 'rs-liste';
  var legende = document.createElement('div'); legende.className = 'rs-legende';
  var links = document.createElement('div'); links.className = 'rs-links';
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'rs-svg');
  svg.setAttribute('role', 'img');
  var zoomLeiste = document.createElement('div'); zoomLeiste.className = 'rs-zoom';
  bild.appendChild(svg); bild.appendChild(zoomLeiste); bild.appendChild(legende);
  wrap.appendChild(bild); wrap.appendChild(liste);
  host.appendChild(leiste); host.appendChild(wrap); host.appendChild(links);

  /* ── Bereich, Maßstab und Projektion ── */
  /** alle Stellen, die im Bild sein sollen - bei Ebenen die Hilfsvektoren
      aller drei Formen, damit beim Wechsel der Form nichts springt */
  function stellen(){
    var l = [[0, 0, 0]];
    I.objekte.forEach(function(o){
      if (o.typ === 'punkt') l.push(o.p);
      if (o.typ === 'vektor'){ l.push(o.a); l.push(add(o.a, o.u)); }
      if (o.typ === 'gerade'){ l.push(o.p); l.push(add(o.p, o.u)); }
      if (o.typ === 'ebene'){
        l.push(o.p, add(o.p, o.u), add(o.p, o.v), add(o.p, o.n));
        spuren(o).forEach(function(s, i){ if (s !== null && Math.abs(s) <= 12){ var q = [0, 0, 0]; q[i] = s; l.push(q); } });
      }
    });
    var r = rechnungErgebnis();
    if (r){ l.push(r.a); l.push(add(r.a, r.u)); if (r.hilf){ l.push(r.hilf.a); l.push(add(r.hilf.a, r.hilf.u)); } }
    return l.filter(function(p){ return p.every(isFinite); });
  }
  /** Kasten um die Objekte; nurWachsen: nie kleiner werden. Liefert true,
      wenn er sich geändert hat. Maßstab und Bildmitte bleiben dabei, wie sie
      sind - die ändert nur einpassen() (sonst spränge das Bild). */
  function bereichBerechnen(nurWachsen){
    var lo = [-1, -1, -1], hi = [3, 3, 3];
    stellen().forEach(function(p){ for (var i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } });
    for (var i = 0; i < 3; i++){
      lo[i] = Math.max(-40, Math.floor(lo[i] + 1e-9) - 1);
      hi[i] = Math.min(40, Math.ceil(hi[i] - 1e-9) + 1);
      if (nurWachsen){ lo[i] = Math.min(lo[i], I.box.lo[i]); hi[i] = Math.max(hi[i], I.box.hi[i]); }
    }
    if (D2()){ lo[2] = 0; hi[2] = 0; }
    var anders = lo.some(function(x, j){ return x !== I.box.lo[j]; }) || hi.some(function(x, j){ return x !== I.box.hi[j]; });
    I.box = { lo: lo, hi: hi };
    return anders;
  }
  /** Der gezeichnete Kasten (Achsen, Bodengitter, Ebenen, Geraden): der
      Kasten der Einpassung, mit dem Zoom größer oder kleiner und mit der
      Verschiebung mitwandernd. Herausgezoomt zeigt das Bild so mehr vom
      Koordinatensystem, hineingezoomt weniger. Solange nicht hineingezoomt
      ist, bleibt außerdem alles drin, was zu den Objekten gehört. */
  function kastenAktuell(){
    var F = I.fit, lo = F.lo.slice(), hi = F.hi.slice(), z = I.zoom || 1;
    if (!D2()){
      var k = K(), c = va(I.mitte, va(vm(CAM.r, -I.pan[0] / k), vm(CAM.o, I.pan[1] / k)));
      for (var i = 0; i < 3; i++){
        var h = (F.hi[i] - F.lo[i]) / 2 / z;
        lo[i] = Math.max(-200, Math.floor(c[i] - h + 1e-9));
        hi[i] = Math.min(200, Math.ceil(c[i] + h - 1e-9));
        if (hi[i] - lo[i] < 1){ lo[i] = Math.floor(c[i]); hi[i] = lo[i] + 1; }
      }
    }
    I.spanne = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    if (z <= 1 + 1e-9 || D2())
      for (var j = 0; j < 3; j++){ lo[j] = Math.min(lo[j], I.box.lo[j]); hi[j] = Math.max(hi[j], I.box.hi[j]); }
    /* Die Achsen beginnen im Ursprung und zeigen ins Positive */
    if (!D2()) for (var a = 0; a < 3; a++) hi[a] = Math.max(hi[a], 1);
    I.lo = lo; I.hi = hi;
  }
  function groesse(){
    var w = Math.max(280, Math.round(bild.clientWidth || 600));
    I.W = w; I.H = Math.round(Math.min(560, Math.max(300, w * (D2() ? 0.72 : 0.78))));
  }
  /** Maßstab so, dass der Kasten ins Bild passt - im 3D-Modus bei jeder
      Drehung um die senkrechte Achse (beim Drehen springt dann nichts) */
  function einpassen(){
    groesse();
    I.fit = { lo: I.box.lo.slice(), hi: I.box.hi.slice() };
    I.lo = I.fit.lo.slice(); I.hi = I.fit.hi.slice();
    I.mitte = [0, 1, 2].map(function(j){ return (I.lo[j] + I.hi[j]) / 2; });
    var mx = 1e-9, my = 1e-9, ecken = [];
    if (D2()) [I.lo[0], I.hi[0]].forEach(function(x){ [I.lo[1], I.hi[1]].forEach(function(y){ ecken.push([x, y, 0]); }); });
    else {
      /* was gezeichnet wird: Achsen (mit Pfeil), Bodengitter, Objekte, Ebenen im Kasten */
      for (var a = 0; a < 3; a++){ var e0 = [0, 0, 0], e1 = [0, 0, 0]; e0[a] = I.lo[a]; e1[a] = I.hi[a] + 0.9; ecken.push(e0, e1); }
      [I.lo[0], I.hi[0]].forEach(function(x){ [I.lo[1], I.hi[1]].forEach(function(y){ ecken.push([x, y, 0]); }); });
      ecken = ecken.concat(stellen());
      I.objekte.forEach(function(o){ if (o.typ === 'ebene'){ var pl = ebeneImKasten(o.n, o.d, I.lo, I.hi); if (pl) ecken = ecken.concat(pl); } });
    }
    if (D2()){
      ecken.forEach(function(p){ mx = Math.max(mx, Math.abs(p[0] - I.mitte[0])); my = Math.max(my, Math.abs(p[1] - I.mitte[1])); });
      I.k0 = Math.min((I.W / 2 - 26) / mx, (I.H / 2 - 26) / my);
    } else {
      for (var i = 0; i < 16; i++){
        var C = kamera({ az: i * Math.PI / 8, el: I.kam.el });
        ecken.forEach(function(p){ var q = vs(p, I.mitte); mx = Math.max(mx, Math.abs(dot(q, C.r))); my = Math.max(my, Math.abs(dot(q, C.o))); });
      }
      I.k0 = Math.min((I.W / 2 - 22) / mx, (I.H / 2 - 22) / my);
    }
    I.zoom = 1; I.pan = [0, 0];
  }
  function K(){ return I.k0 * I.zoom; }
  var CAM = kamera(I.kam), MX = 0, MY = 0;
  function projVorbereiten(){
    CAM = kamera(I.kam);
    MX = D2() ? I.mitte[0] : dot(I.mitte, CAM.r);
    MY = D2() ? I.mitte[1] : dot(I.mitte, CAM.o);
  }
  /** Weltpunkt → [x, y, Tiefe] im Bild */
  function S(p){
    var X, Y, Dz;
    if (D2()){ X = p[0]; Y = p[1]; Dz = 0; }
    else { X = dot(p, CAM.r); Y = dot(p, CAM.o); Dz = dot(p, CAM.n); }
    return [I.W / 2 + I.pan[0] + (X - MX) * K(), I.H / 2 + I.pan[1] - (Y - MY) * K(), Dz];
  }
  /** Bildschirmpunkt → Weltpunkt (2D) */
  function welt2(x, y){ return [MX + (x - I.W / 2 - I.pan[0]) / K(), MY - (y - I.H / 2 - I.pan[1]) / K(), 0]; }
  function f2(x){ return Math.round(x * 10) / 10; }
  /** Eine Ansicht, in der keine Ebene als Strich und kein Vektor als Punkt
      erscheint - die Startansicht, wenn es geht. */
  function guteKamera(){
    /* Wie gut sieht man alles? Vektoren und Geraden nicht von vorn (sonst nur
       ein kurzer Stummel), Ebenen nicht von der Kante. Gezählt wird das
       Schlechteste; ein Blick nah an der üblichen Ansicht ist besser. */
    var guete = function(k){
      var Nb = kamera(k).n, g = 1;
      var sicht = function(w){ var l = laenge(w); return l < EPS ? 1 : laenge(vk(w, Nb)) / l; };
      /* auch keine Achse genau von vorn - sonst taugt ihr Pfeil nicht zum Ziehen */
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(function(e){ g = Math.min(g, 0.1 + sicht(e)); });
      I.objekte.forEach(function(o){
        if (o.typ === 'ebene'){
          g = Math.min(g, 1.6 * Math.abs(dot(o.n, Nb)) / (laenge(o.n) || 1));
          if (o.form === 'par') g = Math.min(g, sicht(o.u), sicht(o.v));
        }
        if (o.typ === 'gerade' || o.typ === 'vektor') g = Math.min(g, sicht(o.u));
        /* Stütz- und Anfangspunkte: nicht genau hinter dem Ursprung */
        var a = anfangVon(o);
        if (a && laenge(a) > EPS) g = Math.min(g, 0.25 + sicht(a));
        if (o.typ === 'punkt' && laenge(o.p) > EPS) g = Math.min(g, 0.25 + sicht(o.p));
      });
      return g;
    };
    var best = { az: KAM0.az, el: KAM0.el }, bw = guete(best);
    if (bw >= 0.6) return best;
    [0, -0.2, 0.2, -0.4, 0.4, -0.6, 0.6].forEach(function(da){
      [0, -0.13, 0.12, -0.23].forEach(function(de){
        var k = { az: KAM0.az + da, el: KAM0.el + de }, w = guete(k) - 0.25 * Math.abs(da) - 0.3 * Math.abs(de);
        if (w > bw + 1e-9){ bw = w; best = k; }
      });
    });
    return best;
  }

  /* ── Rechnen mit Vektoren (Vektorseite) ── */
  function vektoren(){ return I.objekte.filter(function(o){ return o.typ === 'vektor'; }); }
  /** Ergebnis der gewählten Rechnung: { a (Anfang), u, name, hilf? } oder null */
  function rechnungErgebnis(){
    if (!I.rechnen || I.rech.op === 'keine') return null;
    var v = vektoren(), a = v[I.rech.a], b = v[I.rech.b];
    if (!a) return null;
    if (I.rech.op === 'vielfaches') return { a: a.a, u: mul(a.u, I.rech.k), name: zahlText(I.rech.k) + ' · ' + a.name };
    if (!b) return null;
    /* Summe: b an die Spitze von a; Differenz: b an den Anfang von a, das
       Ergebnis zeigt von der Spitze von b zur Spitze von a */
    if (I.rech.op === 'summe') return { a: a.a, u: add(a.u, b.u), name: a.name + ' + ' + b.name, hilf: { a: add(a.a, a.u), u: b.u, nr: I.objekte.indexOf(b) } };
    if (I.rech.op === 'differenz') return { a: add(a.a, b.u), u: sub(a.u, b.u), name: a.name + ' − ' + b.name,
      hilf: istNull(sub(a.a, b.a)) ? null : { a: a.a, u: b.u, nr: I.objekte.indexOf(b) } };
    return null;
  }

  /* ── Zeichnen ── */
  function farben(){
    var d = DUNKEL();
    return { achse: d ? '#c8d0d8' : '#222', neg: d ? '#59636d' : '#b4b4b4', gitter: d ? '#262f36' : '#e6e9ec',
             zahl: d ? '#9aa5b1' : '#555', grund: d ? '#1b2026' : '#fff', hilfe: d ? '#ffd54f' : '#b06c00' };
  }
  function linie(A, B, farbe, breite, extra){
    return '<line x1="' + f2(A[0]) + '" y1="' + f2(A[1]) + '" x2="' + f2(B[0]) + '" y2="' + f2(B[1]) + '" stroke="' + farbe + '" stroke-width="' + breite + '"'
      + ' stroke-linecap="round"' + (extra || '') + '/>';
  }
  function spitzePx(B, ux, uy, s, farbe){
    var w = s * 0.45, C = [B[0] - ux * s, B[1] - uy * s];
    return '<polygon points="' + f2(B[0]) + ',' + f2(B[1]) + ' ' + f2(C[0] - uy * w) + ',' + f2(C[1] + ux * w) + ' ' + f2(C[0] + uy * w) + ',' + f2(C[1] - ux * w) + '" fill="' + farbe + '"/>';
  }
  function textPx(x, y, t, farbe, gross, anker, kursiv){
    return '<text x="' + f2(x) + '" y="' + f2(y) + '" fill="' + farbe + '" font-size="' + (gross || 14) + '"'
      + (anker ? ' text-anchor="' + anker + '"' : '') + (kursiv === false ? '' : ' font-style="italic"')
      + ' font-weight="bold" paint-order="stroke" stroke="' + farben().grund + '" stroke-width="3.2" stroke-linejoin="round">' + esc(t) + '</text>';
  }
  /** Name eines Vektors mit Pfeil darüber */
  function vekNamePx(x, y, t, farbe, gross){
    var g = gross || 15, w = Math.max(7, t.length * g * 0.52), y0 = y - g * 0.92, x0 = x + 1;
    return textPx(x, y, t, farbe, g)
      + '<path d="M' + f2(x0) + ' ' + f2(y0) + 'h' + f2(w) + '" stroke="' + farbe + '" stroke-width="1.4" fill="none"/>'
      + spitzePx([x0 + w + 2, y0], 1, 0, 5, farbe);
  }
  /** Flächen, die Linien dahinter verdecken (nur 3D) */
  var FL = [];
  /** Strecke a-b (Welt); was hinter einer Ebene liegt, gestrichelt und blasser */
  function strecke(a, b, farbe, breite, strich){
    var A = S(a), B = S(b);
    if (D2() || !FL.length) return linie(A, B, farbe, breite, strich ? ' stroke-dasharray="' + strich + '"' : '');
    var L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.min(48, Math.round(L / 12))), h = '';
    var stuecke = [];
    for (var i = 0; i < n; i++){
      var m = va(a, vm(vs(b, a), (i + 0.5) / n)), v = verdeckt(m, CAM.n, FL);
      if (stuecke.length && stuecke[stuecke.length - 1].v === v) stuecke[stuecke.length - 1].bis = i + 1;
      else stuecke.push({ v: v, von: i, bis: i + 1 });
    }
    stuecke.forEach(function(s){
      var P0 = S(va(a, vm(vs(b, a), s.von / n))), P1 = S(va(a, vm(vs(b, a), s.bis / n)));
      if (s.v) h += linie(P0, P1, farbe, Math.max(1, breite - 0.6), ' stroke-dasharray="5 4" stroke-opacity="0.55"');
      else h += linie(P0, P1, farbe, breite, strich ? ' stroke-dasharray="' + strich + '"' : '');
    });
    return h;
  }
  function pfeil(a, b, farbe, breite, strich){
    var A = S(a), B = S(b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    if (L < 1) return '';
    var ux = dx / L, uy = dy / L, s = Math.min(13, L * 0.45);
    var hinten = (L > 1e-6) ? va(a, vm(vs(b, a), (L - s * 0.85) / L)) : a;
    var zu = !D2() && FL.length && verdeckt(b, CAM.n, FL);
    return strecke(a, hinten, farbe, breite, strich) + (zu ? '<g opacity="0.55">' + spitzePx(B, ux, uy, s, farbe) + '</g>' : spitzePx(B, ux, uy, s, farbe));
  }
  /* Griffe: ● Spitze, ■ Anfang, ◆ Mitte - mit großer, unsichtbarer Trefferfläche
     für den Finger. Die Spitzen liegen obenauf, darunter die Anfänge,
     zuunterst die Mitten. Ist ein Pfeil im Bild kurz, entfällt seine Mitte. */
  var G = { mitte: '', anfang: '', spitze: '' };
  function griff(p, form, farbe, nr, rolle, titel){
    if (form === 'raute'){
      var ob = I.objekte[nr], v = ob && vektorDerRolle(ob, rolle), a0 = ob && anfangVon(ob);
      if (v && a0){ var P0 = S(a0), Q0 = S(add(a0, v)); if (Math.hypot(Q0[0] - P0[0], Q0[1] - P0[1]) < 44) return; }
    }
    var A = S(p), x = f2(A[0]), y = f2(A[1]), h, rand = farben().grund;
    var an = I.fokus && I.fokus.nr === nr && I.fokus.rolle === rolle;
    if (form === 'kreis') h = '<circle cx="' + x + '" cy="' + y + '" r="6" fill="' + farbe + '" stroke="' + rand + '" stroke-width="2"/>';
    else if (form === 'quadrat') h = '<rect x="' + f2(x - 5.5) + '" y="' + f2(y - 5.5) + '" width="11" height="11" fill="' + farbe + '" stroke="' + rand + '" stroke-width="2"/>';
    else h = '<polygon points="' + x + ',' + f2(y - 7.5) + ' ' + f2(x + 7.5) + ',' + y + ' ' + x + ',' + f2(y + 7.5) + ' ' + f2(x - 7.5) + ',' + y + '" fill="' + rand + '" stroke="' + farbe + '" stroke-width="2.2"/>';
    if (an) h = '<circle cx="' + x + '" cy="' + y + '" r="11" fill="none" stroke="' + farbe + '" stroke-width="1.6" stroke-opacity="0.7"/>' + h;
    var r = (form === 'kreis') ? 16 : (form === 'quadrat' ? 14 : 11);
    G[form === 'raute' ? 'mitte' : (form === 'quadrat' ? 'anfang' : 'spitze')] +=
      '<g class="rs-griff" data-nr="' + nr + '" data-rolle="' + rolle + '"><title>' + esc(titel || '') + '</title>'
      + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="transparent"/>' + h + '</g>';
  }
  /** Lässt sich der Griff an den Achsenpfeilen ziehen - und an welchen? */
  function pfeilAchsen(nr, rolle){
    var o = I.objekte[nr];
    if (!o || D2() || /-mitte$/.test(rolle)) return [];
    if (/^spur/.test(rolle)) return [+rolle.slice(4)];
    if (o.typ === 'ebene' && o.fest && (rolle === 'p' || rolle === 'u' || rolle === 'v' || rolle === 'n')) return [];
    if (o.typ === 'gerade' && o.fest && (rolle === 'p' || rolle === 'u')) return [];
    return [0, 1, 2];
  }
  /** Ort eines Griffs (Welt) */
  function griffOrt(o, rolle){
    if (rolle === 'p' || rolle === 'a') return anfangVon(o);
    if (/^spur/.test(rolle)){ var i0 = +rolle.slice(4), q = [0, 0, 0]; q[i0] = spuren(o)[i0]; return q; }
    var v = vektorDerRolle(o, rolle);
    if (!v) return null;
    return /-mitte$/.test(rolle) ? add(anfangVon(o), mul(v, 0.5)) : add(anfangVon(o), v);
  }
  /** kleine Pfeile entlang der Achsen am Griff unter der Maus (oder beim Ziehen) */
  function achsenPfeile(){
    var f = I.ziehen || I.fokus;
    if (!f) return '';
    var o = I.objekte[f.nr];
    if (!o) return '';
    var achsen = pfeilAchsen(f.nr, f.rolle), ort = I.ziehen ? I.ziehen.start3 : griffOrt(o, f.rolle);
    if (!achsen.length || !ort) return '';
    if (I.ziehen) ort = griffOrt(o, f.rolle) || ort;
    var F = farben(), A = S(ort), h = '', namen = N().ax;
    achsen.forEach(function(i){
      var e = [0, 0, 0]; e[i] = 1;
      var B = S(va(ort, e)), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
      if (L < 5) return;                                /* Achse zeigt fast auf den Betrachter */
      var ux = dx / L, uy = dy / L, aktiv = I.ziehen && I.ziehen.modus === i;
      var c = aktiv ? F.hilfe : (DUNKEL() ? '#e3e7ea' : '#3a4148');
      var a1 = [A[0] + ux * 11, A[1] + uy * 11], b1 = [A[0] + ux * 38, A[1] + uy * 38];
      var a2 = [A[0] - ux * 11, A[1] - uy * 11], b2 = [A[0] - ux * 38, A[1] - uy * 38];
      if (I.ziehen && !aktiv) c = DUNKEL() ? '#7d8790' : '#9aa1a8';
      h += '<g class="rs-pfeil" data-nr="' + f.nr + '" data-rolle="' + f.rolle + '" data-achse="' + i + '">'
        + '<title>' + esc(T('entlang der ' + namen[i] + '-Achse ziehen', 'drag along the ' + namen[i] + '-axis')) + '</title>'
        + linie(a1, b1, 'transparent', 16) + linie(a2, b2, 'transparent', 16)
        + linie(a1, [b1[0] - ux * 6, b1[1] - uy * 6], F.grund, 5) + linie(a2, [b2[0] + ux * 6, b2[1] + uy * 6], F.grund, 5)
        + linie(a1, [b1[0] - ux * 6, b1[1] - uy * 6], c, 2.2) + linie(a2, [b2[0] + ux * 6, b2[1] + uy * 6], c, 2.2)
        + spitzePx(b1, ux, uy, 8, c) + spitzePx(b2, -ux, -uy, 8, c)
        + textPx(b1[0] + ux * 9 - 3, b1[1] + uy * 9 + 4, namen[i], c, 12, 'middle')
        + '</g>';
    });
    return h;
  }
  /* ── Achsen und Gitter ── */
  function achsenSVG(){
    var F = farben(), h = '', namen = N().ax, i;
    if (D2()){
      /* Gitter und Achsen über das ganze Bild */
      var w0 = welt2(0, I.H), w1 = welt2(I.W, 0), st = schrittFuer(Math.max(w1[0] - w0[0], w1[1] - w0[1]), 16);
      var dichte = st * K() < 9;
      if (!dichte){
        for (i = Math.ceil(w0[0] / st); i * st <= w1[0]; i++) if (i) h += linie(S([i * st, w0[1], 0]), S([i * st, w1[1], 0]), F.gitter, 1);
        for (i = Math.ceil(w0[1] / st); i * st <= w1[1]; i++) if (i) h += linie(S([w0[0], i * st, 0]), S([w1[0], i * st, 0]), F.gitter, 1);
      }
      var O = S([0, 0, 0]), xr = I.W - 8, yo = 8;
      if (O[1] > 4 && O[1] < I.H - 4){
        h += linie([4, O[1]], [xr - 6, O[1]], F.achse, 1.6) + spitzePx([xr, O[1]], 1, 0, 10, F.achse);
        h += textPx(xr - 4, O[1] - 9, namen[0], F.achse, 15, 'end');
      }
      if (O[0] > 4 && O[0] < I.W - 4){
        h += linie([O[0], I.H - 4], [O[0], yo + 6], F.achse, 1.6) + spitzePx([O[0], yo], 0, -1, 10, F.achse);
        h += textPx(O[0] + 9, yo + 12, namen[1], F.achse, 15, 'start');
      }
      var jede = (st * K() < 22) ? 2 : 1;
      for (i = Math.ceil(w0[0] / st); i * st <= w1[0]; i++){
        if (!i || i % jede) continue;
        var A = S([i * st, 0, 0]);
        if (A[0] > xr - 18 || A[1] < 0 || A[1] > I.H) continue;
        h += linie([A[0], A[1] - 4], [A[0], A[1] + 4], F.achse, 1.2)
          + '<text x="' + f2(A[0]) + '" y="' + f2(A[1] + 16) + '" font-size="11" text-anchor="middle" fill="' + F.zahl + '">' + esc(zahlText(i * st)) + '</text>';
      }
      for (i = Math.ceil(w0[1] / st); i * st <= w1[1]; i++){
        if (!i || i % jede) continue;
        var B = S([0, i * st, 0]);
        if (B[1] < yo + 18 || B[0] < 0 || B[0] > I.W) continue;
        h += linie([B[0] - 4, B[1]], [B[0] + 4, B[1]], F.achse, 1.2)
          + '<text x="' + f2(B[0] - 7) + '" y="' + f2(B[1] + 4) + '" font-size="11" text-anchor="end" fill="' + F.zahl + '">' + esc(zahlText(i * st)) + '</text>';
      }
      return h;
    }
    /* 3D: Gitter auf dem Boden (x-y-Ebene), Achsen im Kasten */
    var gesamt = Math.max(I.hi[0] - I.lo[0], I.hi[1] - I.lo[1], I.hi[2] - I.lo[2]);
    var spanne = I.spanne || gesamt, st3 = Math.max(schrittFuer(spanne, 9), schrittFuer(gesamt, 60));
    for (i = Math.ceil(I.lo[0] / st3); i * st3 <= I.hi[0]; i++) h += linie(S([i * st3, I.lo[1], 0]), S([i * st3, I.hi[1], 0]), F.gitter, 1);
    for (i = Math.ceil(I.lo[1] / st3); i * st3 <= I.hi[1]; i++) h += linie(S([I.lo[0], i * st3, 0]), S([I.hi[0], i * st3, 0]), F.gitter, 1);
    for (var a = 0; a < 3; a++){
      var e0 = [0, 0, 0], e1 = [0, 0, 0], e2 = [0, 0, 0];
      e0[a] = I.lo[a]; e1[a] = I.hi[a] + 0.6; e2[a] = 1;
      if (I.lo[a] < 0) h += linie(S(e0), S([0, 0, 0]), F.neg, 1.3);
      var P0 = S([0, 0, 0]), P1 = S(e1), dx = P1[0] - P0[0], dy = P1[1] - P0[1], L = Math.hypot(dx, dy);
      if (L > 1) h += linie(P0, [P1[0] - dx / L * 8, P1[1] - dy / L * 8], F.achse, 1.6) + spitzePx(P1, dx / L, dy / L, 10, F.achse);
      var u = S(e2), ul = Math.hypot(u[0] - P0[0], u[1] - P0[1]) * st3;
      if (ul >= 8){
        var nx = -(u[1] - P0[1]), ny = (u[0] - P0[0]), nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        if (nx > 0 || (Math.abs(nx) < 1e-6 && ny < 0)){ nx = -nx; ny = -ny; }
        var jede3 = (ul < 20) ? 2 : 1;
        for (i = Math.ceil(I.lo[a] / st3); i * st3 <= I.hi[a] + 1e-9; i++){
          if (!i || i % jede3) continue;
          var q = [0, 0, 0]; q[a] = i * st3;
          var T0 = S(q);
          h += linie([T0[0] - nx * 3.5, T0[1] - ny * 3.5], [T0[0] + nx * 3.5, T0[1] + ny * 3.5], i < 0 ? F.neg : F.achse, 1.2)
            + '<text x="' + f2(T0[0] + nx * 12) + '" y="' + f2(T0[1] + ny * 12 + 4) + '" font-size="10.5" text-anchor="middle" fill="' + (i < 0 ? F.neg : F.zahl) + '">' + esc(zahlText(i * st3)) + '</text>';
        }
      }
      if (L > 1) h += textPx(P1[0] + dx / L * 12 + (Math.abs(dx) < 3 ? 8 : 0), P1[1] + dy / L * 12 + 5, namen[a], F.achse, 15, 'middle');
    }
    return h;
  }
  /** gestrichelter Weg vom Ursprung zum Punkt entlang der Achsen - so liest
      man ab, wo ein Punkt wirklich liegt */
  function koordinatenWeg(p, farbe){
    var x = [p[0], 0, 0], y = [p[0], p[1], 0];
    var d = ' stroke-dasharray="3 3"';
    if (D2()) return linie(S(x), S(y), farbe, 1.3, d) + linie(S([0, p[1], 0]), S(y), farbe, 1.3, d);
    return linie(S([0, 0, 0]), S(x), farbe, 1.3, d) + linie(S(x), S(y), farbe, 1.3, d) + linie(S(y), S(p), farbe, 1.3, d);
  }
  var TIP = {
    p: function(o){ return o.typ === 'punkt' ? T('Punkt: ziehen ändert die Koordinaten', 'point: drag to change the coordinates')
                                        : T('Stützpunkt: ziehen verschiebt', 'support point: drag to move'); },
    a: function(){ return T('Anfang: ziehen verschiebt den Vektor', 'start: drag to move the vector'); },
    spitze: function(){ return T('Spitze: ziehen ändert die Koordinaten', 'tip: drag to change the coordinates'); },
    mitte: function(){ return T('Mitte: ziehen verlängert oder verkürzt', 'middle: drag to lengthen or shorten'); },
    spur: function(){ return T('Spurpunkt: ziehen verschiebt ihn auf seiner Achse', 'trace point: drag it along its axis'); },
    n: function(){ return T('Spitze des Normalenvektors: ziehen dreht die Ebene', 'tip of the normal vector: drag to turn the plane'); },
    fest: function(){ return T('Ebene fest: ziehen verschiebt nur innerhalb der Ebene', 'plane held: dragging only moves within the plane'); },
    festN: function(){ return T('Ebene fest: ziehen verlängert oder verkürzt den Normalenvektor - die Ebene bleibt', 'plane held: dragging lengthens or shortens the normal vector - the plane stays'); },
    festGp: function(){ return T('Gerade fest: ziehen verschiebt den Stützpunkt auf der Geraden', 'line held: dragging moves the support point along the line'); },
    festGu: function(){ return T('Gerade fest: ziehen verlängert oder verkürzt den Richtungsvektor - die Gerade bleibt', 'line held: dragging lengthens or shortens the direction vector - the line stays'); }
  };
  function zeichnen(){
    if (!I.sichtbar) return;
    groesse();
    projVorbereiten();
    kastenAktuell();
    svg.setAttribute('viewBox', '0 0 ' + I.W + ' ' + I.H);
    svg.setAttribute('width', I.W); svg.setAttribute('height', I.H);
    svg.classList.toggle('zweid', D2());
    var F = farben(), flaechen = '', linien = '', pfeile = '', punkte = '', marken = '';
    G = { mitte: '', anfang: '', spitze: '' };
    var O = [0, 0, 0];
    /* Ebenen: Vieleck im Kasten, gerastert; die hinteren zuerst */
    FL = [];
    if (!D2()){
      I.objekte.forEach(function(o, nr){
        if (o.typ !== 'ebene') return;
        var poly = ebeneImKasten(o.n, o.d, I.lo, I.hi);
        if (!poly) return;
        var m = [0, 0, 0]; poly.forEach(function(p){ m = va(m, p); }); m = vm(m, 1 / poly.length);
        FL.push({ nr: nr, n: o.n, d: o.d, poly: poly, z: dot(m, CAM.n), m: m });
      });
      FL.sort(function(a, b){ return a.z - b.z; });
      var gesamtE = Math.max(I.hi[0] - I.lo[0], I.hi[1] - I.lo[1], I.hi[2] - I.lo[2]);
      var spanne = I.spanne || gesamtE, rs = Math.max(schrittFuer(spanne, 9), schrittFuer(gesamtE, 60));
      FL.forEach(function(E){
        var c = farbeVon(E.nr), pts = E.poly.map(function(p){ var A = S(p); return f2(A[0]) + ',' + f2(A[1]); }).join(' ');
        flaechen += '<polygon points="' + pts + '" fill="' + c + '" fill-opacity="' + (DUNKEL() ? 0.2 : 0.15) + '"/>';
        rasterLinien(E.poly, E.n, rs).forEach(function(s){ flaechen += linie(S(s[0]), S(s[1]), c, 0.9, ' stroke-opacity="0.42"'); });
        flaechen += '<polygon points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="1.5" stroke-linejoin="round"/>';
        /* Name innen nahe der Ecke links oben */
        var e0 = E.poly[0], bw = Infinity;
        E.poly.forEach(function(p){ var A = S(p), w = A[0] + A[1] * 0.5; if (w < bw){ bw = w; e0 = p; } });
        var nm = S(va(E.m, vm(vs(e0, E.m), 0.8)));
        marken += textPx(nm[0], nm[1] + 5, I.objekte[E.nr].name, c, 16, 'middle');
      });
    }
    I.objekte.forEach(function(o, nr){
      var c = farbeVon(nr), pn = o.pName || '';      /* Stützpunkt nur mit Namen beschriften */
      if (o.typ === 'ebene'){
        if (D2()) return;
        var fest = o.fest && o.form === 'par';
        if (o.form === 'par'){
          var q = [o.p, add(o.p, o.u), add(add(o.p, o.u), o.v), add(o.p, o.v)];
          linien += strecke(q[1], q[2], c, 1.2, '4 3') + strecke(q[2], q[3], c, 1.2, '4 3');
          pfeile += pfeil(O, o.p, c, 1.4, '6 4') + pfeil(o.p, add(o.p, o.u), c, 2.8) + pfeil(o.p, add(o.p, o.v), c, 2.8);
          var mu = S(add(o.p, mul(o.u, 0.55))), mv = S(add(o.p, mul(o.v, 0.55)));
          marken += vekNamePx(mu[0] + 6, mu[1] - 7, 'u', c, 14) + vekNamePx(mv[0] + 6, mv[1] - 7, 'v', c, 14);
          if (pn){ var Sp = S(o.p); marken += textPx(Sp[0] - 10, Sp[1] - 8, pn, c, 14, 'end'); }
          griff(add(o.p, o.u), 'kreis', c, nr, 'u', fest ? TIP.fest() : TIP.spitze());
          griff(add(o.p, mul(o.u, 0.5)), 'raute', c, nr, 'u-mitte', TIP.mitte());
          griff(add(o.p, o.v), 'kreis', c, nr, 'v', fest ? TIP.fest() : TIP.spitze());
          griff(add(o.p, mul(o.v, 0.5)), 'raute', c, nr, 'v-mitte', TIP.mitte());
          griff(o.p, 'quadrat', c, nr, 'p', fest ? TIP.fest() : TIP.p(o));
        } else if (o.form === 'nor'){
          pfeile += pfeil(O, o.p, c, 1.4, '6 4') + pfeil(o.p, add(o.p, o.n), c, 2.8);
          /* rechter Winkel zwischen Normalenvektor und Ebene */
          var e = spannAus(o.n)[0], r0 = 0.45 * Math.min(laenge(o.n), 1.2) / laenge(e), nn = mul(o.n, 0.45 * Math.min(laenge(o.n), 1.2) / laenge(o.n));
          var w1 = add(o.p, mul(e, r0)), w2 = add(add(o.p, mul(e, r0)), nn), w3 = add(o.p, nn);
          linien += linie(S(w1), S(w2), c, 1.4) + linie(S(w2), S(w3), c, 1.4);
          var mn = S(add(o.p, mul(o.n, 0.6)));
          marken += vekNamePx(mn[0] + 7, mn[1] - 6, 'n', c, 14);
          if (pn){ var Sq = S(o.p); marken += textPx(Sq[0] - 10, Sq[1] - 8, pn, c, 14, 'end'); }
          griff(add(o.p, o.n), 'kreis', c, nr, 'n', o.fest ? TIP.festN() : TIP.n());
          griff(add(o.p, mul(o.n, 0.5)), 'raute', c, nr, 'n-mitte', T('Mitte: verlängern oder verkürzen - die Ebene bleibt', 'middle: lengthen or shorten - the plane stays'));
          griff(o.p, 'quadrat', c, nr, 'p', o.fest ? TIP.fest() : TIP.p(o));
        } else {
          /* Koordinatenform: Spurpunkte und Spurdreieck */
          var s = spuren(o), sp = [];
          s.forEach(function(x, i){ if (x !== null){ var q2 = [0, 0, 0]; q2[i] = x; sp.push({ i: i, q: q2 }); } });
          for (var a = 0; a < sp.length; a++) for (var b = a + 1; b < sp.length; b++) linien += strecke(sp[a].q, sp[b].q, c, 2.4);
          sp.forEach(function(x){
            /* festgehalten: Spurpunkte nur ansehen - Ziehen gäbe eine andere Ebene */
            if (!o.fest) griff(x.q, 'kreis', c, nr, 'spur' + x.i, TIP.spur());
            else { var Ag = S(x.q); punkte += '<circle cx="' + f2(Ag[0]) + '" cy="' + f2(Ag[1]) + '" r="3.5" fill="' + c + '"/>'; }
            var Ax = S(x.q);
            marken += textPx(Ax[0] + 9, Ax[1] - 9, 'S' + '₁₂₃'[x.i], c, 13);
          });
          if (o.fest){
            /* wie in der Normalenform: Stützpunkt und Normalenvektor - den
               Stützpunkt setzt die Probe in der Karte ein */
            pfeile += pfeil(O, o.p, c, 1.4, '6 4') + pfeil(o.p, add(o.p, o.n), c, 2.8);
            var mk = S(add(o.p, mul(o.n, 0.6)));
            marken += vekNamePx(mk[0] + 7, mk[1] - 6, 'n', c, 14);
            if (pn){ var Sk = S(o.p); marken += textPx(Sk[0] - 10, Sk[1] - 8, pn, c, 14, 'end'); }
            griff(add(o.p, o.n), 'kreis', c, nr, 'n', TIP.festN());
            griff(add(o.p, mul(o.n, 0.5)), 'raute', c, nr, 'n-mitte', T('Mitte: verlängern oder verkürzen - die Ebene bleibt', 'middle: lengthen or shorten - the plane stays'));
            griff(o.p, 'quadrat', c, nr, 'p', TIP.fest());
          } else if (!sp.length){
            /* Ebene durch den Ursprung: keine Spurpunkte - dann der Normalenvektor */
            pfeile += pfeil(o.p, add(o.p, o.n), c, 2.8);
            var mn2 = S(add(o.p, mul(o.n, 0.6)));
            marken += vekNamePx(mn2[0] + 7, mn2[1] - 6, 'n', c, 14);
            griff(add(o.p, o.n), 'kreis', c, nr, 'n', TIP.n());
          }
        }
      } else if (o.typ === 'gerade'){
        var seg;
        if (D2()){
          var w0 = welt2(0, I.H), w1 = welt2(I.W, 0);
          seg = geradeImKasten(o.p, [o.u[0], o.u[1], 0], [w0[0], w0[1], -1], [w1[0], w1[1], 1]);
        } else seg = geradeImKasten(o.p, o.u, vm(I.lo, 1.0), vm(I.hi, 1.0));
        if (seg){
          linien += strecke(seg[0], seg[1], c, 2.4);
          /* Name an ein Ende - lieber rechts, aber nicht unter die Zoomknöpfe */
          var E1 = S(seg[1]), E0 = S(seg[0]), Eb = (E1[0] > E0[0]) ? E1 : E0, Ea = (Eb === E1) ? E0 : E1;
          var kand = [[Eb, Ea], [Ea, Eb]].map(function(z){
            var gx = z[0][0] - z[1][0], gy = z[0][1] - z[1][1], gl = Math.hypot(gx, gy) || 1;
            return [Math.max(12, Math.min(I.W - 12, z[0][0] - gx / gl * 22)), Math.max(16, Math.min(I.H - 8, z[0][1] - gy / gl * 22 - 9))];
          });
          var frei = kand.filter(function(q){ return !(q[0] > I.W - 54 && q[1] < 136); });
          var lp = frei[0] || kand[0];
          marken += textPx(lp[0], lp[1], o.name, c, 16, 'middle');
        }
        pfeile += pfeil(O, o.p, c, 1.4, '6 4') + pfeil(o.p, add(o.p, o.u), c, 3);
        var mg = S(add(o.p, mul(o.u, 0.55)));
        marken += vekNamePx(mg[0] + 6, mg[1] - 7, 'u', c, 14);
        if (pn){ var Sg = S(o.p); marken += textPx(Sg[0] - 10, Sg[1] - 8, pn, c, 14, 'end'); }
        griff(add(o.p, o.u), 'kreis', c, nr, 'u', o.fest ? TIP.festGu() : T('Spitze des Richtungsvektors: ziehen dreht die Gerade', 'tip of the direction vector: drag to turn the line'));
        griff(add(o.p, mul(o.u, 0.5)), 'raute', c, nr, 'u-mitte', T('Mitte: verlängern oder verkürzen - die Gerade bleibt', 'middle: lengthen or shorten - the line stays'));
        griff(o.p, 'quadrat', c, nr, 'p', o.fest ? TIP.festGp() : TIP.p(o));
      } else if (o.typ === 'vektor'){
        pfeile += pfeil(o.a, add(o.a, o.u), c, 3);
        var mvk = S(add(o.a, mul(o.u, 0.5)));
        marken += vekNamePx(mvk[0] + 8, mvk[1] - 8, o.name, c, 15);
        if (o.von){ var Sv = S(o.a); marken += textPx(Sv[0] - 10, Sv[1] - 6, o.von, c, 14, 'end'); }
        if (o.bis){ var Sb = S(add(o.a, o.u)); marken += textPx(Sb[0] + 10, Sb[1] - 8, o.bis, c, 14); }
        griff(add(o.a, o.u), 'kreis', c, nr, 'u', TIP.spitze());
        griff(add(o.a, mul(o.u, 0.5)), 'raute', c, nr, 'u-mitte', TIP.mitte());
        griff(o.a, 'quadrat', c, nr, 'a', TIP.a());
      } else if (o.typ === 'punkt'){
        var Pp = S(o.p), zu = !D2() && FL.length && verdeckt(o.p, CAM.n, FL);
        punkte += '<circle cx="' + f2(Pp[0]) + '" cy="' + f2(Pp[1]) + '" r="4.5" fill="' + c + '"' + (zu ? ' fill-opacity="0.55"' : '') + '/>';
        marken += textPx(Pp[0] + 9, Pp[1] - 8, o.name + punktKurz(o.p), c, 13.5, null, false);
        griff(o.p, 'kreis', c, nr, 'p', TIP.p(o));
      }
    });
    /* Ergebnis einer Rechnung */
    var r = rechnungErgebnis();
    if (r){
      var rc = ROT();
      if (r.hilf) pfeile += pfeil(r.hilf.a, add(r.hilf.a, r.hilf.u), farbeVon(r.hilf.nr), 2, '6 4');
      pfeile += pfeil(r.a, add(r.a, r.u), rc, 3.2);
      var mr = S(add(r.a, mul(r.u, 0.5)));
      marken += textPx(mr[0] + 9, mr[1] + 18, r.name, rc, 14);
    }
    /* beim Ziehen: Hilfslinie entlang der Achse und der Weg zum Punkt */
    var hilfe = '', Z = I.ziehen;
    if (Z && Z.ort && Z.bewegt){
      if (typeof Z.modus === 'number' && !D2()){
        var ea = [0, 0, 0]; ea[Z.modus] = 1;
        var weit = 3 * Math.max(I.hi[0] - I.lo[0], I.hi[1] - I.lo[1], I.hi[2] - I.lo[2]);
        hilfe += linie(S(va(Z.start3, vm(ea, -weit))), S(va(Z.start3, vm(ea, weit))), F.hilfe, 1.2, ' stroke-dasharray="2 4"');
      }
      hilfe += koordinatenWeg(Z.ort, F.hilfe);
      if (Z.info){
        var rechts = Z.sx > I.W * 0.6;
        hilfe += '<text class="rs-info" x="' + f2(rechts ? Z.sx - 16 : Z.sx + 16) + '" y="' + f2(Math.max(16, Z.sy - 16)) + '" text-anchor="' + (rechts ? 'end' : 'start')
          + '" font-size="13" font-weight="bold" fill="' + F.hilfe + '" paint-order="stroke" stroke="' + F.grund + '" stroke-width="3">' + esc(Z.info) + '</text>';
      }
    }
    svg.innerHTML = achsenSVG() + flaechen + linien + pfeile + hilfe + punkte + marken + G.mitte + G.anfang + G.spitze + achsenPfeile();
    svg.setAttribute('aria-label', (D2() ? T('Koordinatensystem: ', 'coordinate system: ') : T('3D-Koordinatensystem: ', '3D coordinate system: '))
      + I.objekte.map(function(o){ return o.name; }).join(', '));
  }
  var bald = false;
  function neuMalen(){ if (bald) return; bald = true; requestAnimationFrame(function(){ bald = false; zeichnen(); }); }

  /* ── Ziehen, Drehen, Zoomen ── */
  function zeigerPos(ev){
    var r = svg.getBoundingClientRect();
    return [(ev.clientX - r.left) * I.W / (r.width || 1), (ev.clientY - r.top) * I.H / (r.height || 1)];
  }
  function stufe(x, s){ return Math.round(x / s) * s; }
  function vektorDerRolle(o, rolle){
    var r = rolle.replace('-mitte', '');
    return (r === 'u' || r === 'v' || r === 'n') ? o[r] : null;
  }
  function anfangVon(o){ return (o.typ === 'vektor') ? o.a : o.p; }
  /** Bildschirmrichtung einer Achse an einer Stelle (Pixel je Einheit) */
  function achsRichtung(i, an){ var e = [0, 0, 0]; e[i] = 1; var A = S(an), B = S(va(an, e)); return [B[0] - A[0], B[1] - A[1]]; }
  function fokusSetzen(f){
    var alt = I.fokus;
    I.fokus = f || I.gewaehlt || null;
    var gleich = (!alt && !I.fokus) || (alt && I.fokus && alt.nr === I.fokus.nr && alt.rolle === I.fokus.rolle);
    if (!gleich) neuMalen();
  }
  var ZEIGER = {};
  function zeigerZahl(){ return Object.keys(ZEIGER).length; }
  svg.addEventListener('contextmenu', function(ev){ ev.preventDefault(); });
  svg.addEventListener('pointerdown', function(ev){
    var pos = zeigerPos(ev);
    ZEIGER[ev.pointerId] = pos;
    try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
    if (zeigerZahl() === 2){
      /* zwei Finger: zoomen und verschieben */
      I.ziehen = null; I.drehen = null;
      var p = Object.keys(ZEIGER).map(function(k){ return ZEIGER[k]; });
      I.pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), c: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] };
      svg.classList.remove('zieht');
      return;
    }
    if (zeigerZahl() > 2) return;
    var g = ev.target.closest && ev.target.closest('[data-nr]');
    if (g && (ev.pointerType !== 'mouse' || ev.button === 0)){ ziehenStart(g, ev, pos); return; }
    if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 2) return;
    ev.preventDefault();
    I.drehen = { id: ev.pointerId, x: pos[0], y: pos[1], schieben: D2() || ev.button === 2 || ev.shiftKey, bewegt: false };
  });
  function ziehenStart(g, ev, pos){
    var nr = +g.getAttribute('data-nr'), rolle = g.getAttribute('data-rolle'), achse = g.getAttribute('data-achse'), o = I.objekte[nr];
    if (!o) return;
    ev.preventDefault();
    /* ein Feld, in dem eben noch getippt wurde, gibt den Fokus ab - sonst
       zöge es beim Ziehen nicht mit */
    var fo = document.activeElement;
    if (fo && fo.classList && fo.classList.contains('rs-in') && host.contains(fo)) fo.blur();
    var start3 = griffOrt(o, rolle), modus = null;
    if (/-mitte$/.test(rolle)) modus = 'eigen';
    else if (/^spur/.test(rolle)) modus = +rolle.slice(4);
    /* festgehalten: Stützpunkt auf der Geraden bzw. in der Ebene, Richtungs-
       und Normalenvektor nur strecken */
    else if (o.typ === 'gerade' && o.fest && rolle === 'p') modus = 'gerade';
    else if (o.typ === 'gerade' && o.fest && rolle === 'u') modus = 'skal';
    else if (o.typ === 'ebene' && o.fest && rolle === 'n') modus = 'skal';
    else if (o.typ === 'ebene' && o.fest && !D2() && (rolle === 'p' || rolle === 'u' || rolle === 'v')) modus = 'ebene';
    else if (achse !== null && achse !== '') modus = +achse;
    else if (D2()) modus = 'frei';
    I.ziehen = { id: ev.pointerId, nr: nr, rolle: rolle, modus: modus, basis: JSON.parse(JSON.stringify(o)), x0: pos[0], y0: pos[1], sx: pos[0], sy: pos[1],
                 start3: start3, ort: start3, info: '', bewegt: false, achsDir: null };
    if (typeof modus === 'number') I.ziehen.achsDir = achsRichtung(modus, start3);
    I.gewaehlt = { nr: nr, rolle: rolle };
    I.fokus = I.gewaehlt;
    svg.classList.add('zieht');
    neuMalen();
  }
  svg.addEventListener('pointermove', function(ev){
    var pos = zeigerPos(ev);
    if (ZEIGER[ev.pointerId]) ZEIGER[ev.pointerId] = pos;
    if (I.pinch && zeigerZahl() >= 2){
      ev.preventDefault();
      var p = Object.keys(ZEIGER).map(function(k){ return ZEIGER[k]; });
      var d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), c = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
      zoomUm(d / (I.pinch.d || 1), I.pinch.c);
      I.pan[0] += c[0] - I.pinch.c[0]; I.pan[1] += c[1] - I.pinch.c[1];
      I.pinch = { d: d, c: c };
      neuMalen();
      return;
    }
    var Z = I.ziehen;
    if (Z && Z.id === ev.pointerId){ ev.preventDefault(); ziehenBewegen(Z, pos); return; }
    var R = I.drehen;
    if (R && R.id === ev.pointerId){
      ev.preventDefault();
      var dx = pos[0] - R.x, dy = pos[1] - R.y;
      if (!R.bewegt && Math.hypot(dx, dy) < 3) return;
      R.bewegt = true; R.x = pos[0]; R.y = pos[1];
      if (R.schieben){ I.pan[0] += dx; I.pan[1] += dy; }
      else { I.kam.az -= dx * 0.008; I.kam.el = Math.max(-1.45, Math.min(1.45, I.kam.el + dy * 0.008)); }
      neuMalen();
      return;
    }
    /* Maus über einem Griff: Pfeile entlang der Achsen einblenden */
    if (ev.pointerType === 'mouse' && !ev.buttons){
      var g = ev.target.closest && ev.target.closest('[data-nr]');
      fokusSetzen(g ? { nr: +g.getAttribute('data-nr'), rolle: g.getAttribute('data-rolle') } : null);
    }
  });
  function zeigerWeg(ev){
    delete ZEIGER[ev.pointerId];
    if (zeigerZahl() < 2) I.pinch = null;
    if (I.ziehen && I.ziehen.id === ev.pointerId) ziehenEnde();
    if (I.drehen && I.drehen.id === ev.pointerId){
      var R = I.drehen;
      I.drehen = null;
      if (!R.bewegt){ I.gewaehlt = null; fokusSetzen(null); }    /* Tippen ins Leere: Auswahl weg */
      else geaendert();
    }
  }
  svg.addEventListener('pointerup', zeigerWeg);
  svg.addEventListener('pointercancel', zeigerWeg);
  svg.addEventListener('pointerleave', function(ev){ if (ev.pointerType === 'mouse' && !I.ziehen && !I.drehen) fokusSetzen(null); });
  svg.addEventListener('wheel', function(ev){
    ev.preventDefault();
    zoomUm(ev.deltaY < 0 ? 1.12 : 1 / 1.12, zeigerPos(ev));
    neuMalen();
    clearTimeout(svg._rad); svg._rad = setTimeout(geaendert, 400);
  }, { passive: false });
  /** um den Bildpunkt c zoomen - er bleibt, wo er ist */
  function zoomUm(f, c){
    var alt = I.zoom;
    I.zoom = Math.max(0.25, Math.min(8, I.zoom * f));
    var g = I.zoom / alt;
    I.pan[0] = c[0] - I.W / 2 - (c[0] - I.W / 2 - I.pan[0]) * g;
    I.pan[1] = c[1] - I.H / 2 - (c[1] - I.H / 2 - I.pan[1]) * g;
  }
  function ziehenBewegen(Z, pos){
    var dx = pos[0] - Z.x0, dy = pos[1] - Z.y0;
    Z.sx = pos[0]; Z.sy = pos[1];
    if (!Z.bewegt && Math.hypot(dx, dy) < 3) return;
    if (Z.modus === null){
      if (Math.hypot(dx, dy) < 7) return;
      /* die Achse, deren Bildschirmrichtung am besten zur Zugrichtung passt -
         sie bleibt für diesen Zug fest */
      var best = 0, bw = -1;
      for (var i = 0; i < 3; i++){
        var d = achsRichtung(i, Z.start3), l = Math.hypot(d[0], d[1]);
        if (l < 1e-6) continue;
        var w = Math.abs(dx * d[0] + dy * d[1]) / (l * Math.hypot(dx, dy));
        if (w > bw){ bw = w; best = i; }
      }
      Z.modus = best; Z.achsDir = achsRichtung(best, Z.start3);
    }
    Z.bewegt = true;
    anwenden(Z, dx, dy, pos);
    /* Liegt jetzt etwas außerhalb, wächst der Kasten (Bodengitter, Achsen,
       Ebenen) schon beim Ziehen mit - nicht erst beim Loslassen, sonst
       spränge das Bild danach noch einmal. Maßstab und Ausschnitt bleiben. */
    bereichBerechnen(true);
    neuMalen();
    felderBald();
  }
  var felderOffen = false;
  function felderBald(){ if (felderOffen) return; felderOffen = true; requestAnimationFrame(function(){ felderOffen = false; felderAbgleichen(); }); }
  function ziehenEnde(){
    var Z = I.ziehen;
    if (!Z) return;
    I.ziehen = null;
    svg.classList.remove('zieht');
    if (!Z.bewegt){ zeichnen(); return; }          /* nur angetippt: ausgewählt, Pfeile bleiben */
    /* nach dem Ziehen bleibt nichts ausgewählt - die Pfeile kommen beim
       nächsten Darüberfahren wieder, sonst lägen sie anderen Griffen im Weg */
    I.gewaehlt = null; I.fokus = null;
    /* Der Kasten ist beim Ziehen schon mitgewachsen - hier ändert sich
       nichts mehr; Maßstab und Ausschnitt bleiben ohnehin stehen. */
    bereichBerechnen(true);
    zeichnen(); felderAbgleichen(); geaendert();
  }
  /** den Zug auf das Objekt anwenden - immer ausgehend vom Stand beim Anfassen */
  function anwenden(Z, dx, dy, pos){
    var o = I.objekte[Z.nr], b = Z.basis, s = I.schritt, nm = N().ax;
    if (!o) return;
    if (Z.modus === 'skal'){
      /* an der Spitze strecken: Faktor in halben Schritten, nie 0 */
      var vs0 = vektorDerRolle(b, Z.rolle), as0 = anfangVon(b);
      var As = S(as0), Bs = S(add(as0, vs0)), ds = [Bs[0] - As[0], Bs[1] - As[1]], Ls = ds[0] * ds[0] + ds[1] * ds[1];
      if (Ls < 1) return;
      var fs = stufe(1 + (dx * ds[0] + dy * ds[1]) / Ls, 0.5);
      if (Math.abs(fs) < EPS) fs = (dx * ds[0] + dy * ds[1] < 0) ? -0.5 : 0.5;
      var neuS = mul(vs0, fs);
      if (setzeVektor(o, Z.rolle, neuS) === false) return;
      Z.ort = add(as0, neuS);
      Z.info = T('Faktor ', 'factor ') + zahlText(fs) + ': ' + (o.typ === 'ebene' ? 'n' : 'u') + ' = ' + punktText(neuS);
      return;
    }
    if (Z.modus === 'gerade'){
      /* Stützpunkt auf der Geraden: nicht nur von Gitterpunkt zu Gitterpunkt
         (die liegen oft weit auseinander), sondern in feinen Schritten - ½, ¼,
         ⅕ oder ⅒ des kleinsten Gitterschritts w, je nachdem, wie lang w im
         Bild ist. Nahe an einem Gitterpunkt rastet er dort ein. */
      var w = gitterSchritt(b.u), Ag = S(b.p), Wg = S(add(b.p, w)), dg = [Wg[0] - Ag[0], Wg[1] - Ag[1]], Lg = dg[0] * dg[0] + dg[1] * dg[1];
      if (Lg < 1e-6) return;
      var roh = (dx * dg[0] + dy * dg[1]) / Lg, lw = Math.sqrt(Lg), mt = feinTeiler(lw);
      var a0 = gitterAnker(b.p, w), ak = (a0 === null) ? 0 : a0;
      var tg = ak + Math.round((roh - ak) * mt) / mt;
      if (a0 !== null){ var tk = ak + Math.round(roh - ak); if (Math.abs(roh - tk) * lw < 6) tg = tk; }
      o.p = add(b.p, mul(w, rund(tg)));
      Z.ort = o.p;
      Z.info = (o.pName || T('Stützpunkt ', 'support point ')) + punktText(o.p);
      return;
    }
    if (Z.modus === 'eigen'){
      var v0 = vektorDerRolle(b, Z.rolle), a0 = anfangVon(b);
      var A = S(a0), B = S(add(a0, v0)), d = [B[0] - A[0], B[1] - A[1]], L2 = d[0] * d[0] + d[1] * d[1];
      if (L2 < 1) return;
      var f = stufe(1 + 2 * (dx * d[0] + dy * d[1]) / L2, 0.5);
      if (Math.abs(f) < EPS) f = (dx * d[0] + dy * d[1] < 0) ? -0.5 : 0.5;
      var neu = mul(v0, f);
      setzeVektor(o, Z.rolle, neu);
      Z.ort = add(a0, mul(neu, 0.5));
      Z.info = T('Faktor ', 'factor ') + zahlText(f);
      return;
    }
    var e;
    if (Z.modus === 'frei'){
      e = [stufe(dx / K(), s), stufe(-dy / K(), s), 0];
    } else if (Z.modus === 'ebene'){
      e = inDerEbene(b, Z.start3, pos, Z.rolle === 'p');
      if (!e) return;
    } else {
      var i = Z.modus, dr = Z.achsDir, L = dr[0] * dr[0] + dr[1] * dr[1];
      if (L < 1e-6) return;
      var t = stufe((dx * dr[0] + dy * dr[1]) / L, s);
      if (/^spur/.test(Z.rolle)){
        /* Spurpunkt auf seiner Achse verschieben - die anderen bleiben */
        var sp = spuren(b), wert = rund(sp[i] + t);
        if (Math.abs(wert) < EPS) return;
        var d0 = b.d;
        var n = [0, 1, 2].map(function(k){ return (k === i) ? d0 / wert : (sp[k] === null ? 0 : d0 / sp[k]); });
        var neuN = schoen(n), fak = (Math.abs(n[i]) > EPS) ? neuN[i] / n[i] : 1;
        o.n = neuN; o.d = rund(d0 * fak);
        ebeneAusKoo(o);
        var q = [0, 0, 0]; q[i] = wert; Z.ort = q;
        Z.info = nm[i] + ' = ' + zahlText(wert);
        return;
      }
      e = [0, 0, 0]; e[i] = t;
    }
    if (Z.rolle === 'p' || Z.rolle === 'a'){
      if (o.typ === 'vektor'){ o.a = add(b.a, e); Z.ort = o.a; Z.info = T('Anfang ', 'start ') + punktText(o.a); }
      else {
        o.p = add(b.p, e); Z.ort = o.p;
        if (o.typ === 'ebene') o.d = rund(dot(o.n, o.p));
        Z.info = (o.typ === 'punkt' ? o.name : (o.pName || T('Stützpunkt ', 'support point '))) + punktText(o.p);
      }
      return;
    }
    /* Spitze eines Vektors: seine Koordinaten ändern sich */
    var neu2 = add(vektorDerRolle(b, Z.rolle), e);
    if (istNull(neu2)) return;
    var nAlt = (o.typ === 'ebene') ? o.n.slice() : null;
    if (setzeVektor(o, Z.rolle, neu2) === false) return;
    /* Ebene fest: dieselbe Ebene - die Normale soll nicht umklappen */
    if (Z.modus === 'ebene' && nAlt && dot(o.n, nAlt) < 0){ o.n = mul(o.n, -1); o.d = rund(-o.d); }
    Z.ort = add(anfangVon(o), neu2);
    Z.info = ((o.typ === 'vektor') ? o.name : Z.rolle) + ' = ' + punktText(neu2);
  }
  /** Der kleinste „glatte" Schritt entlang u: ein Vielfaches von u, dessen
      Koordinaten Vielfache der Schrittweite sind (u = (4|6|10) → (2|3|5)) */
  function gitterSchritt(u){
    var s = I.schritt || 1, m = u.map(function(x){ return x / s; });
    if (!m.every(function(x){ return Math.abs(x - Math.round(x)) < 1e-9; })){
      /* Brüche (z. B. nach dem Strecken: (3|1,5|3)): die kleinste
         ganzzahlige Richtung, mal der Schrittweite → (2|1|2) */
      var gz = schoen(m);
      if (gz.every(function(x){ return Math.abs(x - Math.round(x)) < 1e-9; }) && !istNull(gz)) return gz.map(function(x){ return rund(x * s); });
      return u;
    }
    var g = 0;
    m.forEach(function(x){ g = ggT(g, Math.round(Math.abs(x))); });
    return (g > 1) ? mul(u, 1 / g) : u;
  }
  /** Festgehalten: wie fein der Stützpunkt rückt - ein Bruchteil 1/m des
      Gitterschritts (½, ¼, ⅕ oder ⅒), so dass ein Schritt im Bild noch gut
      10 Pixel lang ist. So bleiben die Koordinaten lesbare Dezimalzahlen. */
  function feinTeiler(px){
    var m = 1;
    [2, 4, 5, 10].forEach(function(k){ if (px / k >= 10) m = k; });
    return m;
  }
  /** Gerade fest: der Parameter t in [0; 1), für den p + t·w ein Punkt des
      Gitters ist - null, wenn die Gerade keinen Gitterpunkt trifft */
  function gitterAnker(p, w){
    var s = I.schritt || 1, i = [0, 1, 2].sort(function(a, b){ return Math.abs(w[b]) - Math.abs(w[a]); })[0];
    if (Math.abs(w[i]) < EPS) return null;
    var n = Math.ceil(Math.abs(w[i]) / s) + 1, g0 = Math.floor(p[i] / s);
    for (var k = -n; k <= n; k++){
      var t = ((g0 + k) * s - p[i]) / w[i];
      t -= Math.floor(t);
      if (t > 1 - 1e-9) t = 0;
      var ok = [0, 1, 2].every(function(j){ var x = (p[j] + t * w[j]) / s; return Math.abs(x - Math.round(x)) < 1e-7; });
      if (ok) return rund(t);
    }
    return null;
  }
  /** Ebene fest: Bildpunkt → Verschiebung innerhalb der Ebene. Der Punkt
      rastet auf den Kreuzungen des Rasters ein, das auf der Ebene zu sehen
      ist: zwei Koordinaten in Schritten, die dritte folgt aus der Gleichung.
      fein (Stützpunkt): dazwischen geht es in feineren Schritten weiter -
      nur nahe an einer Kreuzung rastet er dort ein. */
  function inDerEbene(b, start, pos, fein){
    var C = CAM, n = b.n, den = dot(n, C.n);
    if (Math.abs(den) / (laenge(n) || 1) < 0.08) return null;    /* Ebene von der Kante gesehen */
    var X = MX + (pos[0] - I.W / 2 - I.pan[0]) / K(), Y = MY - (pos[1] - I.H / 2 - I.pan[1]) / K();
    var basisP = va(vm(C.r, X), vm(C.o, Y));
    var t = (b.d - dot(n, basisP)) / den, q = va(basisP, vm(C.n, t));
    var ord = [0, 1, 2].sort(function(i, j){ return Math.abs(n[i]) - Math.abs(n[j]); }), c = ord[2];
    if (Math.abs(n[c]) < EPS) return null;
    var s = I.schritt;
    var auf = function(x, y){
      var r = [0, 0, 0]; r[ord[0]] = x; r[ord[1]] = y;
      r[c] = rund((b.d - n[ord[0]] * x - n[ord[1]] * y) / n[c]);
      return r;
    };
    var q2 = auf(stufe(q[ord[0]], s), stufe(q[ord[1]], s));
    if (fein){
      var A0 = S(q2);
      if (Math.hypot(A0[0] - pos[0], A0[1] - pos[1]) >= 6){
        var B1 = S(auf(q2[ord[0]] + s, q2[ord[1]])), B2 = S(auf(q2[ord[0]], q2[ord[1]] + s));
        var px = Math.min(Math.hypot(B1[0] - A0[0], B1[1] - A0[1]), Math.hypot(B2[0] - A0[0], B2[1] - A0[1]));
        var sf = s / feinTeiler(px);
        q2 = auf(rund(stufe(q[ord[0]], sf)), rund(stufe(q[ord[1]], sf)));
      }
    }
    return sub(q2, start);
  }
  /** einen Vektor eines Objekts setzen und Abhängiges nachziehen;
      false, wenn das nicht geht (Spannvektoren parallel, Nullvektor) */
  function setzeVektor(o, rolle, neu){
    var r = rolle.replace('-mitte', '');
    if (istNull(neu)) return false;
    if (o.typ === 'ebene'){
      var alt = o[r];
      o[r] = neu;
      var ok = (r === 'n') ? ebeneAusNor(o) : ebeneAusPar(o);
      if (!ok){ o[r] = alt; if (r === 'n') ebeneAusNor(o); else ebeneAusPar(o); return false; }
      return true;
    }
    o[r] = neu;
    return true;
  }

  /* ── Eingabefelder ── */
  var FELDER = [];            /* { el, hole() } - zum Abgleichen nach dem Ziehen */
  /** ein Zahlenfeld; beiEingabe(z) gibt false zurück, wenn der Wert nicht geht */
  function feld(hole, beiEingabe, titel){
    var i = document.createElement('input');
    i.type = 'text'; i.className = 'rs-in'; i.setAttribute('inputmode', 'decimal'); i.autocomplete = 'off';
    i.spellcheck = false; i.value = zahlText(hole());
    if (titel) i.setAttribute('aria-label', titel);
    i.addEventListener('focus', function(){ try { i.select(); } catch (e) {} });
    i.addEventListener('input', function(){
      var z = zahlLesen(i.value), ok = (z !== null) ? beiEingabe(z) : false;
      i.classList.toggle('err', z === null || ok === false);
    });
    i.addEventListener('blur', function(){ i.classList.remove('err'); i.value = zahlText(hole()); });
    i.addEventListener('keydown', function(ev){ if (ev.key === 'Enter') i.blur(); });
    FELDER.push({ el: i, hole: hole });
    return i;
  }
  function anzahl(){ return D2() ? 2 : 3; }
  function spalte(name, get, set){
    var w = document.createElement('span'); w.className = 'rs-vek';
    var l = document.createElement('span'); l.className = 'rs-kl l';
    var sp = document.createElement('span'); sp.className = 'rs-sp';
    var r = document.createElement('span'); r.className = 'rs-kl r';
    for (var k = 0; k < anzahl(); k++) (function(k){
      sp.appendChild(feld(function(){ return get()[k]; }, function(z){ var v = kopie(get()); v[k] = z; return set(v); },
        name + ', ' + (k + 1) + T('. Koordinate', '. coordinate')));
    })(k);
    w.appendChild(l); w.appendChild(sp); w.appendChild(r);
    return w;
  }
  function punktFelder(name, get, set){
    var w = document.createElement('span'); w.className = 'rs-zeile';
    var trenn = (N().sep === ';') ? ';' : '|', n = anzahl();
    w.appendChild(tx('('));
    for (var k = 0; k < n; k++) (function(k){
      w.appendChild(feld(function(){ return get()[k]; }, function(z){ var v = kopie(get()); v[k] = z; return set(v); },
        name + ', ' + (k + 1) + T('. Koordinate', '. coordinate')));
      if (k < n - 1) w.appendChild(tx(trenn));
    })(k);
    w.appendChild(tx(')'));
    return w;
  }
  function tx(inhalt, tex){
    var s = document.createElement('span'); s.className = 'rs-t';
    s.textContent = tex ? '\\(' + inhalt + '\\)' : inhalt;
    return s;
  }
  function vekName(n){ return '\\vec{' + n + '}'; }
  /** nach einer Eingabe: neu zeichnen (der Bereich wächst nur mit), die
      übrigen Felder nachziehen */
  function nach(){
    bereichBerechnen(true);
    zeichnen(); felderAbgleichen(); geaendert();
  }
  /** die Felder aller Objekte auf den Stand bringen - aber nicht das Feld,
      in dem gerade getippt wird */
  function felderAbgleichen(){
    FELDER.forEach(function(f){
      if (f.el === document.activeElement) return;
      var w = f.hole();
      if (w === null || w === undefined || !isFinite(w)) return;
      var t = zahlText(w);
      if (f.el.value !== t){ f.el.value = t; f.el.classList.remove('err'); }
    });
    infosZeigen();
  }
  /** Schloss: Gerade bzw. Ebene festhalten. Dann ändert Ziehen und Tippen
      nur noch die Darstellung - nie das Objekt selbst. */
  function schlossKnopf(o){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rs-schloss';
    var malen = function(){
      var g = (o.typ === 'gerade');
      b.classList.toggle('zu', !!o.fest);
      b.textContent = (o.fest ? '🔒 ' : '🔓 ') + (g ? (o.fest ? T('Gerade fest', 'line held') : T('Gerade frei', 'line free'))
                                                    : (o.fest ? T('Ebene fest', 'plane held') : T('Ebene frei', 'plane free')));
      b.setAttribute('aria-pressed', o.fest ? 'true' : 'false');
      b.title = g
        ? (o.fest ? T('Gerade fest: der Stützpunkt wandert nur auf der Geraden, der Richtungsvektor lässt sich nur strecken. Klick: wieder frei.',
                      'Line held: the support point only moves along the line, the direction vector can only be stretched. Click: free again.')
                  : T('Klick: Gerade festhalten - dann ändert Ziehen nur die Darstellung, nicht die Gerade.',
                      'Click: hold the line - then dragging only changes the representation, not the line.'))
        : (o.fest ? T('Ebene fest: der Stützpunkt wandert nur in der Ebene, Spannvektoren bleiben in ihr, der Normalenvektor lässt sich nur strecken. Klick: wieder frei.',
                      'Plane held: the support point only moves within the plane, direction vectors stay in it, the normal vector can only be stretched. Click: free again.')
                  : T('Klick: Ebene festhalten - dann ändert Ziehen nur die Darstellung, nicht die Ebene.',
                      'Click: hold the plane - then dragging only changes the representation, not the plane.'));
    };
    b.addEventListener('click', function(ev){
      ev.stopPropagation();
      o.fest = !o.fest;
      malen(); infosZeigen(); zeichnen(); geaendert();
      if (b._nachher) b._nachher();
    });
    malen();
    return b;
  }
  /** Welche Koordinate hat sich beim Tippen geändert? (-1: keine) */
  function geaenderteStelle(neu, alt){
    for (var i = 0; i < 3; i++) if (Math.abs(neu[i] - alt[i]) > 1e-12) return i;
    return -1;
  }
  /** Festgehalten: eine getippte Koordinate eines Punkts - der Punkt rückt
      auf der Geraden (p + t·u) bzw. in der Ebene so, dass sie stimmt.
      null, wenn das nicht geht (die Koordinate ist auf dem Objekt fest). */
  function festPunkt(o, neu){
    var i = geaenderteStelle(neu, o.p);
    if (i < 0) return o.p.slice();
    if (o.typ === 'gerade'){
      if (Math.abs(o.u[i]) < EPS) return null;
      var t = (neu[i] - o.p[i]) / o.u[i];
      return o.p.map(function(x, k){ return rund(x + t * o.u[k]); });
    }
    /* Ebene: eine der beiden anderen Koordinaten zieht mit (die mit dem
       größeren Koeffizienten), die dritte bleibt */
    var j = [0, 1, 2].filter(function(k){ return k !== i; }).sort(function(a, b){ return Math.abs(o.n[b]) - Math.abs(o.n[a]); })[0];
    if (Math.abs(o.n[j]) < EPS) return null;
    var q = o.p.slice(); q[i] = neu[i];
    q[j] = rund((o.d - o.n[(j + 1) % 3] * q[(j + 1) % 3] - o.n[(j + 2) % 3] * q[(j + 2) % 3]) / o.n[j]);
    return q;
  }
  /** Festgehalten: eine getippte Koordinate eines Richtungs- oder
      Normalenvektors - der Vektor wird passend gestreckt (nie 0). */
  function festVektor(alt, neu){
    var i = geaenderteStelle(neu, alt);
    if (i < 0) return alt.slice();
    if (Math.abs(alt[i]) < EPS || Math.abs(neu[i]) < EPS) return null;
    var f = neu[i] / alt[i];
    return alt.map(function(x){ return rund(x * f); });
  }
  /** Probe in der Koordinatenform: den Stützpunkt einsetzen - es kommt d heraus */
  function probeText(o){
    var nm = N().ax, p = o.p, teile = [], summe = 0;
    for (var i = 0; i < 3; i++){
      if (Math.abs(o.n[i]) < EPS) continue;
      var x = p[i], xt = (x < 0) ? '(' + zahlText(x) + ')' : zahlText(x);
      var k = o.n[i], kt = zahlText(Math.abs(k));
      teile.push({ neg: k < 0, t: kt + ' · ' + xt });
      summe += k * x;
    }
    var t = teile.map(function(q, j){ return (j === 0 ? (q.neg ? '−' : '') : (q.neg ? ' − ' : ' + ')) + q.t; }).join('');
    var ok = Math.abs(summe - o.d) < 1e-9;
    return esc(T('Probe mit dem Stützpunkt ', 'check with the support point ') + (o.pName ? o.pName : '') + punktText(p) + ': ')
      + '<b style="white-space:nowrap">' + esc(t + ' = ' + zahlText(rund(summe))) + (ok ? '\u00a0✓' : '\u00a0✗') + '</b>';
  }
  function ARTNAME(t){ return { punkt: T('Punkt', 'Point'), vektor: T('Vektor', 'Vector'), gerade: T('Gerade', 'Line'), ebene: T('Ebene', 'Plane') }[t]; }
  function karte(o, nr){
    var n = N();
    var k = document.createElement('div'); k.className = 'rs-karte'; k.setAttribute('data-typ', o.typ); k.setAttribute('data-name', o.name);
    k.style.borderLeftColor = farbeVon(nr);
    var kopf = document.createElement('div'); kopf.className = 'rs-kopf';
    kopf.appendChild(tx(o.typ === 'vektor' ? vekName(o.name) : o.name, true));
    var a = document.createElement('span'); a.className = 'rs-art'; a.textContent = ARTNAME(o.typ); kopf.appendChild(a);
    var weg = document.createElement('button'); weg.type = 'button'; weg.className = 'rs-weg'; weg.textContent = '✕';
    weg.title = T('entfernen', 'remove'); weg.setAttribute('aria-label', T('entfernen', 'remove') + ': ' + o.name);
    weg.addEventListener('click', function(){ I.objekte.splice(I.objekte.indexOf(o), 1); I.fokus = I.gewaehlt = null; karten(); nach(); });
    if (o.typ === 'gerade' || o.typ === 'ebene') kopf.appendChild(schlossKnopf(o));
    kopf.appendChild(weg);
    k.appendChild(kopf);
    var z = document.createElement('div'); z.className = 'rs-zeile';
    var flach = function(v){ if (D2()) v[2] = 0; return v; };
    if (o.typ === 'punkt'){
      z.appendChild(tx(o.name, true));
      z.appendChild(punktFelder(o.name, function(){ return o.p; }, function(v){ o.p = flach(v); nach(); return true; }));
      k.appendChild(z);
      var bz = document.createElement('div'); bz.className = 'rs-bez'; bz.setAttribute('data-nr', nr);
      k.appendChild(bz);
    } else if (o.typ === 'vektor'){
      z.appendChild(tx(vekName(o.name) + ' =', true));
      z.appendChild(spalte(o.name, function(){ return o.u; }, function(v){ v = flach(v); if (istNull(v)) return false; o.u = v; nach(); return true; }));
      var info = document.createElement('span'); info.className = 'rs-klein rs-laenge'; info.setAttribute('data-nr', nr); z.appendChild(info);
      k.appendChild(z);
      var z2 = document.createElement('div'); z2.className = 'rs-zeile rs-klein';
      z2.appendChild(tx(T('Anfangspunkt', 'starting point')));
      z2.appendChild(punktFelder(T('Anfangspunkt von ', 'starting point of ') + o.name, function(){ return o.a; }, function(v){ o.a = flach(v); nach(); return true; }));
      k.appendChild(z2);
    } else if (o.typ === 'gerade'){
      z.appendChild(tx(o.name + ':\\; ' + n.x + ' =', true));
      /* festgehalten: nur Eingaben, bei denen die Gerade dieselbe bleibt */
      z.appendChild(spalte(T('Stützvektor', 'position vector'), function(){ return o.p; }, function(v){
        v = flach(v);
        if (o.fest){ v = festPunkt(o, v); if (!v) return false; }
        o.p = v; nach(); return true; }));
      z.appendChild(tx('+\\; ' + n.par + ' \\cdot', true));
      z.appendChild(spalte(T('Richtungsvektor', 'direction vector'), function(){ return o.u; }, function(v){
        v = flach(v); if (istNull(v)) return false;
        if (o.fest){ v = festVektor(o.u, v); if (!v) return false; }
        o.u = v; nach(); return true; }));
      k.appendChild(z);
    } else if (o.typ === 'ebene'){
      var fb = ebenenFormen(o, n);
      k.appendChild(fb);
      var sk = kopf.querySelector('.rs-schloss');
      if (sk) sk._nachher = fb._formenMalen;
    }
    return k;
  }
  /** Ebene: alle drei Formen; ein Klick wählt, welche im Bild steht. Die
      Ansicht bleibt dabei, wie sie ist - nur die Hilfsvektoren wechseln. */
  function ebenenFormen(o, n){
    var box = document.createElement('div');
    var zeilen = [];
    var wechsel = function(f){ if (o.form !== f){ o.form = f; formenMalen(); } };
    /* Ebene fest: Eingaben nur, wenn die Ebene dieselbe bleibt */
    var parallel = function(v){ return Math.abs(dot(o.n, v)) < 1e-9; };
    var formen = [
      ['par', T('Parameterform', 'Parametric form'), function(z){
        z.appendChild(tx(o.name + ':\\; ' + n.x + ' =', true));
        z.appendChild(spalte(T('Stützvektor', 'position vector'), function(){ return o.p; }, function(v){
          if (o.fest){ v = festPunkt(o, v); if (!v) return false; }
          o.p = v; ebeneAusPar(o); wechsel('par'); nach(); return true; }));
        z.appendChild(tx('+\\; ' + n.par + ' \\cdot', true));
        z.appendChild(spalte(T('1. Spannvektor', '1st direction vector'), function(){ return o.u; }, function(v){
          if (o.fest && !parallel(v)) return false;
          var nAlt = o.n.slice(), ok = setzeVektor(o, 'u', v);
          if (ok && o.fest && dot(o.n, nAlt) < 0){ o.n = mul(o.n, -1); o.d = rund(-o.d); }
          wechsel('par'); nach(); return ok; }));
        z.appendChild(tx('+\\; ' + n.par2 + ' \\cdot', true));
        z.appendChild(spalte(T('2. Spannvektor', '2nd direction vector'), function(){ return o.v; }, function(v){
          if (o.fest && !parallel(v)) return false;
          var nAlt = o.n.slice(), ok = setzeVektor(o, 'v', v);
          if (ok && o.fest && dot(o.n, nAlt) < 0){ o.n = mul(o.n, -1); o.d = rund(-o.d); }
          wechsel('par'); nach(); return ok; }));
      }],
      ['nor', T('Normalenform', 'Normal form'), function(z){
        var stuetz = function(){ return spalte(T('Stützvektor', 'position vector'), function(){ return o.p; }, function(v){
          if (o.fest){ v = festPunkt(o, v); if (!v) return false; }
          o.p = v; ebeneAusNor(o); wechsel('nor'); nach(); return true; }); };
        var normal = function(){ return spalte(T('Normalenvektor', 'normal vector'), function(){ return o.n; }, function(v){
          if (o.fest){ v = festVektor(o.n, v); if (!v) return false; }
          var ok = setzeVektor(o, 'n', v); wechsel('nor'); nach(); return ok; }); };
        /* [x − p] mit eckigen Klammern so hoch wie die Vektoren */
        var klammer = function(){
          var g = document.createElement('span'); g.className = 'rs-gruppe';
          var l = document.createElement('span'); l.className = 'rs-ek l';
          var r = document.createElement('span'); r.className = 'rs-ek r';
          g.appendChild(l); g.appendChild(tx(n.x + ' \\,-', true)); g.appendChild(stuetz()); g.appendChild(r);
          return g;
        };
        z.appendChild(tx(o.name + ':', true));
        if (n.norSide === 'n'){ z.appendChild(normal()); z.appendChild(tx(n.sp, true)); z.appendChild(klammer()); }
        else { z.appendChild(klammer()); z.appendChild(tx(n.sp, true)); z.appendChild(normal()); }
        z.appendChild(tx('= 0', true));
      }],
      ['koo', T('Koordinatenform', 'Coordinate form'), function(z){
        z.appendChild(tx(o.name + ':', true));
        [0, 1, 2].forEach(function(i){
          z.appendChild(feld(function(){ return o.n[i]; }, function(w){
            var nn = kopie(o.n); nn[i] = w;
            if (istNull(nn)) return false;
            if (o.fest){
              /* festgehalten: nur ein Vielfaches derselben Gleichung - d zieht mit */
              if (!istNull(kreuz(nn, o.n))) return false;
              var fk = dot(nn, o.n) / dot(o.n, o.n), pAlt = o.p.slice();
              o.n = nn; o.d = rund(o.d * fk); o.p = pAlt; ebeneAusNor(o); wechsel('koo'); nach(); return true;
            }
            o.n = nn; ebeneAusKoo(o); wechsel('koo'); nach(); return true;
          }, T('Koeffizient von ', 'coefficient of ') + n.ax[i]));
          z.appendChild(tx(n.axTeX[i] + (i < 2 ? '\\; +' : '\\; ='), true));
        });
        z.appendChild(feld(function(){ return o.d; }, function(w){
          if (o.fest && Math.abs(w - o.d) > 1e-9) return false;
          o.d = w; ebeneAusKoo(o); wechsel('koo'); nach(); return true; }, T('rechte Seite', 'right-hand side')));
      }]
    ];
    var gruppe = 'rsform' + Math.random().toString(36).slice(2, 8);
    formen.forEach(function(f){
      var r = document.createElement('div'); r.className = 'rs-form'; r.setAttribute('data-form', f[0]);
      var kopf = document.createElement('div'); kopf.className = 'rs-fkopf';
      var lab = document.createElement('label'); lab.style.cssText = 'display:flex;align-items:center;gap:6px;cursor:pointer;';
      var rb = document.createElement('input'); rb.type = 'radio'; rb.name = gruppe;
      lab.appendChild(rb); lab.appendChild(document.createTextNode(f[1]));
      var zeig = document.createElement('span'); zeig.className = 'rs-zeigt'; lab.appendChild(zeig);
      kopf.appendChild(lab);
      r.appendChild(kopf);
      var z = document.createElement('div'); z.className = 'rs-zeile';
      f[2](z);
      r.appendChild(z);
      if (f[0] === 'koo'){
        /* festgehalten: der Stützpunkt aus dem Bild, eingesetzt (infosZeigen) */
        var pr = document.createElement('div'); pr.className = 'rs-probe'; pr.setAttribute('data-nr', I.objekte.indexOf(o));
        r.appendChild(pr);
      }
      /* Klick auf die Form (nicht in ein Feld): diese Form zeigen */
      r.addEventListener('click', function(ev){
        if (ev.target.classList && ev.target.classList.contains('rs-in')) return;
        if (o.form === f[0]){ rb.checked = true; return; }
        o.form = f[0]; formenMalen(); zeichnen(); geaendert();
      });
      zeilen.push({ r: r, rb: rb, zeig: zeig, form: f[0] });
      box.appendChild(r);
    });
    function formenMalen(){
      zeilen.forEach(function(z){
        var an = (o.form === z.form);
        z.r.classList.toggle('on', an); z.rb.checked = an;
        z.zeig.textContent = !an ? '' : (z.form === 'koo'
          ? (o.fest ? T(' - im Bild, mit Spurpunkten, Stützpunkt und Normalenvektor', ' - shown, with trace points, support point and normal vector')
                    : T(' - im Bild, mit Spurpunkten', ' - shown, with trace points'))
          : T(' - im Bild, mit Hilfsvektoren', ' - shown, with helper vectors'));
      });
      infosZeigen();
    }
    formenMalen();
    box._formenMalen = formenMalen;
    return box;
  }
  /** Lage der Punkte zu Geraden und Ebenen, Länge der Vektoren, Rechnung */
  function infosZeigen(){
    Array.prototype.forEach.call(liste.querySelectorAll('.rs-probe'), function(el){
      var o = I.objekte[+el.getAttribute('data-nr')];
      var zeig = !!(o && o.typ === 'ebene' && o.fest && o.form === 'koo');
      el.hidden = !zeig;
      if (zeig){ var h = probeText(o); if (el.innerHTML !== h) el.innerHTML = h; }
    });
    Array.prototype.forEach.call(liste.querySelectorAll('.rs-bez'), function(el){
      var p = I.objekte[+el.getAttribute('data-nr')];
      if (!p || p.typ !== 'punkt'){ el.innerHTML = ''; return; }
      var t = [];
      I.objekte.forEach(function(o){
        if (o.typ === 'gerade'){
          var auf = istNull(kreuz(sub(p.p, o.p), o.u));
          t.push(auf ? '<span class="ja">✓ ' + esc(T('liegt auf ', 'lies on ') + o.name) + '</span>' : esc(T('liegt nicht auf ', 'does not lie on ') + o.name));
        }
        if (o.typ === 'ebene'){
          var drin = Math.abs(dot(o.n, p.p) - o.d) < 1e-9;
          t.push(drin ? '<span class="ja">✓ ' + esc(T('liegt in ', 'lies in ') + o.name) + '</span>' : esc(T('liegt nicht in ', 'does not lie in ') + o.name));
        }
      });
      el.innerHTML = t.join(' · ');
    });
    Array.prototype.forEach.call(liste.querySelectorAll('.rs-laenge'), function(el){
      var v = I.objekte[+el.getAttribute('data-nr')];
      if (!v || v.typ !== 'vektor'){ el.textContent = ''; return; }
      var L = laenge(v.u), g = Math.round(L * 100) / 100;
      el.textContent = T('Länge ', 'length ') + (Math.abs(L - g) < 1e-9 ? '= ' : '≈ ') + zahlText(g);
    });
    var erg = liste.querySelector('.rs-erg');
    if (!erg) return;
    var r = rechnungErgebnis();
    erg.innerHTML = r ? '<span style="color:' + ROT() + ';font-weight:bold">' + esc(r.name + ' = ' + punktText(r.u)) + '</span>' : '';
  }
  function karten(){
    FELDER = [];
    liste.innerHTML = '';
    I.objekte.forEach(function(o, nr){ liste.appendChild(karte(o, nr)); });
    if (!I.objekte.length){
      var leer = document.createElement('div'); leer.className = 'rs-klein';
      leer.textContent = T('Noch nichts da - lege unten ein Objekt an.', 'Nothing here yet - add an object below.');
      liste.appendChild(leer);
    }
    if (I.rechnen){ var erg = document.createElement('div'); erg.className = 'rs-erg'; liste.appendChild(erg); }
    var neu = document.createElement('div'); neu.className = 'rs-neu';
    I.typen.forEach(function(t){
      if (D2() && t === 'ebene') return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn-secondary'; b.setAttribute('data-neu', t);
      b.textContent = '+ ' + ARTNAME(t);
      b.addEventListener('click', function(){
        I.objekte.push(neuesObjekt(t)); karten();
        bereichBerechnen(true);
        zeichnen(); felderAbgleichen(); geaendert();
      });
      neu.appendChild(b);
    });
    liste.appendChild(neu);
    leisteBauen();
    felderAbgleichen();
    mathe(liste);
  }
  function freierName(namen){
    for (var i = 0; i < namen.length; i++)
      if (!I.objekte.some(function(o){ return o.name === namen[i]; })) return namen[i];
    var k = 2; while (I.objekte.some(function(o){ return o.name === namen[0] + k; })) k++;
    return namen[0] + k;
  }
  function neuesObjekt(t){
    var schon = I.objekte.filter(function(o){ return o.typ === t; }).length;
    var w = function(l){ var v = kopie(l[schon % l.length]); if (D2()) v[2] = 0; return v; };
    if (t === 'punkt') return { typ: 'punkt', name: freierName(['A', 'B', 'C', 'D', 'P', 'Q', 'R']), p: w([[2, 3, 1], [1, -2, 3], [3, 1, -1], [-1, 2, 2]]) };
    if (t === 'vektor') return { typ: 'vektor', name: freierName(['a', 'b', 'c', 'u', 'v', 'w']), a: [0, 0, 0],
      u: w(D2() ? [[3, 1, 0], [-1, 2, 0], [2, -2, 0], [1, 3, 0]] : [[2, 1, 2], [-1, 3, 1], [1, -2, 2], [3, 1, 0]]) };
    if (t === 'gerade') return { typ: 'gerade', name: freierName(['g', 'h', 'k', 'l']), p: w([[1, 2, 1], [0, -1, 2], [2, 0, -1]]),
      u: w(D2() ? [[2, 1, 0], [1, -1, 0], [-1, 2, 0]] : [[1, 1, 2], [2, 1, -1], [-1, 2, 1]]) };
    var e = { typ: 'ebene', name: freierName(['E', 'F', 'G', 'H']), p: w([[2, 0, 0], [0, 0, 3], [0, 2, 0]]),
              u: w([[-2, 3, 0], [1, 0, -1], [1, -1, 0]]), v: w([[-2, 0, 2], [0, 1, -1], [0, -1, 2]]), form: 'par' };
    ebeneAusPar(e);
    return e;
  }
  /* ── Leiste über dem Bild, Zoomknöpfe, Legende ── */
  function segment(werte, akt, beiWahl, titel){
    var s = document.createElement('span'); s.className = 'rs-seg';
    if (titel) s.setAttribute('aria-label', titel);
    werte.forEach(function(w){
      var b = document.createElement('button'); b.type = 'button'; b.textContent = w[1]; b.setAttribute('data-v', w[0]);
      if (w[0] === akt){ b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } else b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function(){ beiWahl(w[0]); });
      s.appendChild(b);
    });
    return s;
  }
  function lbl(t){ var s = document.createElement('span'); s.className = 'rs-lbl'; s.textContent = t; return s; }
  function nachRechnung(){ bereichBerechnen(true); zeichnen(); felderAbgleichen(); geaendert(); }
  function leisteBauen(){
    leiste.innerHTML = '';
    if (I.zweiD){
      var dm = document.createElement('span'); dm.className = 'rs-zeile rs-dim';
      dm.appendChild(segment([[2, '2D'], [3, '3D']], I.dim, function(w){ setzeDim(w); }, T('Koordinatensystem', 'coordinate system')));
      leiste.appendChild(dm);
    }
    if (I.rechnen){
      var v = vektoren();
      if (I.rech.a >= v.length) I.rech.a = 0;
      if (I.rech.b >= v.length) I.rech.b = Math.min(1, Math.max(0, v.length - 1));
      var r = document.createElement('span'); r.className = 'rs-zeile rs-rechnen';
      r.appendChild(lbl(T('Rechnen:', 'Compute:')));
      if (v.length < 2 && (I.rech.op === 'summe' || I.rech.op === 'differenz')) I.rech.op = 'keine';
      var na = v[I.rech.a] ? v[I.rech.a].name : 'a', nb = (v.length > 1 && v[I.rech.b]) ? v[I.rech.b].name : 'b';
      var seg = segment([['keine', T('nichts', 'nothing')], ['summe', na + ' + ' + nb], ['differenz', na + ' − ' + nb], ['vielfaches', 'k · ' + na]], I.rech.op, function(w){
        I.rech.op = w; leisteBauen(); nachRechnung();
      }, T('Rechnen', 'Compute'));
      /* Summe und Differenz brauchen zwei Vektoren */
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function(b){
        var zwei = (b.getAttribute('data-v') === 'summe' || b.getAttribute('data-v') === 'differenz');
        if (zwei && v.length < 2){ b.disabled = true; b.title = T('Lege zuerst einen zweiten Vektor an (+ Vektor).', 'Add a second vector first (+ Vector).'); }
        if (!v.length && b.getAttribute('data-v') === 'vielfaches') b.disabled = true;
      });
      r.appendChild(seg);
      if (v.length > 2 && I.rech.op !== 'keine'){
        var wahl = function(idx, beiW, titel){
          var sel = document.createElement('select'); sel.setAttribute('aria-label', titel);
          v.forEach(function(x, i){ var o = document.createElement('option'); o.value = i; o.textContent = x.name; if (i === idx) o.selected = true; sel.appendChild(o); });
          sel.addEventListener('change', function(){ beiW(+sel.value); leisteBauen(); nachRechnung(); });
          return sel;
        };
        r.appendChild(wahl(I.rech.a, function(i){ I.rech.a = i; }, T('erster Vektor', 'first vector')));
        if (I.rech.op !== 'vielfaches') r.appendChild(wahl(I.rech.b, function(i){ I.rech.b = i; }, T('zweiter Vektor', 'second vector')));
      }
      if (I.rech.op === 'vielfaches'){
        var kk = document.createElement('span'); kk.className = 'rs-zeile';
        kk.appendChild(lbl('k ='));
        var sl = document.createElement('input'); sl.type = 'range'; sl.min = '-5'; sl.max = '5'; sl.step = '0.5'; sl.value = String(I.rech.k);
        sl.setAttribute('aria-label', 'k');
        var kv = feld(function(){ return I.rech.k; }, function(z){ I.rech.k = z; sl.value = String(z); nachRechnung(); return true; }, 'k');
        sl.addEventListener('input', function(){ I.rech.k = parseFloat(sl.value); kv.value = zahlText(I.rech.k); nachRechnung(); });
        kk.appendChild(sl); kk.appendChild(kv);
        r.appendChild(kk);
      }
      leiste.appendChild(r);
    }
    var ra = document.createElement('span'); ra.className = 'rs-zeile';
    ra.appendChild(lbl(T('Ziehen in Schritten von', 'Drag in steps of')));
    ra.appendChild(segment([[1, '1'], [0.5, '½']], I.schritt, function(w){ I.schritt = w; leisteBauen(); geaendert(); }, T('Schrittweite', 'step size')));
    leiste.appendChild(ra);
    zoomBauen();
    legende.innerHTML = D2()
      ? T('Punkte und Spitzen frei ziehen · <b>◆</b> Mitte: verlängern oder verkürzen · Hintergrund ziehen verschiebt · Mausrad oder zwei Finger zoomen',
          'drag points and tips freely · <b>◆</b> middle: lengthen or shorten · drag the background to move · wheel or two fingers zoom')
      : T('Hintergrund ziehen dreht (rechte Maustaste: verschieben) · Mausrad oder zwei Finger zoomen · <b>●</b> Spitze, <b>■</b> Anfang bzw. Stützpunkt: an den kleinen Pfeilen entlang einer Achse ziehen · <b>◆</b> Mitte: verlängern oder verkürzen',
          'drag the background to rotate (right mouse button: move) · wheel or two fingers zoom · <b>●</b> tip, <b>■</b> start or support point: drag the small arrows along an axis · <b>◆</b> middle: lengthen or shorten');
    linksBauen();
  }
  function zoomBauen(){
    zoomLeiste.innerHTML = '';
    [['+', T('vergrößern', 'zoom in')], ['−', T('verkleinern', 'zoom out')], ['⌂', D2() ? T('Ausschnitt anpassen', 'fit the view') : T('Startansicht: Blick und Ausschnitt zurücksetzen', 'start view: reset the angle and the section')]].forEach(function(z){
      var b = document.createElement('button'); b.type = 'button'; b.textContent = z[0]; b.title = z[1];
      b.setAttribute('aria-label', z[1]); b.setAttribute('data-z', z[0] === '+' ? 'plus' : (z[0] === '−' ? 'minus' : 'start'));
      b.addEventListener('click', function(){
        if (z[0] === '+') zoomUm(1.25, [I.W / 2, I.H / 2]);
        else if (z[0] === '−') zoomUm(1 / 1.25, [I.W / 2, I.H / 2]);
        else { I.kam = guteKamera(); bereichBerechnen(false); einpassen(); }
        zeichnen(); geaendert();
      });
      zoomLeiste.appendChild(b);
    });
  }
  function linksBauen(){
    var z = zuZeilen(I.objekte).map(function(l){ return /= (Gerade|Ebene)\(/.test(l) ? l + ' {hilfsvektoren:alle}' : l; });
    links.innerHTML = '';
    links.hidden = D2();
    if (!z.length || opt.ohneLink || D2()) return;
    var a = document.createElement('a');
    a.href = 'analytische_geometrie.html?o=' + encodeURIComponent(z.join('\n')) + '&v=3d';
    a.target = '_blank'; a.rel = 'noopener';
    a.textContent = T('Im Visualisierungstool ansehen', 'View in the visualisation tool') + ' →';
    links.appendChild(a);
  }

  /* ── 2D und 3D ── */
  /** Objekte aus Zeilen für den Start eines Modus */
  function startObjekte(d){
    var z = (d === 2) ? (opt.start2 || opt.start) : opt.start;
    var l = z ? ausZeilen(z) : [];
    if (d === 2) l = l.filter(function(o){ return o.typ !== 'ebene'; }).map(flachMachen);
    return l;
  }
  function flachMachen(o){
    ['p', 'a', 'u'].forEach(function(k){ if (o[k]) o[k] = [o[k][0], o[k][1], 0]; });
    return o;
  }
  function vorbereiten(objs){
    var l = JSON.parse(JSON.stringify(objs || [])).filter(function(o){ return o && o.typ; });
    l.forEach(function(o){
      if (o.typ === 'vektor' && !o.a) o.a = [0, 0, 0];
      if (o.typ === 'ebene'){
        o.form = o.form || 'par';
        if (o.form === 'koo' && o.n && o.d != null) ebeneAusKoo(o);
        else if (o.form === 'nor' && o.p && o.n) ebeneAusNor(o);
        else if (o.p && o.u && o.v) ebeneAusPar(o);
      }
    });
    return l;
  }
  /** brauchen die Objekte den Raum (dritte Koordinate, Ebenen)? */
  function brauchtRaum(l){
    return l.some(function(o){
      if (o.typ === 'ebene') return true;
      return ['p', 'a', 'u'].some(function(k){ return o[k] && Math.abs(o[k][2]) > EPS; });
    });
  }
  /** Wechsel 2D ↔ 3D. Jeder Modus hat seinen eigenen Stand; mitnehmen:
      die aktuellen Objekte wandern mit (für Links). */
  function setzeDim(d, o2){
    d = (+d === 2 && I.zweiD) ? 2 : 3;
    if (d === I.dim) return;
    var mit = o2 && o2.mitnehmen;
    I.listen[I.dim] = I.objekte;
    I.dim = d;
    if (mit){
      /* die Objekte aus dem Link gehören zu diesem Modus */
      var andere = (d === 2) ? 3 : 2, kopie2 = JSON.parse(JSON.stringify(I.listen[andere] || []));
      I.objekte = (d === 2) ? kopie2.filter(function(o){ return o.typ !== 'ebene'; }).map(flachMachen) : kopie2;
      I.listen[andere] = null;
    }
    else I.objekte = I.listen[d] || vorbereiten(startObjekte(d));
    I.listen[d] = null;
    I.fokus = I.gewaehlt = null;
    if (d === 3 && !(o2 && o2.kamera)) I.kam = guteKamera();
    bereichBerechnen(false); einpassen();
    karten(); zeichnen();
    if (!(o2 && o2.still)) geaendert();
  }

  /* ── von außen ── */
  function setzeObjekte(objs, o2){
    var l = vorbereiten(objs);
    /* passt die Aufgabe nicht in die Ebene, geht es in den Raum */
    if (I.dim === 2 && brauchtRaum(l)) setzeDim(3, { still: true });
    if (I.dim === 2) l = l.map(flachMachen);
    I.objekte = l;
    I.rech.a = 0; I.rech.b = 1;
    I.fokus = I.gewaehlt = null;
    if (I.dim === 3) I.kam = (o2 && o2.kamera) ? o2.kamera : guteKamera();
    bereichBerechnen(false); einpassen();
    karten();
    zeichnen();
  }
  if (window.ResizeObserver){
    var breiteAlt = 0;
    var ro = new ResizeObserver(function(){
      requestAnimationFrame(function(){
        var b = Math.round(bild.clientWidth || 0);
        if (!I.sichtbar || I.ziehen || !b || Math.abs(b - breiteAlt) < 2) return;
        breiteAlt = b;
        var z = I.zoom, p = I.pan.slice(); einpassen(); I.zoom = z; I.pan = p;
        zeichnen();
      });
    });
    ro.observe(bild);
  } else window.addEventListener('resize', function(){ if (I.sichtbar){ einpassen(); zeichnen(); } });
  window.addEventListener('tl-sprache', function(){ if (host.isConnected){ karten(); zeichnen(); } });
  window.addEventListener('tl-theme', function(){ if (host.isConnected){ karten(); zeichnen(); } });

  function grad(x){ return Math.round(x * 180 / Math.PI); }
  function zustandText(){
    var fest = [], festG = [];
    I.objekte.filter(function(o){ return o.typ === 'ebene'; }).forEach(function(o, i){ if (o.fest) fest.push(i); });
    I.objekte.filter(function(o){ return o.typ === 'gerade'; }).forEach(function(o, i){ if (o.fest) festG.push(i); });
    return [I.rech.op, I.rech.a, I.rech.b, nText(I.rech.k), I.schritt, 0, I.dim, grad(I.kam.az), grad(I.kam.el),
            Math.round(I.zoom * 100) / 100, fest.join('.')].join(',') + (festG.length ? ',' + festG.join('.') : '');
  }
  var ZUSTAND0 = ['keine', 0, 1, 2, 1, 0, 3, grad(KAM0.az), grad(KAM0.el), 1, ''].join(',');

  setzeObjekte(opt.objekte || []);
  return {
    setzeObjekte: setzeObjekte,
    objekte: function(){ return JSON.parse(JSON.stringify(I.objekte)); },
    zeilen: function(){ return zuZeilen(I.objekte); },
    /** Rechnung, Schrittweite, 2D/3D, Blick und Zoom - für den Link; '' heißt Standard */
    zustand: function(){ var s = zustandText(); return (s === ZUSTAND0) ? '' : s; },
    setzeZustand: function(s){
      var t = String(s || '').split(',');
      if (['keine', 'summe', 'differenz', 'vielfaches'].indexOf(t[0]) >= 0) I.rech.op = t[0];
      if (t[1] !== undefined && isFinite(+t[1])) I.rech.a = Math.max(0, Math.round(+t[1]));
      if (t[2] !== undefined && isFinite(+t[2])) I.rech.b = Math.max(0, Math.round(+t[2]));
      if (t[3] !== undefined && t[3] !== '' && zahlLesen(t[3]) !== null) I.rech.k = zahlLesen(t[3]);
      if (+t[4] === 0.5 || +t[4] === 1) I.schritt = +t[4];
      /* t[5]: früher die Drehung des Schrägbilds - nicht mehr gebraucht */
      var kam = null;
      if (t[7] !== undefined && t[7] !== '' && isFinite(+t[7]) && t[8] !== undefined && isFinite(+t[8]))
        kam = { az: +t[7] * Math.PI / 180, el: Math.max(-1.45, Math.min(1.45, +t[8] * Math.PI / 180)) };
      if (t[6] === '2' || t[6] === '3') setzeDim(+t[6], { mitnehmen: true, still: true, kamera: !!kam });
      if (kam && I.dim === 3) I.kam = kam;
      if (t[10] !== undefined && t[10] !== ''){
        var f = t[10].split('.').map(Number);
        I.objekte.filter(function(o){ return o.typ === 'ebene'; }).forEach(function(o, i){ o.fest = f.indexOf(i) >= 0; });
      }
      if (t[11] !== undefined && t[11] !== ''){
        var fg = t[11].split('.').map(Number);
        I.objekte.filter(function(o){ return o.typ === 'gerade'; }).forEach(function(o, i){ o.fest = fg.indexOf(i) >= 0; });
      }
      bereichBerechnen(false); einpassen();
      if (t[9] !== undefined && isFinite(+t[9]) && +t[9] > 0) I.zoom = Math.max(0.25, Math.min(8, +t[9]));
      karten(); zeichnen(); felderAbgleichen();
    },
    /** Rechnung von außen wählen (z. B. passend zur Aufgabe) */
    setzeRechnung: function(op, k){
      if (['keine', 'summe', 'differenz', 'vielfaches'].indexOf(op) >= 0) I.rech.op = op;
      if (k != null && isFinite(k)) I.rech.k = k;
      I.rech.a = 0; I.rech.b = 1;
      bereichBerechnen(false); einpassen();
      leisteBauen(); zeichnen(); felderAbgleichen();
    },
    /** Start: nur das eine Beispielobjekt des Modus (Vektor, Gerade, Ebene) */
    startObjekte: function(){ setzeObjekte(startObjekte(I.dim)); },
    setzeDim: function(d){ setzeDim(d); },
    dim: function(){ return I.dim; },
    zeigen: function(an){ I.sichtbar = !!an; if (an){ einpassenWennNoetig(); zeichnen(); mathe(liste); } },
    zeichnen: zeichnen,
    /** nach geänderten Schreibweisen der Seite (Achsen, Parameter …) */
    neuAufbauen: function(){ karten(); zeichnen(); },
    _intern: I,
    _test: { S: S, welt2: welt2, projVorbereiten: projVorbereiten, griffOrt: griffOrt }
  };
  /* Beim ersten Zeigen ist die Breite erst jetzt bekannt */
  function einpassenWennNoetig(){
    var b = Math.round(bild.clientWidth || 0);
    if (b && Math.abs(b - I.W) > 2){ var z = I.zoom, p = I.pan.slice(); einpassen(); I.zoom = z; I.pan = p; }
  }
}

window.Raumskizze = {
  version: 3,
  baue: baue,
  ausZeilen: ausZeilen,
  zuZeilen: zuZeilen,
  _test: { spannAus: spannAus, punktAuf: punktAuf, ebeneImKasten: ebeneImKasten, geradeImKasten: geradeImKasten,
           gleichungLesen: gleichungLesen, zahlLesen: zahlLesen, zahlText: zahlText, spuren: spuren, kamera: kamera,
           rasterLinien: rasterLinien, verdeckt: verdeckt }
};
})();
