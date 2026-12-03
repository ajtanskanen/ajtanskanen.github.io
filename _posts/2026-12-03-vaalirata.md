---
title: 'Vaalirata: tie eduskuntaan'
date: 2026-12-03
permalink: /posts/2026/12/vaalirata/
image: /images/vaalirata/kansi.jpg
largeimage: /images/vaalirata/kansi.jpg
summary: 'Blogi | Eduskuntavaaleihin on alle puoli vuotta. Ehdokkaan vaalibussi kiitää kohti Arkadianmäkeä, ja tiellä on toimittajia, vaalikoneita, gallupeja, leikkauslistoja ja hyvinvointialueiden alijäämiä. Ehditkö perille ennen vaalipäivää?'
tags:
  - peli
  - vaalit
  - politiikka
---

Eduskuntavaalit pidetään huhtikuussa 2027. Ehdokkaalle matka eduskuntaan on kilpa-ajo: aikaa on vähän, ääniä tarvitaan paljon, ja joka mutkan takana odottaa jokin, mistä pitäisi olla jotain mieltä.

Tässä pelissä ajat ehdokkaan vaalibussia kotikunnan torilta Eduskuntatalolle. Matkalla on viisi etappia. Jokaisesta etapista saa lisää kampanja-aikaa, ja tieltä kerätään ääniä. Esteisiin törmääminen hidastaa ja maksaa ääniä. Jos ehdit maaliin ja ääniä on yli läpimenorajan, pääset eduskuntaan.

<div id="vaalirata" class="vmi-game rata-game" markdown="0">
  <div class="vmi-board-wrap rata-board-wrap">
    <canvas class="vmi-board rata-board" tabindex="0" aria-label="Pelinäkymä: vaalibussi tiellä kohti eduskuntaa"></canvas>
    <p class="vmi-msg rata-msg" role="status"></p>
  </div>
  <div class="vmi-side">
    <button type="button" class="fipo-btn fipo-start rata-start">Aloita</button>
    <table class="vmi-table vmi-stats">
      <tbody>
        <tr><th scope="row">Aikaa</th><td class="rata-time">26 s</td></tr>
        <tr><th scope="row">Äänet</th><td class="rata-votes">0</td></tr>
        <tr><th scope="row">Läpimenoraja</th><td class="rata-thr">–</td></tr>
        <tr><th scope="row">Etappi</th><td class="rata-stage">1/5</td></tr>
        <tr><th scope="row">Ennätys</th><td class="rata-best">0</td></tr>
      </tbody>
    </table>
    <div class="vmi-pad">
      <button type="button" class="fipo-btn" data-hold="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-hold="brake" aria-label="Jarru">▼</button>
      <button type="button" class="fipo-btn" data-hold="gas" aria-label="Kaasu">▲</button>
      <button type="button" class="fipo-btn" data-hold="right" aria-label="Oikealle">→</button>
    </div>
    <p class="vmi-keys">Nuoli ylös tai W kaasuttaa, alas tai S jarruttaa, sivunuolet tai A/D kääntävät. P pitää tauon. Puhelimella käytä nappeja.</p>
  </div>
</div>

<script src="/assets/js/vaalirata.js" defer></script>

## Etapit

1. **Kotikunnan tori.** Kampanja alkaa kahvinkeittimen ja esitteiden kanssa. Tie on suora, ja vastaan tulee lähinnä paikallislehden toimittaja.
2. **Puoluevaltuusto.** Nyt pitää näkyä. Gallupit alkavat liikkua ja somessa joku on aina eri mieltä.
3. **Vaalitentti.** Aurinko laskee ja kysymykset vaikeutuvat. Tiellä on leikkauslistoja, velkajarru ja kysymys eläkkeistä.
4. **Ennakkoäänestys.** Mutkat tiukkenevat. Hyvinvointialueiden alijäämät, työttömyysluvut ja kansaneläkkeen pohjaosa eivät väisty itsestään.
5. **Vaalivalvojaiset.** Pimeää, kiire ja lopuksi Eduskuntatalon pylväät.

## Esteet

**Toimittaja** kysyy kysymyksen, johon voi vastata vain kyllä tai ei. Ehdokas vastaa molempia, ja siitä tulee juttu.

**Vaalikone** on kuin kyselylomake, jonka joku suunnitteli kostoksi. ”Jokseenkin samaa mieltä” on vastaus, joka sopii kaikkeen ja ei mihinkään.

**Kohupäivitys** syntyy kello kaksi yöllä. Selittelyyn menee kolme viikkoa, ja jokainen selitys synnyttää uuden päivityksen.

**Gallup-romahdus** tarkoittaa, että kannatus muuttui virhemarginaalin verran. Otsikoissa sana on silti romahdus.

**Somemyrsky** on sää, joka syntyy kommenttikentässä. Tekstiä ei lukenut kukaan, otsikon luki jokainen.

**Sähkön hinta** on kampanja-aiheena kuin pakkasyö: aina yllättävä, vaikka sääennuste kertoi siitä viikkoa etukäteen.

**Leikkauslista** ilmestyy tielle, kun joku kysyy, mistä sinä leikkaisit. Vastauksen on oltava konkreettinen, mutta ei liian konkreettinen.

**Poliittinen lakko** sulkee tien. Kannattaa hidastaa ja miettiä, kenen puolella on, koska joku kysyy sitäkin.

**Velkajarru** on jarru, jonka kaikki hyväksyvät periaatteessa. Kaasupoljin on vaalilupausten puolella.

**Eläkeleikkaus** on este, jota kukaan ei ole asettanut tielle, mutta jokainen ehdokas joutuu väistämään. Kysymys kuuluu aina: ”Leikkaatteko eläkkeitä?” Oikea vastaus on pitkä, ja siksi se on väärä.

**Kansaneläkkeen pohjaosa** poistettiin vuonna 1996. Sen jälkeen se on palannut keskusteluun suunnilleen joka vaalien alla: joku haluaa sen takaisin, joku toinen laskee, paljonko se maksaisi, ja kolmas huomaa, ettei kukaan muista, mikä se oli.

**Hyvinvointialueen alijäämä** on kuoppa, joka syvenee joka kerta, kun sitä katsoo. Paikkaaminen kuuluu seuraavalle vaalikaudelle.

**Työttömyysluvut** julkaistaan aina pahimpaan mahdolliseen aikaan, eli silloin kun joku on juuri sanonut, että suunta on oikea.

**Vaalirahailmoitus** on vasta viimeisellä etapilla. Unohtunut lahjoitus löytyy yleensä juuri ennen vaaleja.

**Kilpailevat ehdokkaat** ajavat hitaammin mutta kiilaavat eteen vaalikojuilla. Ohita ne reilusti.

## Äänet ja läpimenoraja

Tiellä olevat äänestyslipukkeet tuovat sata ääntä kukin. Törmäys esteeseen vie 150 ääntä ja kilpailijaan 50. Maaliin ehtiessä jäljellä oleva kampanja-aika muuttuu ääniksi. Läpimenorajan ylittäminen vaatii, että keräät reilusti yli puolet tarjolla olevista äänistä.

Oikeissa vaaleissa läpimenoraja riippuu vaalipiiristä, puolueen kokonaisäänimäärästä ja d'Hondtin menetelmästä. Pelissä raja on yksinkertaisempi, mutta yhtä armoton.

*Peli on tehty huumorimielessä, eikä se ota kantaa mihinkään puolueeseen tai ehdokkaaseen. Kaikki esteet ovat kaikille ehdokkaille yhtä hankalia.*
