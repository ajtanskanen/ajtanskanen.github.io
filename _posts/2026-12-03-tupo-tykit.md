---
title: 'TUPO-tykit: työmarkkinoiden kaksintaistelu'
date: 2026-12-03
permalink: /posts/2026/12/tupo-tykit/
image: /images/tupo-tykit/kansi.jpg
largeimage: /images/tupo-tykit/kansi.jpg
summary: 'Blogi | Palkansaajat ja työnantajat ampuvat vuorotellen toisiaan kukkulan yli. Aseina ovat lakko, työsulku, yt-neuvottelut ja paikallinen sopiminen, ja suhdanteet puhaltavat milloin minnekin. Kahdenkymmenen laukauksen jälkeen paikalle saapuu valtakunnansovittelija.'
tags:
  - peli
  - työmarkkinat
  - palkat
---

Suomalaisessa työmarkkinapolitiikassa on aina ollut kaksi puolta, ja ne ovat yleensä eri mieltä. Joskus erimielisyys ratkaistaan neuvottelemalla, joskus lakolla tai työsululla. Tässä pelissä se ratkaistaan tykeillä.

Palkansaajat ovat vasemmalla ja työnantajat oikealla. Välissä on kukkula, jonka yli ei ammuta suoraan. Pelaaja säätää tykin kulman ja voiman, valitsee aseen ja laukaisee. Suhdanne puhaltaa joka vuorolla eri suuntaan, joten sama tähtäys ei toimi kahta kertaa.

<div id="tupo-tykit" class="vmi-game tupo-game" markdown="0">
  <div class="vmi-board-wrap tupo-board-wrap">
    <canvas class="vmi-board tupo-board" tabindex="0" aria-label="Pelinäkymä: palkansaajien ja työnantajien tykit kukkulan eri puolilla"></canvas>
    <p class="vmi-msg tupo-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <label for="tupo-mode">Pelaat</label>
    <select id="tupo-mode" class="tupo-mode">
      <option value="p">Palkansaajia (vastassa tietokone)</option>
      <option value="t">Työnantajia (vastassa tietokone)</option>
      <option value="2">Kaksinpeli samalla koneella</option>
    </select>
    <button type="button" class="fipo-btn fipo-start tupo-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Vuorossa</th><td class="tupo-turn">–</td></tr>
        <tr><th scope="row">Kulma</th><td class="tupo-angle">–</td></tr>
        <tr><th scope="row">Voima</th><td class="tupo-power">–</td></tr>
        <tr><th scope="row">Suhdanne</th><td class="tupo-wind">–</td></tr>
      </tbody>
    </table>
    <label for="tupo-weapon">Ase</label>
    <select id="tupo-weapon" class="tupo-weapon" disabled></select>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Kulma ylös vasemmalle">↶ Kulma</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Kulma oikealle">Kulma ↷</button>
      <button type="button" class="fipo-btn" data-hold="down" aria-label="Voima pienemmäksi">− Voima</button>
      <button type="button" class="fipo-btn" data-hold="up" aria-label="Voima suuremmaksi">Voima +</button>
    </div>
    <button type="button" class="fipo-btn tupo-fire" disabled>Laukaise</button>
    <p class="vmi-keys">Sivunuolet kääntävät tykkiä, ylös ja alas säätävät voimaa, välilyönti laukaisee. Numerot 1–3 vaihtavat asetta.</p>
  </div>
</div>

<script src="/assets/js/tupo-tykit.js" defer></script>

## Aseet

Kummallakin puolella on kolme asetta. Ne ovat tasavahvoja, koska työmarkkinoilla kumpikaan osapuoli ei myönnä olevansa vahvempi.

| Palkansaajat | Työnantajat | Mitä tekee |
|---|---|---|
| Palkkavaatimus | Yt-neuvottelut | Perusammus. Näitä riittää joka kierrokselle. |
| Lakko | Työsulku | Iso räjähdys, mutta kassa riittää vain kahteen. |
| Ylityökielto | Paikallinen sopiminen | Hajoaa lakipisteessä neljäksi pienemmäksi. Vaikutus leviää laajalle mutta ohuesti. |

**Palkkavaatimus** ja **yt-neuvottelut** ovat arkea. Ne lentävät kukkulan yli joka kierroksella, ja yleensä ne osuvat jonnekin lähelle.

**Lakko** ja **työsulku** ovat raskasta kalustoa. Ne tekevät maastoon ison kuopan, ja kuoppa jää. Jos oma tykki on liian lähellä, siihen sattuu itseensäkin.

**Ylityökielto** ja **paikallinen sopiminen** ovat hajautettuja aseita. Kumpikin näyttää aluksi pieneltä, mutta leviää ilmassa monelle työpaikalle.

## Suhdanne

Suhdanne on pelin tuuli. Myötätuulessa vaatimukset kantavat pitkälle, vastatuulessa ne jäävät lyhyiksi. Kumpikaan osapuoli ei voi vaikuttaa siihen, vaikka molemmat väittävät, että toinen voisi.

## Valtakunnansovittelija

Jos kumpikaan ei ole kaatunut kahdenkymmenen laukauksen jälkeen, valtakunnansovittelija puuttuu peliin. Sovintoehdotus on 3,1 prosenttia kahdessa erässä. Se on aina 3,1 prosenttia kahdessa erässä.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Peli on kaksintaistelu, mutta oikeilla työmarkkinoilla kumpikaan osapuoli ei pärjää ilman toista. Ilman työnantajia ei ole palkkoja, eikä ilman palkansaajia ole tuotantoa. Siksi neuvotteleminen on yleensä parempi ase kuin tykki.

</div>

*Peli on tehty huumorimielessä, eikä se ota kantaa kummankaan osapuolen puolesta. Tykit ovat tasavahvat, ja tietokone ampuu molemmilla puolilla yhtä huonosti alussa ja yhtä hyvin lopussa.*
