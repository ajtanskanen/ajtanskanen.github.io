---
title: 'VM invaders'
date: 2026-12-01
permalink: /posts/2026/12/vm-invaders/
image: /images/vm-invaders/kansi.jpg
largeimage: /images/vm-invaders/kansi.jpg
summary: 'Blogi | Valtiovarainministeriön meno- ja rakennekartoitus marssii kohti hyvinvointivaltiota, ja välissä on vain muutama rahasäkki. Peli on tietenkin vitsi: oikeasti VM suojelee hyvinvointivaltion rahoitusmahdollisuuksia.'
tags:
  - finanssipolitiikka
  - julkinen talous
  - peli
---

Joka hallituskaudella se tapahtuu jossain vaiheessa. Valtiovarainministeriön kerroksista nousee rivi kerrallaan kartoituksia, jotka laskeutuvat hitaasti mutta varmasti kohti hyvinvointivaltiota. Ensin tulee menokartoitus, sitten rakennekartoitus ja niiden perässä juustohöylä, säästölista ja tuottavuusloikka. Jokaisen kyljessä lukee VM.

Hyvinvointivaltion puolustajalla on käytössään vain yksi tykki ja muutama rahasäkki. Säkit kuluvat jokaisesta osumasta, eivätkä ne täyty itsestään.

<div id="vm-invaders" class="vmi-game" markdown="0">
  <div class="vmi-board-wrap">
    <canvas class="vmi-board" tabindex="0" aria-label="Pelilauta"></canvas>
    <p class="vmi-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start vmi-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Torjuttu</th><td class="vmi-score">0 M€</td></tr>
        <tr><th scope="row">Aalto</th><td class="vmi-wave">1</td></tr>
        <tr><th scope="row">Henkiä</th><td class="vmi-lives">♥ ♥ ♥</td></tr>
        <tr><th scope="row">Ennätys</th><td class="vmi-best">0 M€</td></tr>
      </tbody>
    </table>
    <table class="vmi-table vmi-legend">
      <caption>Örkkirivit ylhäältä alas</caption>
      <thead><tr><th scope="col">Örkki</th><th scope="col">Torjunta</th></tr></thead>
      <tbody>
        <tr><td><span class="vmi-swatch" style="background:#6f9e3a"></span>Rakennekartoitus</td><td>30 M€</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#7cae45"></span>Menokartoitus</td><td>20 M€</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#89bd50"></span>Juustohöylä</td><td>20 M€</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#97c95c"></span>Säästölista</td><td>10 M€</td></tr>
        <tr><td><span class="vmi-swatch" style="background:#a5d46a"></span>Tuottavuusloikka</td><td>10 M€</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="fire" aria-label="Ammu">●</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Oikealle">→</button>
    </div>
    <p class="vmi-keys">Nuolet tai A/D liikuttavat, välilyönti ampuu, P pitää tauon. Puhelimella käytä nappeja.</p>
  </div>
</div>

<script src="/assets/js/vm-invaders.js" defer></script>

## Mitä tässä oikein kartoitetaan?

**Menokartoitus** on asiakirja, jossa virkamiehet käyvät läpi julkiset menot ja kertovat, mistä voisi säästää, jos joku haluaisi. Kukaan ei halua, mutta joku joutuu. Pelissä menokartoitus marssii toisessa rivissä ja on arvokas saalis.

**Rakennekartoitus** on menokartoituksen isoveli. Se ei tyydy kysymään, paljonko jokin maksaa, vaan kysyy, pitäisikö koko asiaa tehdä tällä tavalla. Siksi se marssii ylimpänä ja on 30 miljoonan euron arvoinen.

**Juustohöylä** on vanha tuttu: kaikesta vähän. Kukaan ei huomaa mitään, kunnes kaikki huomaavat.

**Säästölista** on kartoitusten konkreettinen tuote. Siinä on enemmän vaihtoehtoja kuin kukaan aikoo toteuttaa, jotta poliitikoilla on varaa valita. Siksi örkkien pudottamat pommit ovat pelissä saksia.

**Tuottavuusloikka** on alin rivi, koska se on lähimpänä maata. Tai ainakin sen pitäisi olla. Loikkaa odotetaan joka vaalikausi.

**Rahasäkit** ovat hyvinvointivaltion viimeinen puolustuslinja. Ne ovat verotuloja, ja ne kuluvat sitä nopeammin, mitä enemmän niihin osuu. Huomaa, että örkit tallaavat säkkejä myös omalla painollaan, jos niiden annetaan tulla liian lähelle.

<div class="vm-note" markdown="1">

**Vakavasti puhuen: VM on oikeasti hyvinvointivaltion puolella.**

Tämä peli on vitsi. Todellisuudessa valtiovarainministeriö suojelee hyvinvointivaltion rahoitusmahdollisuuksia, ei uhkaa niitä. Meno- ja rakennekartoitusten tarkoitus on tuoda päättäjille tietoa ja vaihtoehtoja, jotta julkinen talous pysyy kestävällä pohjalla. Kartoitukset eivät itse leikkaa mitään. Päätökset tekevät hallitus ja eduskunta.

Kestävä julkinen talous on hyvinvointivaltion edellytys. Jos velka kasvaa hallitsemattomasti, yhä suurempi osa verotuloista menee korkoihin eikä palveluihin, ja seuraavan kriisin tullen liikkumavaraa ei enää ole. Silloin leikkaukset tehdään pakon edessä ja huonoimmalla mahdollisella hetkellä. VM:n virkamiesten työ on varmistaa, että rahasäkeissä on jotain myös huomenna.

Pelissä örkit ovat VM. Oikeassa elämässä VM vartioi rahasäkkejä.

</div>

*Peli on tehty huumorimielessä, eikä sen tarkoitus ole vähätellä virkamiesten työtä. Ehkä hiukan kiusoitella.*
