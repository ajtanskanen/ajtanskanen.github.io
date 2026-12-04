---
title: 'Pension Fighter: the clash of generations'
date: 2026-12-03
permalink: /posts/2026/12/pension-fight/
image: /images/pension-fight/kansi.jpg
largeimage: /images/pension-fight/kansi.jpg
summary: 'Blogi | Eläkekeskustelu siirtyy kehään. Valitse puolesi, nuoret tai suuret ikäluokat, ja ottele toisen sukupolven kolmea edustajaa vastaan. Iskuina mökkiavaimia, vuokralaskuja, hype-palloja ja opintolainoja.'
tags:
  - peli
  - eläkkeet
  - sukupolvet
---

Eläkekeskustelu käydään yleensä lehtien mielipidesivuilla ja työryhmissä. Tällä kertaa se käydään kehässä. Pension Fighter: the clash of generations on kahden ottelijan kamppailupeli. Valitse ensin puolesi, nuoret tai suuret ikäluokat, ja sitten taistelijasi. Sen jälkeen otat mittaa toisen sukupolven kolmesta edustajasta yksi kerrallaan. Jokainen ottelu ratkeaa kahdella voitetulla erällä.

**[Pelaa koko ruudulla →](/pelit/pension-fighter/)** Koko ruudun versio toimii myös puhelimessa, ja siinä on kosketusnapit.

<div id="pensionfight" class="vmi-game pfight-game" markdown="0">
  <div class="vmi-board-wrap pfight-board-wrap">
    <canvas class="vmi-board pfight-board" tabindex="0" aria-label="Pelinäkymä: kaksi ottelijaa kehässä, terveyspalkit ja aika"></canvas>
    <p class="vmi-msg pfight-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start pfight-start">Aloita</button>
    <button type="button" class="fipo-btn pfight-sound" aria-label="Ääni päälle tai pois" aria-pressed="true">🔊 Ääni</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Puoli</th><td class="pfight-side">–</td></tr>
        <tr><th scope="row">Taistelija</th><td class="pfight-hero">–</td></tr>
        <tr><th scope="row">Vastustaja</th><td class="pfight-opp">–</td></tr>
        <tr><th scope="row">Erät</th><td class="pfight-rounds">0–0</td></tr>
        <tr><th scope="row">Pisteet</th><td class="pfight-score">0</td></tr>
        <tr><th scope="row">Ennätys</th><td class="pfight-best">–</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="up" aria-label="Hyppää">↑</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Oikealle">→</button>
      <button type="button" class="fipo-btn pfight-atk" data-hold="punch" aria-label="Lyö">Lyö</button>
      <button type="button" class="fipo-btn" data-hold="down" aria-label="Kyykky">↓</button>
      <button type="button" class="fipo-btn pfight-atk" data-hold="kick" aria-label="Potkaise">Potku</button>
      <button type="button" class="fipo-btn pfight-special" data-hold="special" aria-label="Erikoisliike">Erikois</button>
      <button type="button" class="fipo-btn pfight-super" data-hold="super" aria-label="Superliike">Super</button>
    </div>
    <p class="vmi-keys">Valintaruudussa nuolet vaihtavat, ja Enter tai A vahvistaa. Ottelussa nuolet liikkuvat, ↑ hyppää ja ↓ kyykistää. A lyö, S potkaisee, D tekee erikoisliikkeen ja F superliikkeen, kun indeksimittari on täynnä. Torju pitämällä poispäin vastustajasta. P pitää tauon ja M vaihtaa äänen.</p>
  </div>
</div>

<script src="/assets/js/pensionfight.js" defer></script>

## Ottelijat

Puoli ja taistelija valitaan pelin alussa itse peliruudussa. Kumpikin puoli saa kolme ottelijaa, ja vastustajat tulevat toiselta puolelta.

| Nuoret | Erikoisliike | Superliike |
|---|---|---|
| Pätkä-Pekka, keikkatyöläinen, lähettien risteyksessä | Keikkalähetys: laatikko lentää kohti | Pätkätyöputki: iskuja tulee paljon, mutta yksikään ei kestä kauan |
| Startup-Sanna, startup-yrittäjä, startup-toimistossa | Hype-pallo | Exit-strategia: pyyhkäisee koko kentän poikki |
| Opiskelija-Onni, yliopisto-opiskelija, luentosalissa | Opintolaina | Gradupino: paperit nousevat lattiasta |

Pätkä-Pekalla on kolme työnantajaa ja nolla lomapäivää. Startup-Sanna on nopea mutta kestää vähän vähemmän. Opiskelija-Onni hyppää korkeimmalle, koska hän on tottunut kurottamaan kohti asuntomarkkinoita.

| Suuret ikäluokat | Erikoisliike | Superliike |
|---|---|---|
| Mökki-Matti, eläkeläinen, mökkilaiturilla | Mökkiavain | Löylykiulu: höyrypilvi vyöryy kohti |
| Asunto-Aila, sijoittaja, kattoterassilla | Vuokralasku | Neliöhintaraketti: hintakäyrä purkautuu lattiasta |
| Pääsihteeri Martti, sukupolvien sovittelija, eläkeläisjärjestön kokoussalissa | Sovintoesitys: kolme esitystä viuhkana | Talkoorynnäkkö rollaattorilla |

Pääsihteeri Martti on tuttu [Eläkelinna 3D:stä](/posts/2026/12/elakelinna-3d/), jossa hän oli jättikokoinen mutanttizombi. Jättityyny teki tehtävänsä: Martti heräsi uutena miehenä. Nyt hän on sukupolvien sovittelija, jolla on iso sydän, lukulasit otsalla ja pullapitko jokaisessa kokouksessa. Hän ottelee yhä tosissaan, mutta kehutkin tulevat tosissaan. Kokoussalin seinällä lukee "Sukupolvet yhdessä – kahvit kaikille!", ja esityslistalla on indeksin lisäksi nuorten asumiskulut ja sukupolvisopimus.

Suurten ikäluokkien puolella pelaat ansaitun eläkkeen puolesta, ja vastaan tulevat Onni, Sanna ja viimeisenä Pekka. Martti on hidas mutta kestävä ja kiittää vastustajaa jokaisesta hyvästä iskusta, joten hänellä pelatessa kannattaa odottaa ja iskeä kovaa.

## Ylinäyttelemistä

Peli ei säästele. Ennen jokaista ottelua tulee jaettu VS-ruutu salamoineen. Osumat pysäyttävät ajan hetkeksi, ja ilmaan lentävät sanat kuten "INDEKSI!" tai "VUOKRA!". Peräkkäiset osumat kasvattavat kombolaskuria, joka huipentuu tekstiin "HUOLTOSUHDE ROMAHTAA!". Superliike pysäyttää pelin hetkeksi, ja ottelijan kuva liukuu ruudun poikki. Tyrmäyksessä kamera zoomaa, aika hidastuu, ja ilmaan lentää seteleitä. Ottelijat myös huutelevat toisilleen kesken ottelun.

## Vinkit

Superliike vaatii täyden indeksimittarin. Mittari täyttyy, kun osut ja kun sinuun osutaan, joten tappiollakin on puolensa. Jokaisella superliikkeellä on oma vastalääkkeensä. Rollaattorin yli voi hypätä, neliöhintaraketin alta ehtii siirtyä, ja höyrypilven voi torjua. Alapotku (↓ ja S) menee läpi pystytorjunnasta, joten matalaa iskua vastaan torjutaan kyykyssä.

Häviön jälkeen voi jatkaa samasta ottelusta, mutta pisteet puolittuvat. Se on pelin versio eläkkeiden taitetusta indeksistä.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Kukaan ei oikeasti ottele eläkkeistä, eikä kenenkään pitäisi. Suomen työeläkejärjestelmä on sopimus sukupolvien välillä: nykyiset työssäkäyvät maksavat nykyiset eläkkeet, ja suuret ikäluokat maksoivat aikanaan omien vanhempiensa eläkkeet. Jännite syntyy huoltosuhteesta, ei kenenkään pahuudesta. Pelin lopussa voittaja maksaa taas työeläkemaksunsa, kuten kaikki muutkin.

</div>

*Peli on tehty huumorimielessä. Se on oma pelinsä kamppailupelien perinteessä, eikä se kopioi mitään olemassa olevaa peliä. Kaikki hahmot ja järjestöt ovat keksittyjä eivätkä viittaa oikeisiin ihmisiin tai järjestöihin.*
