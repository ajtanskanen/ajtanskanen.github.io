---
title: 'Eläkelinna: nuori etsii eläkeaarrettaan'
date: 2026-12-03
permalink: /posts/2026/12/elakelinna/
image: /images/elakelinna/kansi.jpg
largeimage: /images/elakelinna/kansi.jpg
summary: 'Blogi | Nuori eläkkeen kartuttaja hiipii linnan läpi etsimään eläkeaarrettaan. Käytävillä laahustavat suurten ikäluokkien zombit, jotka haluavat hänen rahansa nykyisten eläkkeiden maksuun. Puolustukseksi on väriläiskäase.'
tags:
  - peli
  - eläkkeet
  - sukupolvet
---

Jossain vanhan linnan perällä on arkku, johon nuoren ihmisen eläke on talletettu. Sinne pitäisi päästä ja tuoda arkku ulos ennen kuin säästöt loppuvat. Matkaa vaikeuttaa se, että linnan käytävillä laahustaa suurten ikäluokkien zombeja. Ne mumisevat indeksistä ja huoltosuhteesta, ja niillä on tarkka käsitys siitä, mihin nuoren rahat kuuluu käyttää: tämän päivän eläkkeisiin.

Nuoren aseena on **väriläiskäase**. Kun maalikuula osuu, zombi istahtaa maalin peittämänä odottamaan kuivumista, ja sillä välin voi livahtaa ohi. Kuivuttuaan zombi nousee ja jatkaa laahustamista, koska zombit eivät koskaan jää eläkkeelle. Maalatun zombin taskuista voi löytää lisää kuulia tai rahaa.

<div id="elakelinna" class="vmi-game linna-game" markdown="0">
  <div class="vmi-board-wrap linna-board-wrap">
    <canvas class="vmi-board linna-board" tabindex="0" aria-label="Pelinäkymä: linnan huone ylhäältä, nuori pelaaja ja laahustavat zombit"></canvas>
    <p class="vmi-msg linna-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start linna-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Säästöt</th><td class="linna-money">1 000 €</td></tr>
        <tr><th scope="row">Maalikuulat</th><td class="linna-forms">30</td></tr>
        <tr><th scope="row">Kulkuluvat</th><td class="linna-keys-count">0</td></tr>
        <tr><th scope="row">Eläkeaarre</th><td class="linna-treasure">Ei vielä</td></tr>
        <tr><th scope="row">Huone</th><td class="linna-room">Eteinen</td></tr>
        <tr><th scope="row">Ennätys</th><td class="linna-best">–</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="up" aria-label="Ylös">↑</button>
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="fire" aria-label="Ammu väriläiskä">●</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Oikealle">→</button>
      <button type="button" class="fipo-btn" data-hold="down" aria-label="Alas">↓</button>
    </div>
    <table class="vmi-table vmi-legend">
      <caption>Zombit</caption>
      <thead><tr><th scope="col">Zombi</th><th scope="col">Tapa</th></tr></thead>
      <tbody>
        <tr><td><span class="vmi-swatch" style="background:#8e6f4e"></span>Eläkeläinen</td><td>Laahustaa, perii 40 €</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#2e86c1"></span>Golfaaja</td><td>Nopea, perii 60 €</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#5b2c6f"></span>Sijoittaja</td><td>Lähettää laskuja</td></tr>
      </tbody>
    </table>
    <p class="vmi-keys">Nuolet tai WASD liikuttavat, välilyönti ampuu katsesuuntaan. Pohjassa pitäminen ampuu sarjaa. P pitää tauon.</p>
  </div>
</div>

<script src="/assets/js/elakelinna.js" defer></script>

## Linna

Linnassa on yhdeksän huonetta. Peli alkaa eteisestä vasemmasta alakulmasta, ja eläkeaarre on aarrekammiossa oikeassa yläkulmassa. Aarrekammion ovi on lukossa, ja sen avaamiseen tarvitaan kulkulupa. Kulkulupa on luonnollisesti kirjastossa, koska kukaan ei käy siellä.

| Huone | Mitä siellä on |
|---|---|
| Eteinen | Uloskäynti. Sen läpi pääsee vasta, kun aarre on mukana. |
| Kahvihuone | Kaksi eläkeläiszombia ja vähän pikkurahaa. |
| Golfsimulaattori | Golfaajazombi liikkuu nopeasti ja perii enemmän. |
| Suuri sali | Kaikkia zombityyppejä. |
| Kassaholvi | Ovi aarrekammioon. |
| Kirjasto | Kulkulupa. |
| Aarrekammio | Eläkeaarre. |

## Zombit

**Eläkeläiszombi** laahustaa käytävillä kädet ojossa. Kun se huomaa nuoren, se mumisee jotain maksuista ja perii 40 euroa jokaisesta kohtaamisesta.

**Golfaajazombi** liikkuu nopeasti, koska sillä on kiire seuraavalle reiälle vielä kuolemankin jälkeen. Se perii 60 euroa. Maali kuivuu siitä muita nopeammin, koska golfvaatteet on tehty tekniikkakankaasta.

**Sijoittajazombi** ei juokse kenenkään perässä. Se pysyy etäällä ja lähettää laskuja, joista jokainen maksaa 70 euroa. Laskun aiheena voi olla esimerkiksi työeläkemaksu tai indeksikorotuksen rahoitusosuus.

Jokaisella zombilla on näkökeila. Keltainen keila tarkoittaa, että zombi vaeltelee. Punainen tarkoittaa, että se on nähnyt sinut. Jos pääset näköpiiristä ja pysyt piilossa pari sekuntia, zombi unohtaa koko asian.

Väriläiskät jäävät lattiaan ja seiniin. Linnan siivouskustannukset rahoitetaan tietenkin tulevilla eläkemaksuilla.

## Aarre

Kun eläkeaarre on vihdoin käsissä, arkusta paljastuu eläkeote. Sen mukaan eläkkeen maksu alkaa vuonna 2072. Aarre on silti tuotava ulos, koska muuten sekin menee nykyeläkkeisiin.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Peli liioittelee tahallaan. Suomen työeläkejärjestelmä on osittain rahastoiva: osa nykyisistä maksuista menee rahastoihin tulevia eläkkeitä varten, ja osa maksaa nykyisiä eläkkeitä. Myös suuret ikäluokat maksoivat aikanaan omien vanhempiensa eläkkeet. Sukupolvien välinen kysymys on todellinen, mutta sen ytimessä on huoltosuhde eikä kenenkään ahneus. Eikä kukaan ole zombi.

</div>

*Peli on tehty huumorimielessä. Se on oma pelinsä ylhäältä kuvattujen hiippailu- ja ammuskelupelien perinteessä, eikä se kopioi mitään olemassa olevaa peliä. Zombit ja nuori ovat keksittyjä hahmoja, eikä pelissä vuoda muuta kuin maalia.*
