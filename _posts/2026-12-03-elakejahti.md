---
title: 'Eläke-Pacman: nuori sukupolvi sokkelossa'
date: 2026-12-03
permalink: /posts/2026/12/elakejahti/
image: /images/elakejahti/kansi.jpg
largeimage: /images/elakejahti/kansi.jpg
summary: 'Blogi | Nuoren ikäluokan edustaja kerää sokkelosta omaisuutta ja eläketurvaa, ja suurten ikäluokkien haamut jahtaavat häntä. Eläkeuudistukset jäädyttävät haamut hetkeksi, ja jäätyneet haamut lähtevät talveksi Fuengirolaan. Joka tasolla eläkeikä nousee kahdella kuukaudella.'
tags:
  - peli
  - eläkkeet
  - sukupolvet
---

Nuoren ihmisen talous on kuin sokkelo. Pitäisi säästää asuntoon, maksaa opintolaina ja kerryttää eläkettä, ja samalla käytävillä liikkuu sukupolvi, joka ehti ensin. Tässä pelissä nuoren ikäluokan edustaja kerää sokkelosta kolikoita. Jokainen kolikko kasvattaa omaisuutta ja vähän myös eläketurvaa.

Sokkelossa liikkuu neljä suurten ikäluokkien haamua. Ne eivät ole pahoja, ne vain sattuvat olemaan joka paikassa. Punaiset §-leimat ovat eläkeuudistuksia. Kun nuori nappaa sellaisen, haamut jäätyvät hetkeksi, ja jäätyneen haamun voi lähettää talveksi Fuengirolaan.

<div id="elakejahti" class="vmi-game jahti-game" markdown="0">
  <div class="vmi-board-wrap jahti-board-wrap">
    <canvas class="vmi-board jahti-board" tabindex="0" aria-label="Pelinäkymä: sokkelo, jossa nuori kerää kolikoita ja neljä haamua jahtaa"></canvas>
    <p class="vmi-msg jahti-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start jahti-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Omaisuus</th><td class="jahti-score">0 €</td></tr>
        <tr><th scope="row">Eläketurva</th><td class="jahti-pension">0 €/kk</td></tr>
        <tr><th scope="row">Eläkeikä</th><td class="jahti-age">68 v 0 kk</td></tr>
        <tr><th scope="row">Elämät</th><td class="jahti-lives">–</td></tr>
        <tr><th scope="row">Ennätys</th><td class="jahti-best">–</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-dir="up" aria-label="Ylös">↑</button>
      <button type="button" class="fipo-btn" data-dir="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-dir="down" aria-label="Alas">↓</button>
      <button type="button" class="fipo-btn" data-dir="right" aria-label="Oikealle">→</button>
    </div>
    <table class="vmi-table vmi-legend">
      <caption>Haamut</caption>
      <thead><tr><th scope="col">Haamu</th><th scope="col">Tapa</th></tr></thead>
      <tbody>
        <tr><td><span class="vmi-swatch" style="background:#27ae60"></span>Mökki-Matti</td><td>Jahtaa suoraan</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#a569bd"></span>Asunto-Aila</td><td>Ehtii eteen</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#d4ac0d"></span>Indeksi-Ilmari</td><td>Lähestyy ja perääntyy</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#48c9b0"></span>Perintö-Pirjo</td><td>Arvaamaton</td></tr>
      </tbody>
    </table>
    <p class="vmi-keys">Nuolinäppäimet tai WASD ohjaavat. Kosketusnäytöllä voi pyyhkäistä pelikentällä.</p>
  </div>
</div>

<script src="/assets/js/elakejahti.js" defer></script>

## Mitä sokkelossa on

| Kohde | Mitä tekee |
|---|---|
| Kolikko | +10 € omaisuutta ja +2 €/kk eläketurvaa. Näitä on paljon, mutta yksi kerrallaan. |
| § Eläkeuudistus | Haamut jäätyvät hetkeksi. Uudistuksia ovat indeksijäädytys, eläkeuudistus, taitettu indeksi, eläkeputken poisto ja elinaikakerroin. |
| Jäätynyt haamu | Lähtee talveksi Fuengirolaan. Ensimmäisestä saa 200 €, ja seuraava on aina kaksi kertaa arvokkaampi. |
| Bonus keskellä | Kesätyöpaikka, ASP-tili, opintolainahyvitys, osakesäästötili ja lopulta ennakkoperintö. Kiitos mummo. |
| Ruotsinlaiva | Sokkelon sivuilla on tunneli, josta pääsee toiselle puolelle. Haamut kulkevat siellä hitaasti, koska ne käyvät taxfreessä. |

## Haamut

**Mökki-Matti** jahtaa suoraan. Kun hän saa sinut kiinni, hän kertoo, että hänen aikanaan asunnon sai kolmen kuukauden palkalla.

**Asunto-Aila** yrittää ehtiä eteen. Hän omistaa muutaman yksiön ja nostaa vuokraa indeksin mukaan, ei mitään henkilökohtaista.

**Indeksi-Ilmari** tulee lähelle ja perääntyy taas. Hän muistuttaa, että taitettu indeksi on jo leikkaus.

**Perintö-Pirjo** liikkuu arvaamattomasti. Hän kysyy aina, joko sait vakituisen työpaikan.

Välillä kaikki haamut lähtevät mökille, ja sokkelossa on hetken väljempää. Mökkikausi on kuitenkin lyhyt.

## Eläkeikä

Jokaisen tason jälkeen elinajanodote nousee, joten eläkeikä nousee kahdella kuukaudella. Tämä on pelin realistisin osa. Vuonna 1965 tai myöhemmin syntyneiden eläkeikä on sidottu elinajanodotteeseen, ja nuorimmilla se on jo lähempänä seitsemääkymmentä kuin kuuttakymmentäviittä.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Suuret ikäluokat eivät ole haamuja. He maksoivat aikanaan omien vanhempiensa eläkkeet, ja heidän maksuistaan on kertynyt myös eläkerahastoja, jotka maksavat osan nykyisistä eläkkeistä. Vuoden 2017 eläkeuudistus jakoi taakkaa myös vanhemmille ikäluokille. Eläkejärjestelmän todellinen haaste ei ole yksi sukupolvi vaan huoltosuhde: syntyvyys on matala, ja työikäisiä on yhä vähemmän eläkeläistä kohden.

</div>

*Peli on tehty huumorimielessä. Se on oma pelinsä sokkelojahtien perinteessä, eikä se kopioi mitään olemassa olevaa peliä. Haamut ja nuori ovat keksittyjä hahmoja, eikä kukaan heistä ole oikea ihminen.*
