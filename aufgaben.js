/* ═══════════════════════════════════════════════════════════════════════════
   aufgaben.js – kleine Zugaben für die Aufgabengeneratoren
   ───────────────────────────────────────────────────────────────────────────
   Gehört zu aufgaben.css und wird genauso eingebunden:

       <script src="aufgaben.js" defer></script>

   Die Datei ist nicht nötig, damit eine Seite funktioniert. Alle Schalter sind
   gewöhnliche Radio- bzw. Kontrollkästchen; fehlt diese Datei, bleibt nur der
   gleitende Hintergrund des Schalters aus - die gewählte Stufe wird dann vom
   Stylesheet selbst eingefärbt (Regel „.seg-switch:not(.has-glider)“).

   Angeboten werden:
     abGliderAlle()                     alle Schalter neu ausmessen
     abGlider(schalter)                 einen Schalter neu ausmessen
     abKopiere(text, knopf, meldung)    Text in die Zwischenablage, mit Rückmeldung
     abEinstellungenOeffnen(details)    Einstellungen aufklappen und hervorheben
     abKacheln(host, arten, danach)     Kacheln mit Aufklappmenü (siehe unten)
     abKachelnMalen(host)               Kacheln neu beschriften und einfärben
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  /** Setzt den gleitenden Hintergrund eines Schalters auf die gewählte Stufe. */
  function abGlider(host){
    if (!host || !host.classList || !host.classList.contains('seg-switch')) return;
    var g = host.querySelector(':scope > .seg-glider');
    if (!g){
      g = document.createElement('span');
      g.className = 'seg-glider';
      host.appendChild(g);
    }
    var r = host.querySelector('input:checked');
    var l = r ? host.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(r.id) : r.id) + '"]') : null;
    if (!l && r) l = r.nextElementSibling;              /* ohne id: das Etikett dahinter */
    if (!l){ host.classList.remove('has-glider'); return; }
    /* über die Bounding-Rechtecke, damit auch ein waagerecht scrollender
       Schalter richtig getroffen wird */
    var a = l.getBoundingClientRect(), b = host.getBoundingClientRect();
    var breite = a.width || l.offsetWidth;
    if (!breite){ host.classList.remove('has-glider'); return; }  /* noch unsichtbar */
    g.style.left  = (a.left - b.left + host.scrollLeft) + 'px';
    g.style.width = breite + 'px';
    host.classList.add('has-glider');
    host.classList.remove('no-glider');
  }

  /** Alle Schalter der Seite neu ausmessen. */
  function abGliderAlle(){
    var liste = document.querySelectorAll('.seg-switch');
    for (var i = 0; i < liste.length; i++) abGlider(liste[i]);
  }

  /* Ein Klick auf das Etikett muss den Schalter auch dann umlegen, wenn der
     Zeiger auf dem Gleiter landet - sonst passiert bei einem Treffer genau auf
     der Kante nichts. */
  /* Welcher Auswahlpunkt gehoert zu diesem Etikett? Je nach Schalterstil
     steckt er im Etikett (.seg, .mini-seg) oder davor (.seg-switch).      */
  function punktZu(l){
    var r = l.querySelector('input');
    if (!r && l.getAttribute('for')) r = document.getElementById(l.getAttribute('for'));
    if (!r) r = l.previousElementSibling;
    return (r && r.tagName === 'INPUT') ? r : null;
  }

  function klick(ev){
    /* Steckt der Auswahlpunkt im Etikett, schickt der Browser nach dem Klick
       auf das Etikett noch einen zweiten Klick an den Punkt selbst. Den muss
       man übergehen - sonst legt die Regel weiter unten den gerade gewählten
       Punkt sofort wieder um. */
    if (ev.target && ev.target.tagName === 'INPUT') return;
    var l = ev.target.closest ? ev.target.closest('label') : null;
    if (!l) return;
    var host = l.closest('.seg-switch, .seg, .mini-seg');
    if (!host) return;
    var r = punktZu(l);
    if (!r || r.type !== 'radio') return;
    if (!r.checked){
      if (host.classList.contains('seg-switch')){
        r.checked = true;
        r.dispatchEvent(new Event('change', { bubbles: true }));
      }
      /* bei .seg und .mini-seg steckt der Punkt im Etikett - das erledigt
         der Browser von selbst. */
    } else {
      /* Schon gewaehlt: hat der Schalter genau zwei Moeglichkeiten, legt ihn
         ein Druck irgendwo darauf um. So wechselt er bei jedem Klick, ohne
         dass man genau das andere Feld treffen muss. */
      var alle = host.querySelectorAll('input[type="radio"]');
      if (alle.length === 2){
        var andere = (alle[0] === r) ? alle[1] : alle[0];
        /* Ohne das Folgende wuerde der Browser danach noch die angeklickte
           Seite auswaehlen und die Umlegung sofort wieder aufheben. */
        ev.preventDefault();
        andere.checked = true;
        andere.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (host.classList.contains('seg-switch')) setTimeout(function(){ abGlider(host); }, 0);
  }

  function wechsel(ev){
    var host = ev.target.closest ? ev.target.closest('.seg-switch') : null;
    if (!host) return;
    abGlider(host);
    setTimeout(function(){ abGlider(host); }, 0);   /* nach der Arbeit der Seite */
  }

  /* Mit Finger oder Stift bedient behält das getroffene Element sonst den
     Fokus und bleibt hervorgehoben - das sieht nach dem Loslassen seltsam aus.
     Mit der Tastatur bediente Klicks (ev.detail === 0) bleiben unberührt,
     dort braucht man den Fokus. Eingabefelder behalten ihn ebenfalls. */
  function fokusLoesen(ev){
    if (!ev.detail) return;
    var n = document.activeElement;
    if (!n || n === document.body || !n.blur) return;
    if (/^(TEXTAREA|SELECT)$/.test(n.tagName)) return;
    if (n.tagName === 'INPUT' && !/^(radio|checkbox|button|submit)$/.test(n.type)) return;
    if (!n.closest('button, label, summary, .tile, .pill, .seg-switch, .seg, .mini-seg, .pop')) return;
    n.blur();
  }
  document.addEventListener('click', fokusLoesen);

  /** Text in die Zwischenablage legen und am Knopf kurz zurückmelden. */
  function abKopiere(text, knopf, meldung){
    var fertig = function(){
      if (!knopf) return;
      var alt = knopf.innerHTML;
      knopf.innerHTML = meldung || '✓';
      knopf.classList.add('copied');
      setTimeout(function(){ knopf.innerHTML = alt; knopf.classList.remove('copied'); }, 1600);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(fertig, function(){ ersatz(text, fertig); });
        return;
      }
    } catch (e) {}
    ersatz(text, fertig);
  }
  function ersatz(text, fertig){
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      fertig();
    } catch (e) {}
  }

  /** Einstellungen aufklappen, hinscrollen und die Blöcke kurz hervorheben. */
  function abEinstellungenOeffnen(ziel){
    var d = (typeof ziel === 'string') ? document.querySelector(ziel) : ziel;
    if (!d) d = document.querySelector('details.einst');
    if (!d) return;
    d.open = true;
    var bl = [].slice.call(d.querySelectorAll('.form-block')).slice(0, 6);
    bl.forEach(function(b){ b.classList.remove('hint'); });
    setTimeout(function(){
      if (d.scrollIntoView) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      bl.forEach(function(b){ b.classList.add('hint'); });
      setTimeout(function(){ bl.forEach(function(b){ b.classList.remove('hint'); }); }, 2400);
    }, 60);
  }

  /* ═══ Kacheln mit Aufklappmenü ═════════════════════════════════════════════
     Vorbild: die Aufgabentypen in ebenen_grundlagen.html. Eine Kachel schaltet
     eine Aufgabenart ein oder aus; langes Drücken (oder der Pfeil ▼) öffnet ein
     kleines Menü mit den Unterpunkten und einem Knopf „alle / keine“.

     Die Kacheln bedienen die Kontrollkästchen im Einstellungsbereich - dort
     steht jede Einstellung weiterhin einzeln und ist auch ohne diese Datei
     erreichbar. Beschriftet werden sie aus eben diesen Kästchen, damit beim
     Sprachwechsel nichts doppelt gepflegt werden muss.

         abKacheln(host, [
           { haupt:'useSin', subs:['sinGeg','sinHyp','sinWin'],
             titel:'Gesuchtes Element:', vorsatz:'Gesucht: ' },
           { haupt:'usePyth', subs:['pythKath','pythHyp'], hinweis:'…' }
         ], () => neueAufgabe());

     titel   steht als Überschrift über den Unterpunkten im Menü,
     vorsatz steht vor der Aufzählung unter dem Kachelnamen (jeweils mit
     titelEn / vorsatzEn für Englisch). Die Kurzform eines Unterpunktes
     steht am Kästchen selbst: data-kurz / data-kurz-en.

     Eine Art ohne subs wird eine einfache Kachel ohne Menü.
     Fehlt haupt, ist die Kachel eine reine Gruppe: ein Druck schaltet alle
     Unterpunkte zusammen ein oder aus, beschriftet wird sie aus name/nameEn.
     Ab sieben Unterpunkten zählt die Kachel („4 von 10“) statt aufzuzählen.
     ══════════════════════════════════════════════════════════════════════════ */
  var LANGDRUCK = 450;

  function de(){ try { return localStorage.getItem('matheToolsLang') !== 'en'; } catch (e) { return true; } }
  function TX(d, e){ return de() ? d : e; }
  function kasten(id){ return document.getElementById(id); }
  /** Beschriftung eines Kästchens: der Text seines Etiketts ohne die Erklärung. */
  function beschriftung(id){
    var c = kasten(id);
    if (!c) return id;
    var l = c.closest('label');
    if (!l) return id;
    var k = l.cloneNode(true);
    /* Die Sterne gehören zur Beschriftung im Einstellungsbereich; wo sie an
       der Kachel gebraucht werden, setzt sie sterne() eigens. */
    k.querySelectorAll('.d, .sterne, input').forEach(function(n){ n.remove(); });
    /* innerHTML, damit Hochzahlen (<sup>) auch Hochzahlen bleiben */
    return (k.innerHTML || '').replace(/\s+/g, ' ').trim();
  }
  /** Kurzform eines Kästchens für die Zeile unter dem Kachelnamen.
      Sie steht am Kästchen selbst: data-kurz / data-kurz-en. Fehlt sie,
      nimmt die Kachel die gewöhnliche Beschriftung. */
  function beschriftungKurz(id){
    var c = kasten(id);
    if (c && c.dataset && c.dataset.kurz){
      return de() ? c.dataset.kurz : (c.dataset.kurzEn || c.dataset.kurz);
    }
    return beschriftung(id);
  }
  /** Die Erklärung unter einem Kästchen (span.d), falls vorhanden. */
  function beschreibung(id){
    var c = kasten(id);
    if (!c) return '';
    var l = c.closest('label');
    var d = l && l.querySelector('.d');
    /* Steht das Kaestchen in einer kombinierten Regler-Zeile, gehoert die
       Erklaerung zur Zeile und nicht zum Etikett. */
    if (!d){
      var r = c.closest('.opt-regler');
      d = r && r.querySelector('.d');
    }
    return d ? (d.innerHTML || '').replace(/\s+/g, ' ').trim() : '';
  }
  function an(id){ var c = kasten(id); return !!(c && c.checked); }
  /** Schwierigkeit eines (Unter-)Aufgabentyps als kleine Sterne.
      Sie steht am Kästchen selbst: data-stufe="1".."4". Ohne Angabe: nichts. */
  /* Aufgabentypen mit Unterpunkten: die Schwierigkeit steht an den
     Unterpunkten, der Oberpunkt bleibt ohne Sterne. */
  var ELTERN = {};
  function elternMerken(arten){
    (arten || []).forEach(function(a){
      /* sterne:true - der Oberpunkt behält seine eigenen Sterne (z. B. „mit
         Kettenregel" auf der Produktregel-Seite) */
      if (!a || !a.haupt || !a.subs || !a.subs.length || a.sterne) return;
      /* nur wenn die Unterpunkte selbst eine Schwierigkeit tragen - sonst
         gehört der Stern weiterhin an den Oberpunkt */
      var mitStufe = a.subs.some(function(s){
        var c = kasten(s);
        return !!(c && c.dataset && c.dataset.stufe);
      });
      if (mitStufe) ELTERN[a.haupt] = 1;
    });
    /* Sterne, die vorher schon an einem Oberpunkt standen, wieder entfernen. */
    Object.keys(ELTERN).forEach(function(id){
      var c = kasten(id), l = (c && c.closest) ? c.closest('label') : null;
      var s = l && l.querySelector('.sterne');
      if (s && s.parentNode) s.parentNode.removeChild(s);
    });
  }
  function sterne(id){
    if (ELTERN[id]) return '';
    var c = kasten(id);
    var n = (c && c.dataset) ? parseInt(c.dataset.stufe || '0', 10) : 0;
    if (!(n > 0)) return '';
    n = Math.max(1, Math.min(4, n));
    var t = TX('Schwierigkeit ', 'difficulty ') + n + TX(' von 4', ' of 4');
    return '<span class="sterne" title="' + t + '">' + new Array(n + 1).join('\u2605') + '</span>';
  }
  /* Setzt ein Kaestchen, OHNE ein change-Ereignis auszuloesen: die Seite
     erfaehrt vom Umschalten einmal ueber danach() - sonst liefe alles doppelt. */
  /* Was von Hand umgestellt wurde. Kacheln und Ovale setzen die Kästchen
     unmittelbar - dabei entsteht kein change-Ereignis, an dem eine Seite
     sonst erkennt, dass diese Wahl nicht mehr von der Schwierigkeit kommt.
     Darum wird es hier mitgeschrieben; die Seiten fragen es ab. */
  var VONHAND = {};
  function setze(id, wert){
    var c = kasten(id);
    if (c) c.checked = !!wert;
    if (id) VONHAND[id] = true;
  }
  /** true, wenn dieses Kästchen von Hand umgestellt wurde. */
  function abVonHand(id){ return !!VONHAND[id]; }
  /** Vergisst alles von Hand Gesetzte - die Schwierigkeit darf wieder. */
  function abVonHandLoeschen(){ VONHAND = {}; }
  window.abVonHand = abVonHand;
  window.abVonHandLoeschen = abVonHandLoeschen;

  var POPBESITZER = null, POPGRADZU = false;

  var ZUSATZ = null;        /* { el, eltern, danach } - geliehenes Bedienfeld */
  function zusatzZurueck(){
    if (!ZUSATZ) return;
    if (ZUSATZ.danach) ZUSATZ.eltern.insertBefore(ZUSATZ.el, ZUSATZ.danach);
    else ZUSATZ.eltern.appendChild(ZUSATZ.el);
    ZUSATZ = null;
  }
  function popZu(){
    zusatzZurueck();
    /* Nur das von hier geoeffnete Menue - andere Seiten nutzen .pop auch
       fuer eigene Einblendungen, die stehen bleiben muessen. */
    var p = document.querySelector('body > .pop');
    if (p) p.remove();
    POPBESITZER = null;
  }

  /* Zwei Stile derselben Leiste:
       'tile' - groesse Kacheln mit Beschreibung (Aufgabenstile)
       'pill' - kleine Ovale, nur der Name (Faelle, Restterme, …)
     Beides schaltet Kaestchen in den Einstellungen; Unterpunkte oeffnen sich
     per langem Druck, Rechtsklick oder Pfeil. */
  function abKacheln(host, arten, danach){ leisteBauen(host, arten, danach, 'tile'); }
  function abPillen(host, arten, danach){ leisteBauen(host, arten, danach, 'pill'); }
  function leisteBauen(host, arten, danach, stil){
    if (!host) return;
    host.innerHTML = '';
    elternMerken(arten);
    host._arten = arten;
    host._stil = (stil === 'pill') ? 'pill' : 'tile';
    host._danach = danach || function(){};
    arten.forEach(function(art, nr){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = host._stil;
      b.dataset.t = art.haupt || ('gruppe' + nr);
      b._art = art;
      var pfeil = (((art.subs && art.subs.length) || art.zusatzId) ? '<span class="arr">▼</span>' : '');
      b.innerHTML = (host._stil === 'pill')
        ? '<span class="pname"></span><span class="pzahl"></span>' + pfeil
        : ('<span class="tk">\u2713</span>'
          + '<span class="ttext">'
          +   '<span class="tname"></span><span class="tzaehler"></span>'
          +   '<span class="tsub"></span>'
          + '</span>'
          /* Der Stand steht rechts am Rand, nicht im Namen. */
          + '<span class="tpunkte"></span>' + pfeil);
      host.appendChild(b);

      var timer = null, langGedrueckt = false;
      /* Kacheln ohne Unterpunkte koennen stattdessen "nur diese" anbieten:
         langes Druecken schaltet alle anderen der Leiste aus. */
      var nurDieser = function(){
        langGedrueckt = true;
        (host._arten || []).forEach(function(a){
          if (a.haupt) setze(a.haupt, a.haupt === art.haupt);
        });
        abKachelnMalen(host);
        host._danach();
      };
      /* Ein Knopf, der einfach nur ein Kaestchen ist, bietet beim langen
         Druck „nur dieser" an - ueberall, nicht nur dort, wo die Seite es
         ausdruecklich anfordert. Wer Unterpunkte oder ein eigenes Menue
         hat, bekommt weiterhin das Menue.
         Nur in einer Leiste, die durchweg aus einfachen Kaestchen besteht:
         mischen sich Gruppen mit Unterpunkten darunter, liesse sich die
         Leiste mit „nur dieser" gar nicht vollstaendig umschalten - es
         blieben die Gruppen stehen, und das sieht nach einem Fehler aus. */
      /* Unterpunkte bei anderen Knöpfen stören nicht: Haben alle ein eigenes
         Hauptkästchen, lässt sich die Leiste vollständig umschalten - die
         Knöpfe mit Unterpunkten öffnen beim langen Druck weiter ihr Menü. */
      var leisteEinfach = arten.every(function(a){
        return a.haupt && !a.zusatzId && !a.menue;
      });
      var nurDieserMoeglich = function(){
        return art.nurDieser !== false && leisteEinfach && !!art.haupt
            && !(art.subs && art.subs.length) && !art.zusatzId && !art.menue;
      };
      var menuAuf = function(){
        if (nurDieserMoeglich()){ nurDieser(); return; }
        langGedrueckt = true; kachelMenu(b, art, host);
      };
      var langMoeglich = function(){
        return (art.subs && art.subs.length) || art.zusatzId || art.menue
            || nurDieserMoeglich();
      };
      /* rechte Maustaste: das Kontextmenü-Ereignis gehört zu einem Rechtsklick,
         nicht zu einem langen Druck (Touch, Stift) */
      var mausRechts = false;
      b.addEventListener('pointerdown', function(ev){
        mausRechts = ev.pointerType === 'mouse' && ev.button === 2;
        if (mausRechts) langGedrueckt = false;          /* neuer Klick, neues Spiel */
        if (ev.button != null && ev.button !== 0) return;
        langGedrueckt = false;
        if (POPGRADZU) return;
        if (!langMoeglich()) return;
        if (ev.target.classList.contains('arr')) return;
        timer = setTimeout(menuAuf, LANGDRUCK);
      });
      ['pointerup','pointerleave','pointercancel'].forEach(function(e){
        b.addEventListener(e, function(){ clearTimeout(timer); });
      });
      b.addEventListener('contextmenu', function(ev){
        if (!langMoeglich()) return;
        /* Ein Rechtsklick öffnet nur ein Menü - „nur dieser" gibt es allein
           beim langen Drücken. */
        if (mausRechts && nurDieserMoeglich()){ mausRechts = false; return; }
        mausRechts = false;
        ev.preventDefault(); clearTimeout(timer);
        /* Touch: das Ereignis kommt nach dem langen Druck noch hinterher - der
           hat dann schon gewirkt (Menü offen bzw. „nur dieser"). */
        if (langGedrueckt) return;
        menuAuf();
      });
      b.addEventListener('click', function(ev){
        clearTimeout(timer);
        if (langGedrueckt){ langGedrueckt = false; return; }
        if (POPGRADZU){ POPGRADZU = false; return; }
        if (ev.target.classList.contains('arr')){ kachelMenu(b, art, host); return; }
        /* Eine Gruppe, die sich nur im Menue fuellen laesst (oder noch leer ist),
           oeffnet schon beim kurzen Druck ihr Menue. */
        if (art.menue || (art.zusatzId && !(art.subs || []).length)){
          kachelMenu(b, art, host); return;
        }
        if (art.haupt){
          setze(art.haupt, !an(art.haupt));
        } else {
          /* Eine Gruppe ohne eigenes Hauptkaestchen: der Druck schaltet alle
             Unterpunkte zusammen ein oder aus. */
          var subs = art.subs || [];
          var allesAus = !subs.some(an);
          subs.forEach(function(id){ setze(id, allesAus); });
        }
        abKachelnMalen(host);
        host._danach();
      });
    });
    abKachelnMalen(host);
  }

  /** Markiert, aus welcher Kachel die gerade gestellte Aufgabe stammt.
      Gibt es Unterpunkte, wird die Kachel gestrichelt umrandet und der
      Unterpunkt im Menü durchgezogen. Ohne Angabe wird die Markierung
      aufgehoben. */
  /* nurSub: die Oberkachel bleibt ohne Rahmen - auf Seiten, wo schon die
     Aufgabenart (z. B. Sinus) die Lösung verraten würde. Der Unterpunkt im
     Menü wird trotzdem markiert. */
  function abKachelAktuell(host, id, nurSub){
    if (!host) return;
    if (nurSub !== undefined) host._nurSub = !!nurSub;
    /* Eine Aufgabe kann aus mehreren Arten bestehen - dann kommt eine Liste. */
    var liste = (id == null || id === '') ? []
              : (Object.prototype.toString.call(id) === '[object Array]' ? id.slice() : [id]);
    host._aktuell = liste.length ? liste : null;
    /* Die Kacheln entstehen erst, wenn das Dokument geladen ist. Kommt die
       Aufgabe vorher, merkt sich die Leiste die Markierung und zeichnet sie
       beim Aufbau mit. */
    if (!host._arten) return;
    host._arten.forEach(function(art, nr){
      var b = host.querySelector('.' + (host._stil === 'pill' ? 'pill' : 'tile')
        + '[data-t="' + (art.haupt || ('gruppe' + nr)) + '"]');
      if (!b) return;
      var subs = art.subs || [];
      var selbst = !!art.haupt && liste.indexOf(art.haupt) >= 0;
      var drin   = subs.some(function(s){ return liste.indexOf(s) >= 0; });
      /* Wer die Art inzwischen abgewählt hat, soll sie nicht mehr grün
         hervorgehoben sehen - sie kommt ja nicht wieder dran. */
      var kommtNoch = (!art.haupt || an(art.haupt)) && (!subs.length || subs.some(an));
      b.classList.toggle('aktuell', !host._nurSub && selbst && !subs.length && kommtNoch);
      b.classList.toggle('aktuell-gruppe', !host._nurSub && kommtNoch
        && (drin || (selbst && subs.length > 0)));
    });
    /* Nur das von hier geoeffnete Menue - andere Seiten nutzen .pop auch
       fuer eigene Einblendungen, die stehen bleiben muessen. */
    var p = document.querySelector('body > .pop');
    if (p) p.querySelectorAll('label').forEach(function(l){
      var cb = l.querySelector('input[data-s]');
      l.classList.toggle('aktuell', !!(cb && liste.indexOf(cb.dataset.s) >= 0));
    });
  }

  /** Kacheln neu beschriften und einfärben (auch nach einem Sprachwechsel). */
  function abKachelnMalen(host){
    if (!host || !host._arten) return;
    var pill = host._stil === 'pill';
    host._arten.forEach(function(art, nr){
      var b = host.querySelector('.' + (pill ? 'pill' : 'tile') + '[data-t="' + (art.haupt || ('gruppe' + nr)) + '"]');
      if (!b) return;
      var subs = art.subs || [];
      var aktiv = subs.filter(an);
      var hauptAn = art.haupt ? an(art.haupt) : aktiv.length > 0;
      var ein = hauptAn && (subs.length === 0 || aktiv.length > 0);
      b.classList.toggle('on', ein);
      b.classList.toggle('empty', hauptAn && subs.length > 0 && aktiv.length === 0);
      /* Gestrichelt ist nur, was unvollständig ist: sind alle Unterformen
         eingeschaltet oder ist der Block ganz aus, steckt nichts Halbes
         dahinter. */
      b.classList.toggle('hatunter', ein && subs.length > 0 && aktiv.length < subs.length);
      if (pill){
        /* Sterne stehen über dem Namen (siehe .pname in aufgaben.css) - sonst
           schiebt sich die Beschriftung bei jeder Stufe anders weit nach rechts. */
        b.querySelector('.pname').innerHTML = (art.haupt ? (sterne(art.haupt) + beschriftung(art.haupt))
          : TX(art.name || '', art.nameEn || art.name || ''));
        var pz = b.querySelector('.pzahl');
        /* Ist das Oval aus, zählt die innere Auswahl nicht - dann steht da 0/5
           und nicht 3/5, auch wenn drei Haken gesetzt geblieben sind. */
        if (pz) pz.textContent = subs.length ? ('(' + (ein ? aktiv.length : 0) + '/' + subs.length + ')') : '';
        return;
      }
      /* Steht an der Kachel ein eigener Name, gilt der: im Einstellungs-
         bereich darf die Beschriftung ein ganzer Satz sein, auf einer
         Kachel ist dafuer kein Platz. */
      b.querySelector('.tname').innerHTML = (art.name
        ? TX(art.name, art.nameEn || art.name)
        : (art.haupt ? beschriftung(art.haupt) : ''))
        + (art.haupt ? sterne(art.haupt) : '');
      /* Auf Wunsch der Seite (zahl:true): wie viele Unterpunkte sind an?
         Ist die Kachel aus, steht 0 da - wie bei den Ovalen. */
      var tz = b.querySelector('.tzaehler');
      if (tz) tz.textContent = (art.zahl && subs.length) ? ('(' + (ein ? aktiv.length : 0) + '/' + subs.length + ')') : '';
      var u = b.querySelector('.tsub');
      if (!subs.length){
        u.innerHTML = art.hinweis ? TX(art.hinweis, art.hinweisEn || art.hinweis) : beschreibung(art.haupt);
        return;
      }
      if (aktiv.length === 0){ u.innerHTML = TX('nichts ausgewählt', 'nothing selected'); return; }
      /* Es stehen immer die Kurzformen der eingeschalteten Unterpunkte da -
         alle: gekürzt wird erst am Ende der Kachel (CSS: .tile .tsub, mit
         „…" am Zeilenende), nicht schon nach einer festen Anzahl. */
      var kurz = aktiv.map(beschriftungKurz);
      u.innerHTML = (art.vorsatz ? TX(art.vorsatz, art.vorsatzEn || art.vorsatz) : '')
        + kurz.join(' · ');
    });
    if (!pill) zaehlerMalen(host);
    if (host._aktuell) abKachelAktuell(host, host._aktuell);
    if (!pill && host.classList.contains('einzeilig')) einzeiligMessen();
  }

  /* .tiles.einzeilig: Wie lang ist der längste Kachelname (in em)? Gemessen
     in der Schrift, die das Gerät wirklich zeigt - Calibri am PC, am Handy
     eine breitere Ersatzschrift. Danach richtet aufgaben.css auf schmalen
     Schirmen die Schriftgröße, damit jeder Name in eine Zeile passt. Alle
     einzeiligen Leisten der Seite bekommen denselben Wert, ihre Namen sind
     also gleich groß. Ohne Messung gilt der Wert, den die Seite vorgibt. */
  var MESS_FLAECHE = null;
  function einzeiligMessen(){
    var leisten = document.querySelectorAll('.tiles.einzeilig');
    if (!leisten.length) return;
    try {
      if (!MESS_FLAECHE) MESS_FLAECHE = document.createElement('canvas').getContext('2d');
      var max = 0;
      Array.prototype.forEach.call(leisten, function(l){
        Array.prototype.forEach.call(l.querySelectorAll('.tile .tname'), function(n){
          var cs = getComputedStyle(n);
          MESS_FLAECHE.font = cs.fontStyle + ' ' + cs.fontWeight + ' 100px ' + cs.fontFamily;
          var w = MESS_FLAECHE.measureText(n.textContent).width / 100;
          if (w > max) max = w;
        });
      });
      /* drei Prozent Luft: die Messung und der Satz im Text weichen minimal ab */
      if (max > 0) Array.prototype.forEach.call(leisten, function(l){
        l.style.setProperty('--kachel-name-em', (max * 1.03).toFixed(2));
      });
    } catch (e) {}
  }
  /* Eine Webschrift kommt erst später an - dann noch einmal messen. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(einzeiligMessen);

  /** Richtig-Zähler je Kachel: { useType1:{ok:2,n:3}, … }.
      Eine Kachel ohne Eintrag (oder ohne Versuch) zeigt nichts - „0/0" sagt
      nichts und lenkt nur ab. */
  function zaehlerMalen(host){
    if (!host || !host._arten) return;
    var z = host._zaehler || {};
    host._arten.forEach(function(art, nr){
      var b = host.querySelector('.tile[data-t="' + (art.haupt || ('gruppe' + nr)) + '"]');
      if (!b) return;
      var e = b.querySelector('.tpunkte');
      if (!e) return;
      var w = art.haupt ? z[art.haupt] : null;
      e.textContent = (w && w.n > 0) ? (w.ok + '/' + w.n) : '';
    });
  }
  function abKachelZaehler(host, werte){
    if (!host) return;
    host._zaehler = werte || {};
    zaehlerMalen(host);
  }

  function kachelMenu(anker, art, host){
    popZu();
    POPBESITZER = anker;
    var subs = art.subs || [];
    var allesAn = subs.every(an);
    var pop = document.createElement('div');
    pop.className = 'pop';
    var h = '<h4><span>' + (art.haupt ? beschriftung(art.haupt)
      : TX(art.name || '', art.nameEn || art.name || '')) + '</span>'
      + '<button class="allbtn btn-secondary" type="button" data-all="1">'
      + (allesAn ? TX('keine', 'none') : TX('alle', 'all')) + '</button></h4>';
    if (art.kurz) pop.classList.add('kurz');
    /* spalten:2 - die Unterpunkte stehen nebeneinander. Dazu passen Gruppen:
       je ein kleiner Knopf ueber einer Spalte, der genau sie auswaehlt. */
    if (art.spalten > 1) pop.classList.add('sp' + art.spalten);
    if (art.titel) h += '<p class="poptitel">' + TX(art.titel, art.titelEn || art.titel) + '</p>';
    if (art.gruppen && art.gruppen.length){
      h += '<div class="popgruppen">';
      art.gruppen.forEach(function(g, i){
        h += '<button class="btn-secondary popgruppe" type="button" data-g="' + i + '">'
          + TX(g.name || '', g.nameEn || g.name || '') + '</button>';
      });
      h += '</div>';
    }
    h += '<div class="popliste">';
    subs.forEach(function(id){
      var d = beschreibung(id);
      /* kurz:true - im Menue steht die Kurzform (z. B. 3⁴ statt „34") */
      var text = art.kurz ? beschriftungKurz(id) : beschriftung(id);
      h += '<label><input type="checkbox" data-s="' + id + '"' + (an(id) ? ' checked' : '') + '>'
        + '<span>' + text + sterne(id) + (d ? '<span class="d">' + d + '</span>' : '') + '</span></label>';
    });
    h += '</div>';
    h += '<p class="pophint">' + (art.hinweis ? TX(art.hinweis, art.hinweisEn || art.hinweis)
      : TX('Diese Auswahl steht auch in den Einstellungen.',
           'This selection is also available in the settings.')) + '</p>';
    pop.innerHTML = h;
    /* Ein Bedienfeld aus dem Einstellungsbereich (z. B. „eigene Potenz anlegen")
       wird für die Dauer des Menüs hierher geliehen - so gibt es es nur einmal. */
    if (art.zusatzId){
      var z = document.getElementById(art.zusatzId);
      if (z){
        ZUSATZ = { el: z, eltern: z.parentNode, danach: z.nextSibling };
        var kasten = document.createElement('div');
        kasten.className = 'popzusatz';
        kasten.appendChild(z);
        pop.insertBefore(kasten, pop.querySelector('.pophint'));
      }
    }
    document.body.appendChild(pop);
    if (host && host._aktuell) abKachelAktuell(host, host._aktuell);
    var r = anker.getBoundingClientRect();
    pop.style.top = (window.scrollY + r.bottom + 5) + 'px';
    pop.style.left = Math.max(6, Math.min(window.scrollX + r.left,
      window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8)) + 'px';

    /* Ein Gruppenknopf schaltet nur seine eigene Spalte um: sind noch nicht
       alle ihre Unterpunkte an, gehen alle an; waren sie schon alle an, gehen
       sie aus. Die andere Spalte bleibt unberuehrt. */
    pop.addEventListener('click', function(ev){
      var g = ev.target.closest('[data-g]');
      if (!g) return;
      var ids = ((art.gruppen || [])[parseInt(g.dataset.g, 10)] || {}).ids || [];
      if (!ids.length) return;
      var v = !ids.every(function(id){ return an(id); });
      ids.forEach(function(id){ setze(id, v); });
      if (v && art.haupt) setze(art.haupt, true);
      pop.querySelectorAll('input[data-s]').forEach(function(i){
        if (ids.indexOf(i.dataset.s) >= 0) i.checked = v;
      });
      var ab = pop.querySelector('[data-all]');
      if (ab) ab.textContent = subs.every(an) ? TX('keine', 'none') : TX('alle', 'all');
      abKachelnMalen(host);
      host._danach();
    });
    pop.addEventListener('click', function(ev){
      var alle = ev.target.closest('[data-all]');
      if (!alle) return;
      var v = !subs.every(an);
      subs.forEach(function(id){ setze(id, v); });
      if (v && art.haupt) setze(art.haupt, true);
      pop.querySelectorAll('input[data-s]').forEach(function(i){ i.checked = v; });
      alle.textContent = v ? TX('keine', 'none') : TX('alle', 'all');
      abKachelnMalen(host);
      host._danach();
    });
    pop.addEventListener('change', function(ev){
      var cb = ev.target.closest('input[data-s]');
      if (!cb) return;
      setze(cb.dataset.s, cb.checked);
      if (cb.checked && art.haupt) setze(art.haupt, true);
      abKachelnMalen(host);
      host._danach();
    });
  }

  /* Ein Druck neben das Menü schließt es; der Druck selbst wirkt normal weiter. */
  document.addEventListener('pointerdown', function(ev){
    /* Nur das von hier geoeffnete Menue - andere Seiten nutzen .pop auch
       fuer eigene Einblendungen, die stehen bleiben muessen. */
    var p = document.querySelector('body > .pop');
    if (!p || p.contains(ev.target)) return;
    var eigene = POPBESITZER && ev.target.closest && ev.target.closest('.tile, .pill') === POPBESITZER;
    popZu();
    POPGRADZU = !!eigene;
    if (eigene) setTimeout(function(){ POPGRADZU = false; }, 400);
  }, true);
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape') popZu(); });

  /** Die Sterne auch im Einstellungsbereich anzeigen: jedes Kaestchen mit
      data-stufe bekommt sie einmal an seine Beschriftung gehaengt. Ohne diese
      Datei stehen dort einfach die Namen ohne Sterne. */
  function abSterneSetzen(wurzel){
    var w = wurzel || document;
    w.querySelectorAll('input[data-stufe]').forEach(function(c){
      var l = c.closest('label');
      if (!l || l.querySelector('.sterne')) return;
      var h = sterne(c.id);
      if (!h) return;
      /* Der Titel steht im ersten Element neben dem Kaestchen; eine
         Beschreibung (.d) bleibt darunter, die Sterne gehoeren an den Titel. */
      var ziel = l, k = l.children;
      for (var i = 0; i < k.length; i++){
        if (k[i] === c || k[i].classList.contains('d')) continue;
        ziel = k[i]; break;
      }
      if (ziel !== l){
        var inner = ziel.children;
        for (var j = 0; j < inner.length; j++){
          if (!inner[j].classList.contains('d')){ ziel = inner[j]; break; }
        }
      }
      /* Die Sterne gehoeren in den Namen hinein - daneben wuerden sie je nach
         Aufbau der Zeile weit nach rechts rutschen. Beim Sprachwechsel wird
         der Name neu gefuellt; die Sterne kommen danach wieder dazu. */
      var s = document.createElement('span');
      s.innerHTML = h;
      ziel.appendChild(s.firstChild);
    });
  }
  window.abSterneSetzen = abSterneSetzen;

  /* Jede Seite nennt ihre Erzeugung neueAufgabe(); hier wird sie so umhüllt,
     dass vor jeder Aufgabe der Seed greift - ohne dass die Seiten selbst
     etwas davon wissen müssen. */
  function seedVerdrahten(){
    if (typeof window.neueAufgabe !== 'function' || window.neueAufgabe._seed) return;
    var echt = window.neueAufgabe;
    var huelle = function(){ abSeedNaechste(); return echt.apply(this, arguments); };
    huelle._seed = true;
    window.neueAufgabe = huelle;
    /* Seed, Kästchen und Würfelknopf verdrahten */
    var c = document.getElementById('seedAn'), f2 = abSeedFeld();
    var neu2 = document.getElementById('seedNeu');
    if (c) c.addEventListener('change', function(){
      abSeedZurueck();
      if (c.checked && f2 && !String(f2.value).trim()) f2.value = String(Math.floor(Math.random() * 90000) + 10000);
      window.neueAufgabe();
    });
    if (f2) f2.addEventListener('change', function(){ abSeedZurueck(); if (abSeedAn()) window.neueAufgabe(); });
    if (neu2) neu2.addEventListener('click', function(){
      if (f2) f2.value = String(Math.floor(Math.random() * 90000) + 10000);
      if (c) c.checked = true;
      abSeedZurueck();
      window.neueAufgabe();
    });
  }

  function start(){
    seedVerdrahten();
    document.addEventListener('change', wechsel, true);
    document.addEventListener('click', klick, true);
    abSterneSetzen();
    abGliderAlle();
    setTimeout(abGliderAlle, 120);
    setTimeout(abGliderAlle, 600);
  }

  window.abGlider = abGlider;
  window.abGliderAlle = abGliderAlle;
  window.abKopiere = abKopiere;
  window.abEinstellungenOeffnen = abEinstellungenOeffnen;
  /** Das Menü einer Kachel von außen öffnen (z. B. nachdem sich die
      Unterpunkte geändert haben). */
  function abMenuOeffnen(host, nr){
    if (!host) return;
    var b = host.querySelectorAll('.tile')[nr];
    if (b && b._art) kachelMenu(b, b._art, host);
  }
  window.abMenuOeffnen = abMenuOeffnen;
  window.abKacheln = abKacheln;
  window.abKachelZaehler = abKachelZaehler;
  window.abKachelnMalen = abKachelnMalen;
  window.abKachelAktuell = abKachelAktuell;

  /* ── Automatische Aufgabe ─────────────────────────────────────────────
     Taugt der Spielmodus zum reinen Anklicken, kommt nach einer richtigen
     Antwort von selbst die nächste Aufgabe. Langes Drücken auf „Neue Aufgabe"
     schaltet das um; der Knopf zeigt mit einem drehenden Kreis und einem
     umlaufenden Rahmen, dass es an ist.

         abAutoStart({ an:true, naechste:neueAufgabe, moeglich:nurKlicken })
         abAutoAn()         läuft die Automatik gerade?
         abAutoBald()       nach einer richtigen Antwort: gleich weiter
         abAutoStopp()      einen laufenden Sprung abbrechen
         abAutoMalen()      Knopf neu beschriften (z. B. nach Sprachwechsel)
         abBlitz(richtig)   kurzes grünes bzw. rotes Aufleuchten des Bildes   */
  var AUTO = { an:false, zeit:null, naechste:null, pause:1400, gestartet:false,
               moeglich:function(){ return true; }, gemerkt:null,
               wahl:'#genRow button, #genRow2 button' };

  function autoKnoepfe(){
    return [].slice.call(document.querySelectorAll(AUTO.wahl))
      .filter(function(b){
        /* Nebenknöpfe (Punktestand, Zurücksetzen, Teilen, „Eigene Aufgabe")
           gehören nicht dazu: der Lichtbogen sagt „hier kommt die nächste
           Aufgabe her" - das stimmt nur für den Generieren-Knopf. */
        return !b.closest('.punkte') && !b.classList.contains('share-btn')
            && !b.classList.contains('zb-reset') && !b.classList.contains('sb-reset')
            && !b.classList.contains('btn-secondary') && b.id !== 'manualBtn';
      });
  }
  function abAutoAn(){ return !!(AUTO.an && AUTO.moeglich()); }
  function abAutoStopp(){ if (AUTO.zeit){ clearTimeout(AUTO.zeit); AUTO.zeit = null; } }
  function abAutoBald(ms){
    if (!abAutoAn()) return;
    abAutoStopp();
    AUTO.zeit = setTimeout(function(){ AUTO.zeit = null; AUTO.naechste(); },
                           ms || AUTO.pause);
  }
  function abAutoMalen(){
    /* Seiten, die ihre Automatik selbst führen (z. B. zahlbereiche), rufen
       abAutoStart nicht - dort darf diese Datei die Knöpfe nicht anfassen. */
    if (!AUTO.gestartet) return;
    var an = abAutoAn(), moeglich = AUTO.moeglich();
    autoKnoepfe().forEach(function(b){
      b.classList.toggle('auto-an', an);
      b.classList.toggle('auto-aus', !an && moeglich);
      b.title = !moeglich
        ? TX('In diesem Spielmodus gibt es keine automatische Aufgabe.',
             'This game mode has no automatic next task.')
        : an
        ? TX('Automatische Aufgabe ist an: nach einer richtigen Antwort kommt die nächste von selbst. Langes Drücken schaltet sie ab.',
             'Automatic next task is on: after a correct answer the next one follows by itself. A long press switches it off.')
        : TX('Automatische Aufgabe ist aus. Langes Drücken schaltet sie ein.',
             'Automatic next task is off. A long press switches it on.');
    });
  }
  function abAutoUmschalten(){
    if (!AUTO.moeglich()) return;
    AUTO.an = !AUTO.an;
    if (!AUTO.an) abAutoStopp();
    abAutoMalen();
    if (AUTO.gemerkt) AUTO.gemerkt(AUTO.an);
  }
  function autoVerdrahten(){
    autoKnoepfe().forEach(function(b){
      if (b._abAuto) return;
      b._abAuto = true;
      var t = null, lang = false;
      b.addEventListener('pointerdown', function(ev){
        if (ev.button != null && ev.button !== 0){
          /* rechte Maustaste: gleich schaltet das Kontextmenü um */
          if (ev.pointerType === 'mouse') lang = false;
          return;
        }
        lang = false;
        t = setTimeout(function(){ lang = true; abAutoUmschalten(); }, 550);
      });
      ['pointerup','pointerleave','pointercancel'].forEach(function(e){
        b.addEventListener(e, function(){ clearTimeout(t); });
      });
      /* Das Kontextmenü-Ereignis kommt bei langem Druck zusätzlich - auf
         Touch-Tafeln mit Windows (z. B. Promethean) erst beim Loslassen. Hat
         der lange Druck schon umgeschaltet, darf es nicht noch einmal
         umschalten, sonst ist die Automatik gleich wieder aus. */
      b.addEventListener('contextmenu', function(ev){
        ev.preventDefault(); clearTimeout(t);
        if (lang) return;
        lang = true; abAutoUmschalten();
      });
      b.addEventListener('click', function(ev){
        clearTimeout(t);
        if (lang){ lang = false; ev.preventDefault(); ev.stopImmediatePropagation(); }
        /* Ein normaler Druck holt selbst die nächste Aufgabe - ein noch
           wartender automatischer Sprung käme sonst gleich danach hinterher
           und tauschte die gerade begonnene Aufgabe wieder aus. */
        else abAutoStopp();
      }, true);
    });
  }
  /* Baut eine Seite ihre Knöpfe neu, melden sie sich hiermit wieder an. */
  function abAutoNeu(){
    if (!AUTO.gestartet) return;
    autoVerdrahten();
    abAutoMalen();
  }
  function abAutoStart(o){
    o = o || {};
    AUTO.gestartet = true;
    if (o.knoepfe) AUTO.wahl = o.knoepfe;
    AUTO.an = !!o.an;
    if (o.naechste) AUTO.naechste = o.naechste;
    if (o.moeglich) AUTO.moeglich = o.moeglich;
    if (o.gemerkt)  AUTO.gemerkt  = o.gemerkt;
    if (o.pause)    AUTO.pause    = o.pause;
    autoVerdrahten();
    abAutoMalen();
  }

  /* Kurzes Aufleuchten des ganzen Bildes - grün bei richtig, rot bei falsch.
     Im Dunkelmodus kräftige dunkle Töne, sonst wirkt es wie ein weißer Blitz. */
  function abBlitz(richtig){
    var ov = document.getElementById('abBlitz');
    if (!ov){
      ov = document.createElement('div');
      ov.id = 'abBlitz';
      document.body.appendChild(ov);
    }
    var dunkel = document.documentElement.classList.contains('dark');
    ov.style.transition = 'none';
    /* Im Hellmodus ein kräftiges Grün bzw. Rot: das blasse Grün von früher
       verschwand auf weissem Grund fast ganz. */
    ov.style.background = dunkel ? (richtig ? '#1e4a22' : '#4a2020')
                                 : (richtig ? '#4caf50' : '#e04b4b');
    ov.style.opacity = dunkel ? '.6' : '.42';
    setTimeout(function(){ ov.style.transition = 'opacity .9s'; ov.style.opacity = '0'; }, 60);
  }

  /* ── Teilen-Zeichen im Summary des Einstellungsbereichs ──────────────
     Jede Seite hat unten im Bereich schon einen Knopf, der einen Link auf
     genau diese Einstellungen kopiert. Das Zeichen oben drueckt ihn - so
     bleibt ueberall dasselbe im Link, und keine Seite braucht dafuer
     eigenen Code. Seiten ohne solchen Knopf nennen den Link selbst:
       window.einstellungsLink = function(){ return urlSchreiben(false); };
     Da der Knopf meist im zugeklappten Bereich liegt, saehe niemand seine
     Rueckmeldung - darum meldet unten ein Toast (tlLinkKopiert in
     theme-language.js), ob das Kopieren geklappt hat. */
  function einstShareKnopf(wo){
    return document.getElementById('btnShare')
        || (wo && wo.querySelector('.share-line .share-btn'))
        || document.querySelector('.einst .share-line .share-btn');
  }
  function abEinstShare(){
    document.querySelectorAll('.einst > summary .einst-share').forEach(function(k){
      if (k._abShare) return;
      k._abShare = true;
      k.addEventListener('click', function(ev){
        /* Sonst klappt der ganze Bereich beim Druck auf das Zeichen um. */
        ev.preventDefault(); ev.stopPropagation();
        var ziel = einstShareKnopf(k.closest('.einst')), tun = null;
        if (ziel) tun = function(){ ziel.click(); };
        else if (typeof window.einstellungsLink === 'function')
          tun = function(){ abKopiere(window.einstellungsLink(), null); };
        if (!tun) return;
        if (window.tlLinkKopiert)
          window.tlLinkKopiert(tun, ['✓ Link mit diesen Einstellungen kopiert', '✓ Link with these settings copied']);
        else tun();
        k.classList.add('copied');
        setTimeout(function(){ k.classList.remove('copied'); }, 1400);
      });
    });
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', abEinstShare);
  else abEinstShare();
  window.abEinstShare = abEinstShare;

  window.abAutoStart = abAutoStart;
  window.abAutoNeu = abAutoNeu;
  window.abAutoAn = abAutoAn;
  window.abAutoBald = abAutoBald;
  window.abAutoStopp = abAutoStopp;
  window.abAutoMalen = abAutoMalen;
  window.abBlitz = abBlitz;

  /* ── Fälle mit Häufigkeit ──────────────────────────────────────────────────
     Viele Seiten haben Fälle, die einzeln an- und ausgeschaltet werden können
     (Kästchen) und deren Häufigkeit versteckt in den Einstellungen über einen
     Schieberegler geregelt wird. Der Regler heißt wie das Kästchen mit „w“
     davor: zu „fallZwei“ gehört „wfallZwei“ (1 = selten … 10 = oft).         */

  /** Gewicht eines Falls (1 … 10, Standard 5). */
  function abGewicht(id){
    var e = document.getElementById('w' + id);
    var v = e ? parseInt(e.value, 10) : 5;
    return (isFinite(v) && v > 0) ? Math.min(10, v) : 5;
  }
  /** Zieht einen der angekreuzten Fälle - nach den eingestellten Häufigkeiten. */
  function abZiehe(ids){
    var akt = ids.filter(function(id){
      var e = document.getElementById(id);
      return e && e.checked;
    });
    if (!akt.length) return null;
    var gew = akt.map(abGewicht);
    var summe = gew.reduce(function(a, b){ return a + b; }, 0);
    var x = Math.random() * summe;
    for (var i = 0; i < akt.length; i++){ x -= gew[i]; if (x < 0) return akt[i]; }
    return akt[akt.length - 1];
  }
  /** Ein Regler ist nur bedienbar, wenn sein Fall angekreuzt ist. */
  function abReglerAbgleichen(){
    document.querySelectorAll('.slider-row[data-fuer]').forEach(function(r){
      var id = r.getAttribute('data-fuer');
      var k = document.getElementById(id);
      var an = !!(k && k.checked);
      r.classList.toggle('aus', !an);
      var sl = r.querySelector('input[type="range"]');
      if (sl) sl.disabled = !an;
    });
  }
  /** Setzt die Regler auf feste Werte, z. B. aus einer Schwierigkeitsstufe. */
  function abReglerSetzen(werte){
    Object.keys(werte || {}).forEach(function(id){
      var e = document.getElementById('w' + id);
      if (!e) return;
      /* Ein Fall, den die Stufe ausschaltet, braucht keine Häufigkeit. Stünde
         sein Regler danach ganz links, käme er nach dem Einschalten von Hand
         so gut wie nie - genau das Gegenteil dessen, was der Haken bezweckt.
         Darum behält er den Standardwert der Seite. */
      var k = document.getElementById(id);
      if (k && k.type === 'checkbox' && !k.checked){
        var std = e.getAttribute('value');
        if (std != null) e.value = std;
        return;
      }
      e.value = werte[id];
    });
    abReglerAbgleichen();
  }
  window.abPillen = abPillen;

  /* ══ Schieberegler im Link ════════════════════════════════════════════════
     Ein Regler kommt in den Link, wenn er anders steht, als ihn das Öffnen
     der Seite von selbst stellen würde: auf den Wert der Stufe - oder, ohne
     Stufe bzw. bei abgeschaltetem Fall, auf seinen Grundwert (das
     value-Attribut). Beim Öffnen werden diese Werte nach der Stufe gesetzt und
     gelten als von Hand gewählt: ein späterer Stufenwechsel lässt sie stehen. */
  function reglerDerEinstellungen(){
    return [].filter.call(document.querySelectorAll('input[type="range"][id^="w"]'), function(e){
      return !!(e.closest && e.closest('#dSettings, details.einst'));
    });
  }
  function abReglerErwartet(e, stufenRegler){
    var id = e.id.slice(1), k = document.getElementById(id);
    var std = e.getAttribute('value');
    if (k && k.type === 'checkbox' && !k.checked) return std;
    if (stufenRegler && stufenRegler[id] != null) return String(stufenRegler[id]);
    return std;
  }
  /** p: URLSearchParams der Seite; stufenRegler: die Regler der aktuellen Stufe */
  function abReglerSchreiben(p, stufenRegler){
    reglerDerEinstellungen().forEach(function(e){
      var erw = abReglerErwartet(e, stufenRegler);
      if (erw == null || String(e.value) !== String(erw)) p.set('r.' + e.id.slice(1), e.value);
    });
  }
  /** Regler aus dem Link setzen; markiere(id) merkt sie als von Hand gewählt. */
  function abReglerAusURL(markiere){
    var p, gesetzt = [];
    try { p = new URLSearchParams(location.search); } catch (x) { return gesetzt; }
    p.forEach(function(v, k){
      if (k.indexOf('r.') !== 0) return;
      var id = k.slice(2), e = document.getElementById('w' + id);
      if (!e || e.type !== 'range') return;
      var z = parseInt(v, 10);
      if (!isFinite(z)) return;
      var lo = parseInt(e.min || '1', 10), hi = parseInt(e.max || '10', 10);
      e.value = String(Math.max(lo, Math.min(hi, z)));
      gesetzt.push(id);
      if (markiere) markiere(id);
    });
    if (gesetzt.length) abReglerAbgleichen();
    return gesetzt;
  }
  /** Einstellungen aus dem Link, die anders sind, als die Stufe sie setzt,
      waren von Hand gewählt - markiere(k) merkt sie sich. */
  function abVonHandAusLink(s, stufe, markiere){
    if (!s || !stufe || !markiere) return;
    Object.keys(stufe).forEach(function(k){
      if (k === 'regler' || k === 'nr' || !(k in s)) return;
      if (String(s[k]) !== String(stufe[k])) markiere(k);
    });
  }
  window.abReglerSchreiben = abReglerSchreiben;
  window.abReglerAusURL = abReglerAusURL;
  window.abVonHandAusLink = abVonHandAusLink;

  /* ══ Fester Zufalls-Seed ══════════════════════════════════════════════════
     Mit einem Seed würfelt die Seite bei allen dieselben Aufgaben - praktisch,
     wenn eine Klasse dieselbe Übung bekommen soll. Der Seed steht im Link.

     Wie es funktioniert: Vor JEDER Aufgabe wird der Zufallsgenerator neu aus
     Seed und laufender Nummer gesetzt. So ist Aufgabe 3 bei allen dieselbe,
     auch wenn zwischendurch irgendwo sonst eine Zufallszahl gezogen wurde.  */
  var seedStand = 0, seedNr = 0, seedEcht = null;

  function seedHash(text){
    var h = 2166136261;
    text = String(text);
    for (var i = 0; i < text.length; i++){
      h ^= text.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }
  /* mulberry32: klein, schnell und überall gleich */
  function seedZahl(){
    seedStand = (seedStand + 0x6D2B79F5) >>> 0;
    var t = seedStand;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function abSeedFeld(){ return document.getElementById('seedWert'); }
  function abSeedAn(){
    var c = document.getElementById('seedAn');
    var f2 = abSeedFeld();
    return !!(c && c.checked && f2 && String(f2.value).trim());
  }
  function abSeedWert(){
    var f2 = abSeedFeld();
    return f2 ? String(f2.value).trim() : '';
  }
  /** Vor jeder neuen Aufgabe aufrufen: setzt den Generator neu. */
  function abSeedNaechste(){
    if (!abSeedAn()){
      if (seedEcht){ Math.random = seedEcht; seedEcht = null; }
      return;
    }
    if (!seedEcht) seedEcht = Math.random;
    seedNr++;
    seedStand = seedHash(abSeedWert() + '#' + seedNr);
    Math.random = seedZahl;
  }
  /** Zählung zurücksetzen - z. B. wenn der Seed geändert wurde. */
  function abSeedZurueck(){ seedNr = 0; }
  /** Hängt den Seed an einen Link an, wenn er eingeschaltet ist. */
  function abSeedAnhaengen(url){
    if (!abSeedAn()) return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'seed=' + encodeURIComponent(abSeedWert());
  }
  /** Seed aus der Adresszeile übernehmen (beim Laden). */
  function abSeedAusURL(){
    var v = null;
    try { v = new URLSearchParams(location.search).get('seed'); } catch (e) {}
    if (!v) return false;
    var c = document.getElementById('seedAn'), f2 = abSeedFeld();
    if (!c || !f2) return false;
    f2.value = v; c.checked = true;
    abSeedZurueck();
    return true;
  }
  window.abSeedNaechste  = abSeedNaechste;
  window.abSeedAnhaengen = abSeedAnhaengen;
  window.abSeedAusURL    = abSeedAusURL;
  window.abSeedZurueck   = abSeedZurueck;
  window.abSeedAn        = abSeedAn;


  /* ══ Formeln, die zu breit sind ═══════════════════════════════════════════
     MathJax setzt eine Formel in ihrer natuerlichen Breite. Auf schmalen
     Bildschirmen ragt sie dann heraus oder bekommt eigene Rollbalken. Darum
     wird sie so weit verkleinert, dass sie in ihren Platz passt - wie
     scale.js es fuer die Aufgabe selbst tut.                              */
  function formelPassend(c, box){
    if (!c || !box) return;
    c.style.transform = 'none';
    c.style.transformOrigin = 'top left';
    /* Eine eigene Anzeigeart aus einem frueheren Lauf wieder weg - sonst
       misst der naechste Lauf die schon verkleinerte Formel. */
    c.style.display = '';
    box.style.height = '';
    box.style.overflow = '';
    /* Die wahre Breite der Formel. Bei einem Container, der die ganze Zeile
       einnimmt (display="true"), ist getBoundingClientRect die Kastenbreite -
       nicht die der Formel; und scrollWidth zaehlt bei zentriertem Inhalt nur
       den Ueberhang nach rechts. Darum zusaetzlich das innere Element messen. */
    var innen = c.firstElementChild;
    var breit = Math.max(c.scrollWidth || 0, Math.ceil(c.getBoundingClientRect().width),
                         innen ? Math.ceil(innen.getBoundingClientRect().width) : 0);
    var platz = box.clientWidth;
    if (!platz || !breit || breit <= platz + 1) return;
    var k = Math.max(0.4, platz / breit);
    /* Auf ein Element im Textfluss (display:inline) wirkt kein transform -
       MathJax setzt seine Behaelter fuer \( ... \) genau so. Dann half das
       Verkleinern gar nichts und die Formel lief weiter ueber den Rand. */
    if (getComputedStyle(c).display === 'inline') c.style.display = 'inline-block';
    /* Steht die Formel mittig und haengt links wie rechts heraus, muss auch
       von der Mitte aus verkleinert werden - sonst rutscht sie nach links. */
    var bl = box.getBoundingClientRect().left, cl = c.getBoundingClientRect().left;
    c.style.transformOrigin = (cl < bl - 1) ? 'top center' : 'top left';
    /* Luft nach oben und unten: MathJax rechnet die Kastenhoehe knapp, ein
       Exponent oder ein Bruchstrich ragt ein paar Pixel darueber hinaus.
       Ohne diese Reserve schneidet „overflow: hidden" sie ab. */
    var gross = parseFloat(getComputedStyle(box).fontSize) || 16;
    var luft = Math.max(5, Math.round(gross * 0.4));
    c.style.transform = 'translateY(' + luft + 'px) scale(' + k + ')';
    var hoehe = Math.ceil(c.getBoundingClientRect().height) + 2 * luft;
    box.style.height = hoehe + 'px';
    /* Verkleinert passt die Formel - ein Rollbalken waere jetzt nur noch ein
       Artefakt der unveraenderten Layoutbreite. Beide Richtungen setzen:
       eine einzelne Richtung auf „hidden" macht die andere zu „auto". */
    box.style.overflow = 'hidden';
  }
  function abFormelnPassen(wurzel){
    var w = wurzel || document;
    if (!w.querySelectorAll) return;
    try {
      /* Formeln sind keine Bedienelemente: beim Durchtabben soll der Fokus
         von einem Eingabefeld zum naechsten springen, nicht auf eine Formel. */
      w.querySelectorAll('mjx-container[tabindex="0"]').forEach(function(c){
        c.setAttribute('tabindex', '-1');
      });
      w.querySelectorAll('mjx-container[display="true"]').forEach(function(c){
        /* Verkleinert wird der Inhalt, nicht der Kasten - sonst ruecken die
           Formeln aus der Mitte und werden schmaler als ihr Platz. */
        formelPassend(c.firstElementChild || c, c);
      });
      w.querySelectorAll('.pg-schritt-gl, .pg-kette-teil').forEach(function(b){
        var c = b.querySelector('mjx-container');
        if (c) formelPassend(c, b);
      });
    } catch (e) {}
  }
  window.abFormelnPassen = abFormelnPassen;
  var skalTimer = null;
  window.addEventListener('resize', function(){
    clearTimeout(skalTimer);
    skalTimer = setTimeout(function(){ abFormelnPassen(document); }, 120);
  });
  window.addEventListener('tl-sprache', function(){ setTimeout(function(){ abFormelnPassen(document); }, 60); });
  /* Ein aufklappender Bereich aendert die Breite - dann wird nachgerechnet.
     „toggle" steigt nicht auf, deshalb in der Einfangphase. */
  document.addEventListener('toggle', function(ev){
    if (!ev.target || ev.target.tagName !== 'DETAILS') return;
    clearTimeout(skalTimer);
    skalTimer = setTimeout(function(){ abFormelnPassen(document); }, 60);
  }, true);
  try {
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(function(){ setTimeout(function(){ abFormelnPassen(document); }, 60); });
  } catch (e) {}

  /* Ovale aus reinem HTML (label.pill mit einem Kästchen): langes Drücken
     oder Rechtsklick wählt nur dieses Oval seiner Reihe. Die Seite erfährt
     es über die gewohnten change-Ereignisse. */
  (function(){
    var timer = null, lang = null;
    function kaestchen(l){ return l ? l.querySelector('input[type="checkbox"]') : null; }
    function ovalVon(ev){
      var l = ev.target && ev.target.closest ? ev.target.closest('label.pill') : null;
      return (l && l.parentElement && l.parentElement.classList.contains('pills') && kaestchen(l)) ? l : null;
    }
    function nurDieses(l){
      var ziel = kaestchen(l);
      if (!ziel || ziel.disabled) return;
      if (!ziel.checked){ ziel.checked = true; ziel.dispatchEvent(new Event('change', { bubbles: true })); }
      Array.prototype.forEach.call(l.parentElement.querySelectorAll(':scope > label.pill input[type="checkbox"]'), function(i){
        if (i !== ziel && i.checked && !i.disabled){ i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); }
      });
    }
    document.addEventListener('pointerdown', function(ev){
      if (ev.button != null && ev.button !== 0) return;
      var l = ovalVon(ev);
      clearTimeout(timer); lang = null;
      if (!l) return;
      timer = setTimeout(function(){ lang = l; nurDieses(l); }, LANGDRUCK);
    }, true);
    ['pointerup', 'pointercancel'].forEach(function(e){
      document.addEventListener(e, function(){ clearTimeout(timer); }, true);
    });
    document.addEventListener('pointerout', function(ev){
      if (ovalVon(ev) && !(ev.relatedTarget && ev.target.closest('label.pill').contains(ev.relatedTarget))) clearTimeout(timer);
    }, true);
    /* Nach dem langen Druck kein Umschalten mehr durch den Klick */
    document.addEventListener('click', function(ev){
      if (!lang) return;
      var l = ev.target && ev.target.closest ? ev.target.closest('label.pill') : null;
      if (l === lang){ ev.preventDefault(); ev.stopPropagation(); }
      lang = null;
    }, true);
    document.addEventListener('contextmenu', function(ev){
      var l = ovalVon(ev);
      if (!l) return;
      ev.preventDefault(); clearTimeout(timer); nurDieses(l);
    });
  })();

  /* Zweiter „Neue Aufgabe generieren"-Knopf ganz unten im Lösungsweg,
     rechtsbündig - wer unten angekommen ist, muss nicht zurück nach oben.
     Er drückt den Knopf oben (#genBtn). Seiten, die ihn selbst bauen
     (.gen-unten), bleiben unberührt. Aussehen: .gen-unten in aufgaben.css. */
  (function(){
    function passend(d){
      return d.open && d.matches('details.weg') && !d.parentElement.closest('details.weg')
          && !d.closest('.qz, .qh-box, .hilfe, .pop');
    }
    function anhaengen(d){
      if (!passend(d) || d.querySelector('.gen-unten')) return;
      var oben = document.getElementById('genBtn');
      if (!oben) return;
      var r = document.createElement('div');
      r.className = 'gen-unten';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gen-btn-unten';
      ['data-de', 'data-en'].forEach(function(a){ if (oben.hasAttribute(a)) b.setAttribute(a, oben.getAttribute(a)); });
      b.innerHTML = oben.innerHTML;
      b.addEventListener('click', function(){ oben.click(); });
      r.appendChild(b);
      /* vor die Zuklapp-Leiste, sonst ans Ende */
      var leiste = d.querySelector(':scope > .zuklapp-leiste');
      d.insertBefore(r, leiste || null);
    }
    function alle(){
      var l = document.querySelectorAll('details.weg[open]');
      for (var i = 0; i < l.length; i++) anhaengen(l[i]);
    }
    var bald = null;
    function baldAlle(){ if (bald) return; bald = setTimeout(function(){ bald = null; alle(); }, 30); }
    document.addEventListener('toggle', function(ev){
      if (ev.target && ev.target.tagName === 'DETAILS' && ev.target.open) baldAlle();
    }, true);
    function los(){
      alle();
      try { new MutationObserver(baldAlle).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los);
    else los();
  })();

  window.abGewicht = abGewicht;
  window.abZiehe = abZiehe;
  window.abReglerAbgleichen = abReglerAbgleichen;
  window.abReglerSetzen = abReglerSetzen;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('load', abGliderAlle);
  window.addEventListener('resize', abGliderAlle);
  window.addEventListener('tl-sprache', function(){
    setTimeout(abGliderAlle, 0);
    setTimeout(abAutoMalen, 0);
    /* Die Namen wurden neu gesetzt - die Sterne gehoeren wieder dazu. */
    setTimeout(abSterneSetzen, 0);
    /* Kacheln holen ihre Beschriftung aus den Kaestchen - die sind beim
       Sprachwechsel schon umgestellt, also nur neu malen. */
    setTimeout(function(){
      document.querySelectorAll('.tiles, .pills').forEach(function(h){ abKachelnMalen(h); });
    }, 0);
  });
  window.addEventListener('tl-theme', function(){ setTimeout(abGliderAlle, 0); });
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(abGliderAlle); } catch (e) {}
})();

/* ═══ Erkundung: gemeinsame Bausteine ═════════════════════════════════════
   Für Seiten mit Erkundungsmodus (Potenzgleichungen, Symmetrie,
   Grenzverhalten …): Zeichnung als SVG, Beispielwahl mit Nummern, runder
   Start-Knopf, Schieberegler mit Wert, Formeln, die beim Schieben sofort
   mitlaufen, und ein Punkt, den man auf der x-Achse ziehen kann.
   Aussehen: #erkInhalt, .erk-… und .fn-plot in aufgaben.css.
   Fehlt diese Datei, bleibt die Seite beim Training. */
(function(){
  function tx(de, en){ return window.tlText ? window.tlText(de, en) : de; }
  function en(){ return !!(window.tlSprache && window.tlSprache() === 'en'); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /** Dezimalzahl als Text mit höchstens st Nachkommastellen */
  function dez(x, st){
    if (!isFinite(x)) return '–';
    /* kaufmännisch runden, auch bei negativen Zahlen: -1,125 → -1,13 (wie 1,125 → 1,13) */
    var f = Math.pow(10, st == null ? 2 : st), r = (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * f + 1e-7) / f;
    if (Math.abs(r) < 1e-12) r = 0;
    var s = String(r);
    if (/e/i.test(s)) s = r.toFixed(st == null ? 2 : st);
    return en() ? s : s.replace('.', ',');
  }
  function texZahl(x, st){ return dez(x, st == null ? 4 : st).replace(',', '{,}'); }
  /** Zahl an einer Achse: ab 100 000 mit Zehnerpotenz (3·10⁶), sonst wie dez */
  function achsZahl(t){
    var b = Math.abs(t);
    if (b < 1e5) return dez(t, 2);
    var e = Math.floor(Math.log10(b) + 1e-9), m = Math.round(t / Math.pow(10, e) * 100) / 100;
    if (Math.abs(Math.abs(m) - 10) < 1e-9){ m = m / 10; e++; }
    var hoch = String(e).split('').map(function(z){ return '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'.charAt(+z); }).join('');
    return (Math.abs(m - 1) < 1e-9 ? '' : Math.abs(m + 1) < 1e-9 ? '-' : dez(m, 2) + '\u00b7') + '10' + hoch;
  }
  /** „= 1,5" oder „≈ 1,73" je nach Rundung */
  function gleich(x, st){
    var s = (st == null) ? 2 : st, f = Math.pow(10, s);
    return (Math.abs(x * f - Math.round(x * f)) < 1e-6 ? ' = ' : ' \\approx ') + texZahl(x, s);
  }
  /** Polynom mit Dezimalzahlen (c aufsteigend) als TeX */
  function polyTeX(c, v){
    v = v || 'x';
    var s = '';
    for (var i = c.length - 1; i >= 0; i--){
      var k = Math.round(c[i] * 1e4) / 1e4;
      if (Math.abs(k) < 1e-12) continue;
      var pot = i === 0 ? '' : (i === 1 ? v : v + '^{' + i + '}');
      var zahl = (i > 0 && Math.abs(Math.abs(k) - 1) < 1e-12) ? '' : texZahl(Math.abs(k));
      s += (s === '' ? (k < 0 ? '-' : '') : (k < 0 ? ' - ' : ' + ')) + zahl + pot;
    }
    return s || '0';
  }
  function pWert(c, x){ var s = 0; for (var i = c.length - 1; i >= 0; i--) s = s * x + (c[i] || 0); return s; }
  /** Formel sofort setzen (synchron), sonst über MathJax nachholen.
      Lädt MathJax dabei erst eine Erweiterung nach (Fehler mit e.retry), wird nichts
      weiter gesetzt, bis sie da ist - MathJax 3.2 verschluckt sich sonst daran
      (z. B. \color bleibt danach auf der ganzen Seite unbekannt). Seiten, deren
      Erkundung \color nutzt, laden die Erweiterung deshalb gleich beim Start. */
  var mjWarten = null;
  function texSofort(ziel, tex){
    if (!ziel || ziel._tex === tex) return;
    ziel._tex = tex;
    var M = window.MathJax;
    var spaeter = function(){ if (ziel._tex === tex){ ziel._tex = null; texSofort(ziel, tex); } };
    if (mjWarten){ mjWarten.then(spaeter); return; }
    /* MathJax startet noch (lädt z. B. Erweiterungen): danach synchron setzen */
    if (M && M.startup && M.startup.promise && !(typeof M.tex2chtml === 'function' && M.startup.document)){
      M.startup.promise.then(spaeter, spaeter);
      return;
    }
    if (M && typeof M.tex2chtml === 'function' && M.startup && M.startup.document){
      try {
        var n = M.tex2chtml(tex, { display: false });
        ziel.innerHTML = '';
        ziel.appendChild(n);
        M.startup.document.clear();
        M.startup.document.updateDocument();
        if (window.scaleToFit && ziel.classList.contains('scale-el')) window.scaleToFit(ziel);
        return;
      } catch (e) {
        if (e && e.retry && typeof e.retry.then === 'function'){
          var fertig = function(){ mjWarten = null; };
          mjWarten = e.retry.then(fertig, fertig);
          mjWarten.then(spaeter);
          return;
        }
      }
    }
    ziel.innerHTML = '\\(' + tex + '\\)';
    if (M && M.typesetPromise) M.typesetPromise([ziel]).then(function(){
      if (window.scaleToFit && ziel.classList.contains('scale-el')) window.scaleToFit(ziel);
    }).catch(function(){});
  }
  /** mehrere kurze Formeln - dazwischen darf die Zeile umbrechen */
  function texTeile(ziel, teile){
    if (!ziel) return;
    if (ziel._teile !== teile.length){
      ziel.innerHTML = teile.map(function(){ return '<span class="erk-teil"></span>'; }).join(' ');
      ziel._teile = teile.length;
    }
    Array.prototype.forEach.call(ziel.querySelectorAll('.erk-teil'), function(s, i){ texSofort(s, teile[i]); });
  }
  /** schöner Abstand der Gitterlinien */
  function schritt(spanne){
    var roh = spanne / 8, p = Math.pow(10, Math.floor(Math.log(roh) / Math.LN10)), q = roh / p;
    return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p;
  }
  var NR = 0;
  /** Zeichnung: Gitter, Achsen, Kurven, Flächen, Strecken, Punkte, Namen.
      opt.view = [xMin, xMax, yMin, yMax]; Kurven {f} oder {pts}, cls aus
      aufgaben.css (fn-kurve, fn-schar, fn-tangente …). */
  function plot(opt){
    var v = opt.view, xMin = v[0], xMax = v[1], yLo = v[2], yHi = v[3];
    var B = opt.breite || 480, H = opt.hoehe || 340, M = 28, id = 'abE' + (++NR);
    var sx = function(x){ return M + (x - xMin) / (xMax - xMin) * (B - 2 * M); };
    var sy = function(y){ return H - M - (y - yLo) / (yHi - yLo) * (H - 2 * M); };
    var drin = function(y){ return isFinite(y) && y > yLo - 3 * (yHi - yLo) && y < yHi + 3 * (yHi - yLo); };
    var pfad = function(liste){
      var d = '', auf = false;
      liste.forEach(function(p){
        if (!p || !isFinite(p[0]) || !drin(p[1])){ auf = false; return; }
        d += (auf ? 'L' : 'M') + sx(p[0]).toFixed(1) + ' ' + sy(p[1]).toFixed(1) + ' ';
        auf = true;
      });
      return d;
    };
    var ticks = function(a, b){
      var s = schritt(b - a), o = [];
      for (var t = Math.ceil(a / s - 1e-9) * s; t <= b + 1e-9; t += s) o.push(Math.round(t * 1e9) / 1e9);
      return { liste: o, s: s };
    };
    var tx0 = ticks(xMin, xMax), ty0 = ticks(yLo, yHi);
    var svg = '<svg viewBox="0 0 ' + B + ' ' + H + '" class="fn-plot erk-plot" role="img" aria-label="' + esc(opt.label || tx('Skizze', 'Sketch')) + '">'
      + '<defs><clipPath id="' + id + 'C"><rect x="' + M + '" y="' + M + '" width="' + (B - 2 * M) + '" height="' + (H - 2 * M) + '"/></clipPath></defs><g class="fn-gitter">';
    tx0.liste.forEach(function(t){ if (Math.abs(t) > 1e-9) svg += '<line x1="' + sx(t).toFixed(1) + '" y1="' + M + '" x2="' + sx(t).toFixed(1) + '" y2="' + (H - M) + '"/>'; });
    ty0.liste.forEach(function(t){ if (Math.abs(t) > 1e-9) svg += '<line x1="' + M + '" y1="' + sy(t).toFixed(1) + '" x2="' + (B - M) + '" y2="' + sy(t).toFixed(1) + '"/>'; });
    svg += '</g>';
    var xA = (yLo <= 0 && yHi >= 0), yA = (xMin <= 0 && xMax >= 0);
    var y0 = Math.max(M, Math.min(H - M, sy(0))), x0 = Math.max(M, Math.min(B - M, sx(0)));
    svg += '<g class="fn-achse">';
    /* Achsen mit Pfeilspitze am positiven Ende */
    if (xA) svg += '<line x1="' + M + '" y1="' + y0.toFixed(1) + '" x2="' + (B - M + 4) + '" y2="' + y0.toFixed(1) + '"/>'
      + '<polygon points="' + (B - M + 11) + ',' + y0.toFixed(1) + ' ' + (B - M + 1) + ',' + (y0 - 4.5).toFixed(1) + ' ' + (B - M + 1) + ',' + (y0 + 4.5).toFixed(1) + '"/>';
    if (yA) svg += '<line x1="' + x0.toFixed(1) + '" y1="' + (M - 4) + '" x2="' + x0.toFixed(1) + '" y2="' + (H - M) + '"/>'
      + '<polygon points="' + x0.toFixed(1) + ',' + (M - 11) + ' ' + (x0 - 4.5).toFixed(1) + ',' + (M - 1) + ' ' + (x0 + 4.5).toFixed(1) + ',' + (M - 1) + '"/>';
    svg += '</g><g class="fn-zahl">';
    var ganz = function(t, s){ return s >= 1 ? true : Math.abs(t * 10 - Math.round(t * 10)) < 1e-9; };
    var yT = xA ? (y0 + 13) : (H - M + 13), xT = yA ? (x0 - 5) : (M - 5);
    tx0.liste.forEach(function(t){ if (Math.abs(t) > 1e-9 && ganz(t, tx0.s)) svg += '<text x="' + sx(t).toFixed(1) + '" y="' + yT.toFixed(1) + '" text-anchor="middle">' + achsZahl(t) + '</text>'; });
    ty0.liste.forEach(function(t){ if (Math.abs(t) > 1e-9 && ganz(t, ty0.s)) svg += '<text x="' + xT.toFixed(1) + '" y="' + (sy(t) + 4).toFixed(1) + '" text-anchor="end">' + achsZahl(t) + '</text>'; });
    /* Achsennamen neben den Pfeilspitzen; liegt eine Achse nicht im Ausschnitt, steht ihr Name am Rand */
    /* opt.xNameRechts: Name rechts neben der Pfeilspitze (über der Achse ist dann Platz, z. B. für Pfeile am Rand) */
    svg += (xA ? (opt.xNameRechts ? '<text x="' + (B - M + 14) + '" y="' + (y0 + 4).toFixed(1) + '" class="fn-achsname">'
                                  : '<text x="' + (B - M + 6) + '" y="' + (y0 - 8).toFixed(1) + '" text-anchor="middle" class="fn-achsname">')
               : '<text x="' + (B - M + 8) + '" y="' + (H - M + 4).toFixed(1) + '" class="fn-achsname">') + esc(opt.xName || 'x') + '</text>'
         + (yA ? '<text x="' + (x0 + 9).toFixed(1) + '" y="' + (M - 2) + '" class="fn-achsname">'
               : '<text x="' + (M + 5).toFixed(1) + '" y="' + (M - 8) + '" class="fn-achsname">') + esc(opt.yName || 'y') + '</text></g>';
    svg += '<g clip-path="url(#' + id + 'C)">';
    (opt.flaechen || []).forEach(function(fl){
      svg += '<polygon class="' + (fl.cls || 'fn-flaeche') + '" points="' + fl.pts.map(function(p){ return sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1); }).join(' ') + '"/>';
    });
    (opt.kurven || []).forEach(function(k){
      var pts = k.pts;
      if (!pts){
        pts = [];
        var a = k.von != null ? Math.max(k.von, xMin) : xMin, b = k.bis != null ? Math.min(k.bis, xMax) : xMax, n = k.n || 400;
        for (var i = 0; i <= n; i++){ var x = a + (b - a) * i / n; pts.push([x, k.f(x)]); }
      }
      var d = pfad(pts);
      if (d) svg += '<path class="' + (k.cls || 'fn-kurve') + '" d="' + d + '"/>';
    });
    (opt.strecken || []).forEach(function(s){
      svg += '<line class="' + (s.cls || 'fn-lot') + '" x1="' + sx(s.a[0]).toFixed(1) + '" y1="' + sy(s.a[1]).toFixed(1) + '" x2="' + sx(s.b[0]).toFixed(1) + '" y2="' + sy(s.b[1]).toFixed(1) + '"/>';
    });
    svg += '</g>';
    (opt.pfeile || []).forEach(function(p){
      /* kleiner Pfeil am Rand (Grenzverhalten): von a nach b in Pixeln der Zeichnung */
      var ax = sx(p.a[0]), ay = sy(p.a[1]), bx = sx(p.b[0]), by = sy(p.b[1]);
      var w = Math.atan2(by - ay, bx - ax), l = 9;
      svg += '<g class="' + (p.cls || 'fn-pfeil') + '"><line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '"/>'
        + '<polygon points="' + bx.toFixed(1) + ',' + by.toFixed(1) + ' ' + (bx - l * Math.cos(w - 0.45)).toFixed(1) + ',' + (by - l * Math.sin(w - 0.45)).toFixed(1) + ' '
        + (bx - l * Math.cos(w + 0.45)).toFixed(1) + ',' + (by - l * Math.sin(w + 0.45)).toFixed(1) + '"/></g>';
    });
    (opt.punkte || []).forEach(function(p){
      if (!isFinite(p.x) || !isFinite(p.y) || p.x < xMin || p.x > xMax || p.y < yLo || p.y > yHi) return;
      svg += '<circle class="fn-pkt ' + (p.cls || 'fn-erg') + (p.ziehbar ? ' erk-ziehbar' : '') + '" cx="' + sx(p.x).toFixed(1) + '" cy="' + sy(p.y).toFixed(1) + '" r="' + (p.r || 5) + '"/>';
      if (p.name){
        var rechts = sx(p.x) < B - 60;
        svg += '<text class="fn-pname ' + (p.cls || 'fn-erg') + '" x="' + (sx(p.x) + (rechts ? 8 : -8)).toFixed(1) + '" y="' + (sy(p.y) - 7).toFixed(1) + '" text-anchor="' + (rechts ? 'start' : 'end') + '">' + esc(p.name) + '</text>';
      }
    });
    (opt.texte || []).forEach(function(t){
      if (!isFinite(t.x) || !isFinite(t.y) || t.x < xMin || t.x > xMax || t.y < yLo || t.y > yHi) return;
      svg += '<text class="' + (t.cls || 'fn-kname') + '" x="' + (sx(t.x) + (t.links ? -6 : 6)).toFixed(1) + '" y="' + (sy(t.y) - 6).toFixed(1) + '" text-anchor="' + (t.links ? 'end' : 'start') + '">' + esc(t.t) + '</text>';
    });
    return svg + '</svg>';
  }
  /** Wo im Bild ist x? (für das Ziehen) */
  function xAusPixel(host, view, clientX){
    var s = host.querySelector('svg');
    if (!s) return null;
    var r = s.getBoundingClientRect(), vb = s.viewBox.baseVal;
    var B = vb && vb.width ? vb.width : 480, M = 28;
    var px = (clientX - r.left) * (B / r.width);
    return view[0] + (px - M) / (B - 2 * M) * (view[1] - view[0]);
  }
  /** Stelle auf der x-Achse ziehen: Zeiger im Bild bewegt sie mit.
      opt: { view: () => [..], min, max, step, onX(x) } */
  function ziehen(host, opt){
    if (!host || host._ziehen) return;
    host._ziehen = true;
    var an = false;
    var setze = function(ev){
      var x = xAusPixel(host, opt.view(), ev.clientX);
      if (x == null || !isFinite(x)) return;
      var st = opt.step || 0.1;
      x = Math.round(x / st) * st;
      x = Math.max(opt.min, Math.min(opt.max, x));
      opt.onX(Math.round(x * 1e6) / 1e6);
    };
    host.addEventListener('pointerdown', function(ev){
      if (ev.button != null && ev.button !== 0) return;
      an = true;
      try { host.setPointerCapture(ev.pointerId); } catch (e) {}
      setze(ev);
      ev.preventDefault();
    });
    host.addEventListener('pointermove', function(ev){ if (an) setze(ev); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(n){ host.addEventListener(n, function(){ an = false; }); });
    host.style.touchAction = 'pan-y';
    host.classList.add('erk-ziehflaeche');
  }
  /** Beispielwahl: gleich große Nummern, darunter der Name; opt.zufall: Knopf „⟳ Zufall" */
  function bspWahl(liste, aktiv, waehlen, opt){
    opt = opt || {};
    var w = document.createElement('div');
    w.className = 'erk-bspwahl';
    var lbl = document.createElement('span');
    lbl.className = 'erk-bsp-lbl';
    lbl.textContent = tx('Beispiel', 'Example');
    w.appendChild(lbl);
    var nr = document.createElement('span');
    nr.className = 'erk-nr';
    nr.setAttribute('role', 'group');
    var name = function(x){ return typeof x.name === 'function' ? x.name() : x.name; };
    liste.forEach(function(x, i){
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'btn-secondary' + (x.id === aktiv ? ' on' : '');
      k.textContent = String(i + 1);
      k.title = name(x);
      k.setAttribute('aria-pressed', x.id === aktiv ? 'true' : 'false');
      k.addEventListener('click', function(){ waehlen(x); });
      nr.appendChild(k);
    });
    w.appendChild(nr);
    /* weitere Knöpfe: Zufall, Koeffizienten mit Reglern, eigene Funktion */
    var extra = function(id, text, titel, fn, menue){
      var z = document.createElement('button');
      z.type = 'button';
      z.className = 'btn-secondary erk-zufall' + (aktiv === id ? ' on' : '');
      z.textContent = text;
      z.title = titel;
      z.setAttribute('aria-pressed', aktiv === id ? 'true' : 'false');
      if (menue){
        /* Die Fälle für den Zufall stecken im Knopf: langes Drücken,
           Rechtsklick oder der Pfeil öffnen sie, ein kurzer Druck würfelt. */
        var pfeil = document.createElement('span');
        pfeil.className = 'arr';
        pfeil.setAttribute('aria-hidden', 'true');
        pfeil.textContent = '\u25BE';
        z.appendChild(pfeil);
        langOderKurz(z, function(ev){
          if (ev && ev.target && ev.target.classList && ev.target.classList.contains('arr')) menue(z);
          else fn();
        }, function(){ menue(z); });
      } else z.addEventListener('click', fn);
      w.appendChild(z);
    };
    if (opt.zufall) extra('zufall', tx('⟳ Zufall', '⟳ Random'),
      opt.faelle ? tx('eine zufällige Funktion - lang drücken: welche Fälle?', 'a random function - long press: which cases?') : tx('eine zufällige Funktion', 'a random function'),
      opt.zufall, opt.faelle ? function(anker){ faelleMenue(anker, opt.faelle); } : null);
    if (opt.regler) extra('regler', tx('Regler', 'Sliders'), tx('die Koeffizienten mit Schiebereglern einstellen', 'set the coefficients with sliders'), opt.regler);
    if (opt.eigen) extra('eigen', tx('✎ Eigene', '✎ Your own'), opt.eigenTitel || tx('eine eigene Funktion eintippen', 'type in your own function'), opt.eigen);
    var cap = document.createElement('div');
    cap.className = 'erk-bsp-name';
    var akt = liste.filter(function(x){ return x.id === aktiv; })[0];
    cap.textContent = akt ? name(akt)
      : aktiv === 'regler' ? (opt.reglerName || tx('Koeffizienten mit Reglern einstellen', 'coefficients set with sliders'))
      : aktiv === 'eigen' ? (opt.eigenName || tx('eigene Funktion', 'your own function'))
      : (opt.zufallName || tx('zufällige Funktion', 'random function'));
    w.appendChild(cap);
    return w;
  }
  /* Kurzer oder langer Druck (auch Rechtsklick) - wie bei den Kacheln */
  var LANG_MS = 450;
  function langOderKurz(knoten, kurz, lang){
    var uhr = null, warLang = false, unten = false, sx = 0, sy = 0;
    var stopp = function(){ if (uhr){ clearTimeout(uhr); uhr = null; } };
    knoten.addEventListener('pointerdown', function(e){
      if (e.button && e.button !== 0) return;
      unten = true; warLang = false; sx = e.clientX; sy = e.clientY;
      stopp();
      uhr = setTimeout(function(){ uhr = null; warLang = true; lang(e); }, LANG_MS);
    });
    knoten.addEventListener('pointermove', function(e){ if (uhr && (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9)) stopp(); });
    knoten.addEventListener('pointerup', function(e){
      stopp();
      if (!unten) return;
      unten = false;
      if (e.button && e.button !== 0) return;
      if (!warLang) kurz(e);
    });
    knoten.addEventListener('pointercancel', function(){ stopp(); unten = false; });
    knoten.addEventListener('pointerleave', function(){ stopp(); unten = false; });
    knoten.addEventListener('contextmenu', function(e){ e.preventDefault(); stopp(); if (warLang) return; warLang = true; lang(e); });
    /* Tastatur: ein click ohne Zeiger */
    knoten.addEventListener('click', function(e){ if (e.detail === 0) kurz(e); });
  }
  /* Das kleine Fenster mit den Fällen für „Zufall“.
     f: { titel, liste: [{ v, t }], an(v), setze(v, an), danach() } */
  var FPOP = null, FHINTER = null;
  function faelleZu(){
    if (FPOP){ FPOP.remove(); FPOP = null; }
    if (FHINTER){ FHINTER.remove(); FHINTER = null; }
  }
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && FPOP) faelleZu(); });
  window.addEventListener('resize', function(){ if (FPOP) faelleZu(); });
  function faelleMenue(anker, f){
    faelleZu();
    FHINTER = document.createElement('div');
    FHINTER.className = 'pop-back';
    FHINTER.addEventListener('pointerdown', function(e){ e.preventDefault(); faelleZu(); });
    document.body.appendChild(FHINTER);
    var pop = FPOP = document.createElement('div');
    pop.className = 'pop erk-faelle-pop';
    pop.setAttribute('role', 'dialog');
    var h = document.createElement('h4');
    h.textContent = (typeof f.titel === 'function' ? f.titel() : f.titel) || tx('Fälle für „Zufall“', 'Cases for “Random”');
    pop.appendChild(h);
    var leiste = document.createElement('div');
    leiste.className = 'pills';
    pop.appendChild(leiste);
    var anzahl = function(){ return f.liste.filter(function(g){ return f.an(g.v); }).length; };
    var malen = function(){ Array.prototype.forEach.call(leiste.children, function(k){ k.classList.toggle('on', !!f.an(k.dataset.v)); }); };
    f.liste.forEach(function(fall){
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'pill';
      k.dataset.v = fall.v;
      k.innerHTML = (typeof fall.t === 'function') ? fall.t() : fall.t;
      langOderKurz(k, function(){
        /* mindestens ein Fall bleibt gewählt */
        if (f.an(fall.v) && anzahl() === 1) return;
        f.setze(fall.v, !f.an(fall.v));
        malen();
        if (f.danach) f.danach();
      }, function(){
        f.liste.forEach(function(g){ f.setze(g.v, g.v === fall.v); });
        malen();
        if (f.danach) f.danach();
      });
      leiste.appendChild(k);
    });
    var hinweis = document.createElement('div');
    hinweis.className = 'pophint';
    hinweis.textContent = tx('Langes Drücken: nur dieser Fall. Ein Fall bleibt immer gewählt.', 'Long press: only this case. At least one case stays selected.');
    pop.appendChild(hinweis);
    malen();
    document.body.appendChild(pop);
    var r = anker.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var x = r.left + window.scrollX, y = r.bottom + window.scrollY + 6;
    x = Math.min(x, window.scrollX + document.documentElement.clientWidth - pw - 8);
    x = Math.max(x, window.scrollX + 8);
    if (r.bottom + ph + 10 > window.innerHeight && r.top - ph - 6 > 0) y = r.top + window.scrollY - ph - 6;
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([pop]).catch(function(){});
  }
  /** Polynom aus einer Eingabe: Summen, Produkte, Klammern, Potenzen mit
      natürlichem Exponenten (^, ** oder hochgestellt), Dezimalkomma, Brüche
      wie 1/2 x^2 und „f(x) =" davor. Rückgabe: Koeffizienten aufsteigend
      (höchstens Grad 12) oder null, wenn es kein Polynom ist. */
  function polyLesen(text, v){
    v = String(v || 'x').toLowerCase();
    var HOCH = '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079';
    var s = String(text == null ? '' : text).toLowerCase()
      .replace(/\s+/g, '').replace(/[\u00b7\u22c5\u2219\u00d7]/g, '*').replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/,/g, '.').replace(/\*\*/g, '^').replace(/[{]/g, '(').replace(/[}]/g, ')')
      .replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+/g, function(m){ return '^' + m.split('').map(function(c){ return HOCH.indexOf(c); }).join(''); });
    s = s.replace(/^[a-z][a-z0-9_]*\([a-z]\)=/, '').replace(/^y=/, '');
    if (!s) return null;
    var i = 0, MAX = 12;
    var mal = function(a, b){
      if (a.length + b.length - 2 > MAX) throw 0;
      var r = [], k;
      for (k = 0; k < a.length + b.length - 1; k++) r[k] = 0;
      for (k = 0; k < a.length; k++) for (var l = 0; l < b.length; l++) r[k + l] += a[k] * b[l];
      return r;
    };
    var plus = function(a, b, vz){
      var r = [];
      for (var k = 0; k < Math.max(a.length, b.length); k++) r[k] = (a[k] || 0) + vz * (b[k] || 0);
      return r;
    };
    var konstant = function(a){ for (var k = 1; k < a.length; k++) if (Math.abs(a[k]) > 1e-12) return false; return true; };
    var summe, faktor;
    var produkt = function(){
      var r = faktor();
      while (i < s.length){
        var c = s.charAt(i);
        if (c === '*'){ i++; r = mal(r, faktor()); }
        else if (c === '/'){
          i++;
          var d = faktor();
          if (!konstant(d) || Math.abs(d[0]) < 1e-12) throw 0;
          r = r.map(function(z){ return z / d[0]; });
        }
        else if (c === v || c === '(') r = mal(r, faktor());   /* 2x, x(x+1), (x-1)(x+2) */
        else break;
      }
      return r;
    };
    faktor = function(){
      var vz = 1;
      while (s.charAt(i) === '+' || s.charAt(i) === '-'){ if (s.charAt(i) === '-') vz = -vz; i++; }
      var b, c = s.charAt(i);
      if (c === '('){
        i++; b = summe();
        if (s.charAt(i) !== ')') throw 0;
        i++;
      } else if (c === v){ i++; b = [0, 1]; }
      else {
        var m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
        if (!m) throw 0;
        i += m[0].length; b = [parseFloat(m[0])];
        /* gleich dahinter eine Ziffer nach x o. Ä. gibt es nicht: x2 ist kein Polynom */
      }
      if (s.charAt(i) === '^'){
        i++;
        var e = /^(\(\d+\)|\d+)/.exec(s.slice(i));
        if (!e) throw 0;
        i += e[0].length;
        var n = parseInt(e[0].replace(/[()]/g, ''), 10);
        if (!(n >= 0) || n * Math.max(1, b.length - 1) > MAX) throw 0;
        var r = [1];
        for (var k = 0; k < n; k++) r = mal(r, b);
        b = r;
      }
      if (/[0-9.]/.test(s.charAt(i))) throw 0;
      return vz < 0 ? b.map(function(z){ return -z; }) : b;
    };
    summe = function(){
      var r = produkt();
      while (s.charAt(i) === '+' || s.charAt(i) === '-'){
        var vz = s.charAt(i) === '-' ? -1 : 1;
        i++;
        r = plus(r, produkt(), vz);
      }
      return r;
    };
    var P;
    try { P = summe(); } catch (e) { return null; }
    if (i !== s.length || !P || !P.every(isFinite)) return null;
    P = P.map(function(z){ var r = Math.round(z * 1e9) / 1e9; return Math.abs(r) < 1e-12 ? 0 : r; });
    while (P.length > 1 && P[P.length - 1] === 0) P.pop();
    return P;
  }
  /** Polynom (aufsteigend) als Text zum Bearbeiten: x^3-2x+0,5 */
  function polyText(P, v){
    v = v || 'x';
    var s = '';
    for (var k = P.length - 1; k >= 0; k--){
      var a = Math.round((P[k] || 0) * 1e6) / 1e6;
      if (a === 0) continue;
      var pot = k === 0 ? '' : (k === 1 ? v : v + '^' + k);
      var z = (k > 0 && Math.abs(Math.abs(a) - 1) < 1e-12) ? '' : dez(Math.abs(a), 6);
      s += (s === '' ? (a < 0 ? '-' : '') : (a < 0 ? '-' : '+')) + z + pot;
    }
    return s || '0';
  }
  /** übliche Spanne der Regler je Potenz: höhere Potenzen feiner */
  function koefBereich(k){
    return k <= 1 ? { min: -5, max: 5, step: 0.1 } : k === 2 ? { min: -3, max: 3, step: 0.1 }
         : k === 3 ? { min: -2, max: 2, step: 0.05 } : k === 4 ? { min: -1, max: 1, step: 0.05 }
         : k === 5 ? { min: -0.5, max: 0.5, step: 0.01 } : { min: -0.2, max: 0.2, step: 0.01 };
  }
  /** Schieberegler für die Koeffizienten eines Polynoms (aufsteigend), die
      höchste Potenz zuerst. opt: { P, grad (mindestens so viele Regler),
      name(k) → TeX, bereich(k) → {min, max, step}, onInput(P, k) }.
      Die Werte rasten auf die Schrittweite ein; liegt einer außerhalb der
      Spanne, wird sie erweitert. */
  function koefRegler(opt){
    var box = document.createElement('div');
    box.className = 'erk-koef';
    var P = (opt.P || [0]).slice(), n = Math.max(opt.grad || 0, P.length - 1), regs = [];
    while (P.length <= n) P.push(0);
    for (var k = n; k >= 0; k--){
      (function(k){
        var b = (opt.bereich || koefBereich)(k, n), st = b.step;
        var w = Math.round(Math.round(P[k] / st) * st * 1e6) / 1e6;
        P[k] = w;
        var stellen = st >= 1 ? 0 : st >= 0.1 ? 1 : 2;
        var r = regler({ name: opt.name ? opt.name(k) : 'a_{' + k + '}', min: Math.min(b.min, w), max: Math.max(b.max, w), step: st, wert: w, st: stellen,
          aria: (opt.aria ? opt.aria(k) : tx('Koeffizient von x hoch ', 'coefficient of x to the power ') + k),
          onInput: function(v){ P[k] = Math.round(v * 1e6) / 1e6; if (opt.onInput) opt.onInput(P.slice(), k); } });
        regs[k] = r;
        box.appendChild(r.row);
      })(k);
    }
    return { el: box, P: function(){ return P.slice(); },
             setze: function(k, v){ if (regs[k]){ P[k] = v; regs[k].setze(v); } } };
  }
  /** Eingabezeile für eine eigene Funktion oder Gleichung.
      opt: { vor (TeX vor dem Feld), wert, platz, hinweis (HTML), lesen(text) → Ergebnis
      oder { fehler: '…' }, onOk(ergebnis, text) } */
  function eingabe(opt){
    var w = document.createElement('div');
    w.className = 'erk-eigen';
    if (opt.hinweis){
      var h = document.createElement('div');
      h.className = 'mp-hinweis';
      h.innerHTML = opt.hinweis;
      w.appendChild(h);
    }
    var z = document.createElement('div');
    z.className = 'mp-zeile';
    if (opt.vor){
      var vor = document.createElement('span');
      vor.className = 'erk-eigen-vor';
      z.appendChild(vor);
      texSofort(vor, opt.vor);
    }
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('autocapitalize', 'off');
    inp.spellcheck = false;
    inp.value = opt.wert || '';
    if (opt.platz) inp.placeholder = opt.platz;
    inp.setAttribute('aria-label', opt.aria || tx('eigene Funktion', 'your own function'));
    z.appendChild(inp);
    var k = document.createElement('button');
    k.type = 'button';
    k.textContent = tx('übernehmen', 'use it');
    z.appendChild(k);
    w.appendChild(z);
    var m = document.createElement('div');
    m.className = 'meld';
    w.appendChild(m);
    var los = function(){
      var r = opt.lesen(inp.value);
      if (!r || r.fehler){
        m.className = 'meld err';
        m.textContent = (r && r.fehler) || tx('Das konnte ich nicht lesen.', 'I could not read that.');
        return;
      }
      m.className = 'meld'; m.textContent = '';
      opt.onOk(r, inp.value);
    };
    k.addEventListener('click', los);
    inp.addEventListener('keydown', function(ev){ if (ev.key === 'Enter'){ ev.preventDefault(); los(); } });
    return { el: w, feld: inp, meld: m };
  }
  var ICON = {
    play: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M5.2 3.1v9.8L13.2 8z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3.8" y="3.2" width="3" height="9.6" rx=".7" fill="currentColor"/><rect x="9.2" y="3.2" width="3" height="9.6" rx=".7" fill="currentColor"/></svg>'
  };
  function play(k, laeuft, name){
    if (!k) return;
    k.innerHTML = laeuft ? ICON.pause : ICON.play;
    k.classList.toggle('laeuft', !!laeuft);
    var t = laeuft ? tx('anhalten', 'pause') : tx(name + ' laufen lassen', 'let ' + name + ' run');
    k.title = t;
    k.setAttribute('aria-label', t);
  }
  /** Schieberegler mit Namen und Wert (als Formel), optional mit Start-Knopf.
      opt: { name (TeX), min, max, step, wert, st (Stellen), onInput(v), onChange(v), lauf: true } */
  function regler(opt){
    var row = document.createElement('div');
    row.className = 'erk-regler';
    var knopf = null, uhr = null;
    if (opt.lauf){
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'erk-play';
      play(knopf, false, opt.name);
      row.appendChild(knopf);
    }
    var wert = document.createElement('span');
    wert.className = 'erk-wert';
    row.appendChild(wert);
    var sl = document.createElement('input');
    sl.type = 'range'; sl.className = 'sl';
    sl.min = opt.min; sl.max = opt.max; sl.step = opt.step || 0.1; sl.value = opt.wert;
    sl.setAttribute('aria-label', opt.aria || opt.name);
    row.appendChild(sl);
    var zeigen = function(v){ texSofort(wert, opt.name + ' = ' + (opt.st != null ? texZahl(v, opt.st) : texZahl(v))); };
    var stop = function(){ if (uhr){ clearInterval(uhr); uhr = null; } play(knopf, false, opt.name); };
    sl.addEventListener('input', function(){ stop(); var v = parseFloat(sl.value); zeigen(v); if (opt.onInput) opt.onInput(v); });
    sl.addEventListener('change', function(){ var v = parseFloat(sl.value); if (opt.onChange) opt.onChange(v); });
    if (knopf) knopf.addEventListener('click', function(){
      if (uhr){ stop(); if (opt.onChange) opt.onChange(parseFloat(sl.value)); return; }
      var richtung = 1, st = parseFloat(sl.step) || 0.1, lo = parseFloat(sl.min), hi = parseFloat(sl.max);
      play(knopf, true, opt.name);
      uhr = setInterval(function(){
        if (!document.body.contains(sl)){ stop(); return; }
        var v = parseFloat(sl.value) + richtung * st;
        if (v > hi + 1e-9){ richtung = -1; v = hi - st; }
        if (v < lo - 1e-9){ richtung = 1; v = lo + st; }
        v = Math.round(v / st) * st;
        sl.value = v;
        zeigen(v);
        if (opt.onInput) opt.onInput(v);
      }, opt.takt || 90);
    });
    zeigen(parseFloat(opt.wert));
    return { row: row, sl: sl, stop: stop, setze: function(v){ sl.value = v; zeigen(v); } };
  }
  /** Schieberegler genau unter der x-Achse einer Zeichnung: Der Knopf steht
      immer senkrecht unter der eingestellten Stelle. Start-Knopf und Wert
      stehen darunter. opt wie bei regler, dazu view() - der Ausschnitt der
      Zeichnung - sowie breite (480) und rand (28) des Bildes. */
  var XDAUMEN = 18;                     /* Breite des Knopfs, siehe .erk-xsl in aufgaben.css */
  function xRegler(opt){
    var box = document.createElement('div');
    /* opt.klasse: Farbe passend zum Punkt, z. B. 'rot' */
    box.className = 'erk-xregler' + (opt.klasse ? ' ' + opt.klasse : '');
    var reihe = document.createElement('div');
    reihe.className = 'erk-xreihe';
    var sl = document.createElement('input');
    sl.type = 'range'; sl.className = 'erk-xsl';
    sl.min = opt.min; sl.max = opt.max; sl.step = opt.step || 0.1; sl.value = opt.wert;
    sl.setAttribute('aria-label', opt.aria || opt.name);
    reihe.appendChild(sl);
    box.appendChild(reihe);
    var unten = document.createElement('div');
    unten.className = 'erk-regler erk-xwert';
    var knopf = null, uhr = null;
    if (opt.lauf){
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'erk-play';
      play(knopf, false, opt.name);
      unten.appendChild(knopf);
    }
    var wert = document.createElement('span');
    wert.className = 'erk-wert';
    unten.appendChild(wert);
    box.appendChild(unten);
    var ausrichten = function(){
      var v = opt.view(), B = opt.breite || 480, M = (opt.rand != null) ? opt.rand : 28;
      var lo = parseFloat(sl.min), hi = parseFloat(sl.max);
      var pz = function(x){ return (M + (x - v[0]) / (v[1] - v[0]) * (B - 2 * M)) / B * 100; };
      var a = pz(lo), b = pz(hi);
      sl.style.left = 'calc(' + a.toFixed(4) + '% - ' + (XDAUMEN / 2) + 'px)';
      sl.style.width = 'calc(' + (b - a).toFixed(4) + '% + ' + XDAUMEN + 'px)';
    };
    var fuellen = function(){
      var lo = parseFloat(sl.min), hi = parseFloat(sl.max);
      sl.style.setProperty('--p', ((parseFloat(sl.value) - lo) / ((hi - lo) || 1) * 100).toFixed(3) + '%');
    };
    var zeigen = function(v){ texSofort(wert, opt.name + ' = ' + (opt.st != null ? texZahl(v, opt.st) : texZahl(v))); fuellen(); };
    var stop = function(){ if (uhr){ clearInterval(uhr); uhr = null; } play(knopf, false, opt.name); };
    sl.addEventListener('input', function(){ stop(); var v = parseFloat(sl.value); zeigen(v); if (opt.onInput) opt.onInput(v); });
    sl.addEventListener('change', function(){ var v = parseFloat(sl.value); if (opt.onChange) opt.onChange(v); });
    if (knopf) knopf.addEventListener('click', function(){
      if (uhr){ stop(); if (opt.onChange) opt.onChange(parseFloat(sl.value)); return; }
      var richtung = 1, st = parseFloat(sl.step) || 0.1;
      play(knopf, true, opt.name);
      uhr = setInterval(function(){
        if (!document.body.contains(sl)){ stop(); return; }
        var lo = parseFloat(sl.min), hi = parseFloat(sl.max);
        var v = parseFloat(sl.value) + richtung * st;
        if (v > hi + 1e-9){ richtung = -1; v = hi - st; }
        if (v < lo - 1e-9){ richtung = 1; v = lo + st; }
        v = Math.round(v / st) * st;
        sl.value = v;
        zeigen(v);
        if (opt.onInput) opt.onInput(v);
      }, opt.takt || 90);
    });
    ausrichten();
    zeigen(parseFloat(opt.wert));
    return { row: box, sl: sl, stop: stop,
      setze: function(v){ sl.value = v; zeigen(v); },
      /* neue Grenzen oder ein neuer Ausschnitt */
      ausrichten: function(lo, hi){ if (lo != null) sl.min = lo; if (hi != null) sl.max = hi; ausrichten(); fuellen(); } };
  }
  /** Erkundung | Training (| Eigene Aufgabe): Schalter zeigen und verdrahten.
      opt: { erk: bool, eigen: bool, onWechsel(erk), onEigen(an) } - der
      Schalter #mode-switch steht im HTML. Hat er einen dritten Knopf mit dem
      Wert „eigen", schaltet er auch die Eingabe der eigenen Aufgabe (onEigen).
      Zurück kommt eine Funktion, die den Schalter von außen umstellt
      ('erkundung', 'training', 'eigen' oder wie früher true/false). */
  var MODUS_JETZT = null;
  function modus(opt){
    var host = document.getElementById('mode-switch');
    if (!host) return;
    var block = host.closest('.seg-block');
    if (block) block.hidden = false;
    var mitEigen = !!host.querySelector('input[value="eigen"]');
    var setze = function(wert, still){
      if (wert === true) wert = 'erkundung';
      else if (wert !== 'erkundung' && wert !== 'eigen') wert = 'training';
      if (wert === 'eigen' && !mitEigen) wert = 'training';
      var vorher = MODUS_JETZT;
      MODUS_JETZT = wert;
      var erk = (wert === 'erkundung');
      Array.prototype.forEach.call(host.querySelectorAll('input'), function(r){ r.checked = (r.value === wert); });
      document.body.classList.toggle('erk-an', erk);
      document.body.classList.toggle('eigen-an', wert === 'eigen');
      var e = document.getElementById('erkBox'), t = document.getElementById('trainingBereich');
      if (e) e.hidden = !erk;
      if (t) t.hidden = erk;
      if (window.abGlider) setTimeout(function(){ window.abGlider(host); }, 0);
      if (still) return;
      if (opt.onWechsel && (vorher === 'erkundung') !== erk) opt.onWechsel(erk);
      if (opt.onEigen && (vorher === 'eigen') !== (wert === 'eigen')) opt.onEigen(wert === 'eigen');
    };
    Array.prototype.forEach.call(host.querySelectorAll('input'), function(r){
      r.addEventListener('change', function(){ if (r.checked) setze(r.value); });
    });
    var start = opt.erk ? 'erkundung' : ((opt.eigen && mitEigen) ? 'eigen' : 'training');
    setze(start, true);
    if (start === 'erkundung' && opt.onWechsel) opt.onWechsel(true);
    if (start === 'eigen' && opt.onEigen) opt.onEigen(true);
    return setze;
  }
  /** Stellung des Schalters: 'erkundung', 'training', 'eigen' (null ohne Schalter) */
  function modusJetzt(){ return MODUS_JETZT; }
  window.abErk = { tx: tx, dez: dez, texZahl: texZahl, gleich: gleich, polyTeX: polyTeX, pWert: pWert,
    texSofort: texSofort, texTeile: texTeile, plot: plot, ziehen: ziehen, bspWahl: bspWahl, play: play,
    regler: regler, xRegler: xRegler, modus: modus, modusJetzt: modusJetzt, esc: esc, polyLesen: polyLesen, polyText: polyText,
    koefRegler: koefRegler, koefBereich: koefBereich, eingabe: eingabe };
})();
