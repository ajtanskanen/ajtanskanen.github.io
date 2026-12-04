---
title: 'Tuottavuusloikka'
date: 2026-12-03
permalink: /posts/2026/12/tuottavuusloikka/
image: /images/tuottavuusloikka/kansi.jpg
largeimage: /images/tuottavuusloikka/kansi.jpg
summary: 'Blogi | Suomessa on odotettu tuottavuusloikkaa vuosikymmeniä. Nyt sen voi tehdä itse: veronmaksaja hyppii puoluekilpikonnien, SY-sienten ja rahoitusvajeiden yli, ja pilven päältä VM pudottaa säästöpaketteja.'
tags:
  - peli
  - julkinen talous
  - tuottavuus
---

Suomessa on odotettu tuottavuusloikkaa ainakin kolme vaalikautta. Sitä on lupailtu rakenneuudistuksista, digitalisaatiosta, tekoälystä ja vientikysynnästä. Loikka on silti jäänyt tekemättä, joten päätin rakentaa sen itse.

Pelaat veronmaksajaa, joka matkaa salkku kädessä kohti eduskuntaa. Matkalla kerätään verotuloja, väistellään puolueita ja hypätään julkisen talouden aukkojen yli.

**[Pelaa koko ruudulla →](/pelit/tuottavuusloikka/)**

<div id="tuottavuusloikka" class="vmi-game loikka-game" markdown="0">
  <div class="vmi-board-wrap loikka-board-wrap">
    <canvas class="vmi-board loikka-board" tabindex="0" aria-label="Pelinäkymä: veronmaksaja hyppii kohti eduskuntaa"></canvas>
    <p class="vmi-msg loikka-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start loikka-start">Aloita</button>
    <button type="button" class="fipo-btn loikka-sound" aria-label="Ääni päälle tai pois" aria-pressed="true">🔊 Ääni</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Verotulot</th><td class="loikka-score">0 M€</td></tr>
        <tr><th scope="row">Henkiä</th><td class="loikka-lives">♥ ♥ ♥</td></tr>
        <tr><th scope="row">Ennätys</th><td class="loikka-best">0 M€</td></tr>
      </tbody>
    </table>
    <table class="vmi-table vmi-legend">
      <caption>Pisteet</caption>
      <thead><tr><th scope="col">Teko</th><th scope="col">Verotulot</th></tr></thead>
      <tbody>
        <tr><td>€-kolikko tai €-laatikko</td><td>10 M€</td></tr>
        <tr><td>SY-sieni litistetty</td><td>20 M€</td></tr>
        <tr><td>Puolue kuoreensa</td><td>30 M€</td></tr>
        <tr><td>Kuori kaataa toisen</td><td>50 M€</td></tr>
        <tr><td>VM:n pilvi hajotettu</td><td>500 M€</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="jump" aria-label="Hyppää">Hyppy</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Oikealle">→</button>
    </div>
    <p class="vmi-keys">Nuolet tai A/D liikuttavat, välilyönti, W tai nuoli ylös hyppää. Pidä hyppyä pohjassa, niin loikka on pidempi. P pitää tauon ja M vaihtaa äänen.</p>
  </div>
</div>

<script src="/assets/js/tuottavuusloikka.js" defer></script>

## Hahmot

**Veronmaksaja** on pelin sankari. Hänellä on salkku, solmio ja rajallinen määrä kärsivällisyyttä eli kolme henkeä.

**Puoluekilpikonnat** kävelevät edestakaisin omalla tontillaan ja kääntyvät ympäri heti, kun reuna tulee vastaan. Kuoressa lukee puolueen lyhenne: KOK, SDP, PS, KESK, VIHR, VAS, RKP, KD ja LIIK. Kun puoluetta painaa ylhäältä, se vetäytyy kuoreensa. Kuoren voi potkaista liikkeelle, ja silloin se kaataa kaiken edestään, myös muut puolueet. Ilmiö tunnetaan hallitusneuvotteluista.

**SY-sienet** nousevat maasta jokaisen uudistuksen jälkeen. Ne litistyvät helposti, mutta lausunto aiheesta julkaistaan silti seuraavana päivänä.

**Ponnahduslauta** on ainoa tunnettu tapa saada aikaan loikka. Sen avulla veronmaksaja nousee hetkeksi pilviin asti. Talouspolitiikassa samaa virkaa ovat toimittaneet milloin rakenneuudistukset, milloin vientikysyntä, mutta yleensä ne ovat olleet tilapäisiä.

**VM pilven päällä** seuraa veronmaksajaa ylhäältä ja pudottaa säästöpaketteja eli saksia. Sitä ei tavoita tavallisella hypyllä. Ponnahduslaudalta sen pilveen pääsee kuitenkin hyppäämään, ja silloin kartoitus siirtyy ensi kehysriiheen.

**€-laatikoista** irtoaa verotuloja vain lyömällä päätä seinään. Tämä on realistisin osa peliä.

**Rahoitusvajeet** ovat maassa olevia aukkoja. Niihin putoaminen maksaa hengen.

**Lisätalousarvio** on välietappi puolessa välissä. Jos henki lähtee sen jälkeen, peli jatkuu siitä.

**Eduskunta** odottaa radan lopussa. Kun pääset ovesta sisään, budjetti on hyväksytty ja jäljellä olevista hengistä saa vielä 100 miljoonaa kustakin.

<div class="vm-note" markdown="1">

**Huomautus tasapuolisuudesta ja VM:stä**

Kaikki puolueet ovat pelissä samannäköisiä kilpikonnia, ja jokainen vetäytyy kuoreensa samalla tavalla. Mikään puolue ei ole muita parempi tai huonompi kilpikonna.

VM on pelissä pilven päällä, koska sieltä näkee koko julkisen talouden kerralla. Oikeasti VM:n tehtävä on huolehtia siitä, että rahaa on hyvinvointivaltion rahoittamiseen myös huomenna. Sakset ovat vain pelissä.

</div>

## Pelaa X:ssä

Pelistä on myös erillinen [kokoruudun versio](/pelit/tuottavuusloikka/), joka on tehty jaettavaksi X:ssä. Kun linkin jakaa, X voi näyttää pelin suoraan syötteessä, ja sitä voi pelata puhelimella kosketusnapeilla.

*Peli on tehty huumorimielessä. Mahdolliset yhtäläisyydet todellisiin hallitusneuvotteluihin ovat tahattomia mutta väistämättömiä.*
