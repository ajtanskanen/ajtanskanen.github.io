---
title: 'Eläkelinna 3D: zombit tulevat silmille'
date: 2026-12-03
permalink: /posts/2026/12/elakelinna-3d/
image: /images/elakelinna-3d/kansi.jpg
largeimage: /images/elakelinna-3d/kansi.jpg
summary: 'Blogi | Eläkelinna kolmiulotteisena. Nuori eläkkeen kartuttaja kulkee linnan käytäviä väriläiskäase kädessä, ja suurten ikäluokkien zombit laahustavat suoraan kohti. Maaliläiskät jäävät seiniin, ja eläkeaarre odottaa aarrekammiossa.'
tags:
  - peli
  - eläkkeet
  - sukupolvet
---

[Eläkelinna](/posts/2026/12/elakelinna/) sai jatko-osan, ja tällä kertaa linnaa katsotaan nuoren omin silmin. Käytävät ovat samat, samoin zombit, aarre ja väriläiskäase. Ero on siinä, että nyt suurten ikäluokkien zombi ei näy ylhäältä pienenä pisteenä. Se laahustaa suoraan kohti kädet ojossa ja mumisee indeksistä.

Peli on piirretty säteenheittotekniikalla. Se on sama vanha temppu, jolla 1990-luvun alun 3D-pelit saivat tavallisen tietokoneen näyttämään käytäviä: jokaista kuvan pystyriviä kohti lähetetään säde, ja seinä piirretään sitä korkeammaksi, mitä lähempänä se on. Grafiikka on tehty itse, ja jokaisella huoneella on omat seinänsä. Kirjastossa on kirjahyllyt, kassaholvissa teräslevyt ja aarrekammiossa kultatiilet.

<div id="elakelinna3d" class="vmi-game linna3d-game" markdown="0">
  <div class="vmi-board-wrap linna3d-board-wrap">
    <canvas class="vmi-board linna3d-board" tabindex="0" aria-label="Pelinäkymä: linnan käytävä ensimmäisen persoonan näkökulmasta, väriläiskäase ja zombit"></canvas>
    <p class="vmi-msg linna3d-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start linna3d-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Säästöt</th><td class="linna3d-money">1 000 €</td></tr>
        <tr><th scope="row">Maalikuulat</th><td class="linna3d-balls">40</td></tr>
        <tr><th scope="row">Tyynyt</th><td class="linna3d-pillows">0</td></tr>
        <tr><th scope="row">Tyynyhaulikko</th><td class="linna3d-gun">Ei vielä</td></tr>
        <tr><th scope="row">Salainen sopimus</th><td class="linna3d-deal">Ei vielä</td></tr>
        <tr><th scope="row">Kulkuluvat</th><td class="linna3d-pass">0</td></tr>
        <tr><th scope="row">Eläkeaarre</th><td class="linna3d-treasure">Ei vielä</td></tr>
        <tr><th scope="row">Huone</th><td class="linna3d-room">Eteinen</td></tr>
        <tr><th scope="row">Ennätys</th><td class="linna3d-best">–</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Käänny vasemmalle">↶</button>
      <button type="button" class="fipo-btn" data-hold="up" aria-label="Eteenpäin">↑</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Käänny oikealle">↷</button>
      <button type="button" class="fipo-btn" data-hold="strafeL" aria-label="Sivuaskel vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="down" aria-label="Taaksepäin">↓</button>
      <button type="button" class="fipo-btn" data-hold="strafeR" aria-label="Sivuaskel oikealle">→</button>
      <button type="button" class="fipo-btn linna3d-fire" data-hold="fire" aria-label="Ammu">● Ammu</button>
      <button type="button" class="fipo-btn linna3d-swap" aria-label="Vaihda ase">⇄ Ase</button>
    </div>
    <p class="vmi-keys">Nuolet liikkuvat ja kääntävät, A ja D ottavat sivuaskeleen. Välilyönti ampuu, ja X vaihtaa aseen (myös 1 ja 2). Klikkaa näkymää, niin voit kääntyä hiirellä ja ampua klikkaamalla. Esc vapauttaa hiiren, P pitää tauon.</p>
  </div>
</div>

<script src="/assets/js/elakelinna3d.js" defer></script>

## Mitä on uutta

Tehtävä on sama kuin kaksiulotteisessa versiossa. Eläkeaarre on aarrekammiossa linnan oikeassa yläkulmassa. Aarrekammion ovi aukeaa kirjaston arkusta löytyvällä kulkuluvalla, ja aarre pitää tuoda ulos eteisen ovesta. Oikeassa alakulmassa oleva kartta näyttää, missä huoneessa olet ja mihin suuntaan katsot.

3D:ssä zombien näkee vasta, kun ne tulevat kulman takaa. Huutomerkki zombin yllä tarkoittaa, että se on huomannut sinut. Maaliläiskät jäävät seiniin, joten niistä näkee, missä on jo käyty. Ne toimivat myös Hannun ja Kertun murusina, jos linnassa eksyy.

| Zombi | Tapa |
|---|---|
| Eläkeläiszombi | Laahustaa ja perii 40 euroa kohtaamisesta. |
| Golfaajazombi | Nopea, tunnistaa lippalakista. Maali kuivuu siitä muita nopeammin. |
| Sijoittajazombi | Pysyy etäällä ja lähettää 70 euron laskuja. Laskut lentävät kohti, joten väistä. |

Kun maalikuula osuu, zombi istahtaa lattialle odottamaan, että maali kuivuu. Istuvan zombin taskuista voi löytää kuulia tai rahaa. Jokainen uusi osuma pidentää kuivumisaikaa sekunnilla.

## I ❤️ eläke -tyynyt

Linnan lattioilla lojuu Telan "I ❤️ eläke" -tyynyjä. Ne ovat pelin tehokkain ase, vaikka eivät näytä siltä. Kun tyynyn ottaa mukaan ja kävelee zombia kohti, zombi ei peri rahaa vaan saa tyynyn. Se halaa tyynyä, istahtaa ja nukahtaa 25 sekunniksi. Unissaan se mutisee jotain indeksistä ja mökistä.

Tyynyjä on linnassa kuusi, eli yksi lähes joka huoneessa. Niitä kannattaa säästää sijoittajille ja golfaajille, koska maali kuivuu niistä nopeimmin. Tyyny ei kuivu koskaan.

Opetus on se, että sukupolvien välinen sopu ei synny maalikuulilla vaan pehmeillä arvoilla.

Eteisen eteläseinä on Telan mediaseinä. Siinä lukee isolla "I ❤️ eläke", jotta kukaan ei unohda, mistä tässä on kyse.

## Tyynyhaulikko

Suuren salin lattialta löytyy tyynyhaulikko. Se ampuu jokaisella laukauksella viuhkan I ❤️ eläke -tyynyjä, ja jokainen osuma nukuttaa zombin saman tien. Panoksia on kahdeksan, joten haulikkoa kannattaa säästää pahimpiin paikkoihin. X vaihtaa väriläiskäaseen ja haulikon välillä.

## Boss-taso: pääsihteeri

Aarrekammiossa odottaa Pääsihteeri Martti, eläkeläisjärjestön jättikokoinen mutanttizombipääsihteeri. Hänellä on kolme silmää, rollaattori täynnä lausuntoja ja mielenosoituskyltti, jossa lukee "Aktiiviväestön ahneudelle on tehtävä loppu!". Aarretta ei saa, ennen kuin pääsihteeri nukkuu.

Maalikuula vie pääsihteeriltä vähän voimia, haulikon tyyny enemmän ja kädestä annettu tyyny eniten. Kosketus maksaa 120 euroa, ja hän lähettää laskuja kolmen viuhkoina. Kun voimapalkki on tyhjä, pääsihteeri halaa jättityynyä ja nukahtaa. Rollaattorin korista löytyy 200 euroa.

## Salainen eläkesopimus

Arkiston perimmäisessä nurkassa on salainen eläkesopimus. Sen 1. pykälä sanoo, että eläkkeet maksetaan. 2. pykälä sanoo, ettei kukaan kysy, kuka maksaa. Jos sopimus on mukana, pääsihteeri järkyttyy ja menettää heti osan voimistaan. Kun tuot sopimuksen ulos, se vuotaa lehdistölle ja tuo 300 euroa lisää.

<div class="vm-note" markdown="1">

**Vakavasti puhuen**

Peli liioittelee tahallaan, ja 3D tekee siitä vain näyttävämpää. Suomen työeläkejärjestelmä on osittain rahastoiva, ja myös suuret ikäluokat maksoivat aikanaan omien vanhempiensa eläkkeet. Sukupolvien välinen kysymys on todellinen, mutta sen ytimessä on huoltosuhde eikä kenenkään ahneus. Eikä kukaan ole zombi. Pääsihteeri Martti ja hänen järjestönsä ovat keksittyjä, eivätkä ne viittaa mihinkään oikeaan järjestöön tai ihmiseen.

</div>

*Peli on tehty huumorimielessä. Se on oma pelinsä vanhojen 3D-labyrinttipelien perinteessä, eikä se kopioi mitään olemassa olevaa peliä. Zombit ja nuori ovat keksittyjä hahmoja, eikä pelissä vuoda muuta kuin maalia.*
