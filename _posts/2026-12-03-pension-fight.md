---
title: 'Pension Fighter: the clash of generations'
date: 2026-12-03
permalink: /posts/2026/12/pension-fight/
image: /images/pension-fight/kansi.jpg
largeimage: /images/pension-fight/kansi.jpg
summary: 'Blogi | Eläkekeskustelu siirtyy kehään. Nuori keikkatyöläinen tai startup-yrittäjä ottelee kolmea suurten ikäluokkien edustajaa vastaan mökkilaiturilta eläkeläisjärjestön kokoussaliin. Iskuina mökkiavaimia, vuokralaskuja ja hype-palloja.'
tags:
  - peli
  - eläkkeet
  - sukupolvet
---

Eläkekeskustelu käydään yleensä lehtien mielipidesivuilla ja työryhmissä. Tällä kertaa se käydään kehässä. Pension Fighter: the clash of generations on kahden ottelijan kamppailupeli, jossa nuori työssäkäyvä ottaa mittaa kolmesta suurten ikäluokkien edustajasta, yksi kerrallaan. Jokainen ottelu ratkeaa kahdella voitetulla erällä.

<div id="pensionfight" class="vmi-game pfight-game" markdown="0">
  <div class="vmi-board-wrap pfight-board-wrap">
    <canvas class="vmi-board pfight-board" tabindex="0" aria-label="Pelinäkymä: kaksi ottelijaa kehässä, terveyspalkit ja aika"></canvas>
    <p class="vmi-msg pfight-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <label for="pfight-hero">Taistelija</label>
    <select id="pfight-hero" class="pfight-hero">
      <option value="pekka">Pätkä-Pekka, keikkatyöläinen</option>
      <option value="sanna">Startup-Sanna, startup-yrittäjä</option>
    </select>
    <button type="button" class="fipo-btn fipo-start pfight-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Vastustaja</th><td class="pfight-opp">1/3 Mökki-Matti</td></tr>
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
    <p class="vmi-keys">Nuolet liikkuvat, ↑ hyppää ja ↓ kyykistää. A lyö, S potkaisee, D tekee erikoisliikkeen ja F superliikkeen, kun indeksimittari on täynnä. Torju pitämällä poispäin vastustajasta. P pitää tauon.</p>
  </div>
</div>

<script src="/assets/js/pensionfight.js" defer></script>

## Ottelijat

Valitse kahdesta nuoresta. Pätkä-Pekka on keikkatyöläinen, jolla on kolme työnantajaa ja nolla lomapäivää. Hänen erikoisliikkeensä on keikkalähetys, eli laatikko lentää vastustajaa kohti. Superliike on pätkätyöputki, jossa iskuja tulee nopeasti ja paljon, mutta yksikään ei kestä kauan.

Startup-Sanna on nopeampi mutta kestää vähän vähemmän. Hän heittää hype-palloja, ja superliike on exit-strategia, joka pyyhkäisee koko kentän poikki.

| Vastustaja | Erikoisliike | Superliike |
|---|---|---|
| Mökki-Matti, eläkeläinen, mökkilaiturilla | Mökkiavain | Löylykiulu: höyrypilvi vyöryy kohti |
| Asunto-Aila, sijoittaja, kattoterassilla | Vuokralasku | Neliöhintaraketti: hintakäyrä purkautuu lattiasta |
| Pääsihteeri Martti, eläkeläisjärjestön kokoussalissa | Lausuntokierros: kolme lausuntoa viuhkana | Rollaattorirynnäkkö |

Pääsihteeri Martti on tuttu [Eläkelinna 3D:stä](/posts/2026/12/elakelinna-3d/). Hän on yhä mutantti, iso ja hidas, ja hänellä on eniten kestoa. Kokoussalin seinällä lukee hänen tunnuslauseensa. Esityslistalla on neljä kohtaa, joista kolme käsittelee indeksiä.

## Vinkit

Superliike vaatii täyden indeksimittarin. Mittari täyttyy, kun osut ja kun sinuun osutaan, joten tappiollakin on puolensa. Jokaisella superliikkeellä on oma vastalääkkeensä. Rollaattorin yli voi hypätä, neliöhintaraketin alta ehtii siirtyä, ja höyrypilven voi torjua. Alapotku (↓ ja S) menee läpi pystytorjunnasta, joten matalaa iskua vastaan torjutaan kyykyssä.

Häviön jälkeen voi jatkaa samasta ottelusta, mutta pisteet puolittuvat. Se on pelin versio eläkkeiden taitetusta indeksistä.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Kukaan ei oikeasti ottele eläkkeistä, eikä kenenkään pitäisi. Suomen työeläkejärjestelmä on sopimus sukupolvien välillä: nykyiset työssäkäyvät maksavat nykyiset eläkkeet, ja suuret ikäluokat maksoivat aikanaan omien vanhempiensa eläkkeet. Jännite syntyy huoltosuhteesta, ei kenenkään pahuudesta. Pelin lopussa voittaja maksaa taas työeläkemaksunsa, kuten kaikki muutkin.

</div>

*Peli on tehty huumorimielessä. Se on oma pelinsä kamppailupelien perinteessä, eikä se kopioi mitään olemassa olevaa peliä. Kaikki hahmot ja järjestöt ovat keksittyjä eivätkä viittaa oikeisiin ihmisiin tai järjestöihin.*
