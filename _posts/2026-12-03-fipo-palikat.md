---
title: 'FIPO-palikat: sopeuta 11 miljardia'
date: 2026-12-03
permalink: /posts/2026/12/fipo-palikat/
image: /images/fipo-palikat/kansi.jpg
largeimage: /images/fipo-palikat/kansi.jpg
summary: 'Blogi | Julkisen talouden sopeuttaminen on palapeli, jossa palikat ovat nimeltään nettomenopolku, kontrollitili ja velkakestävyysanalyysi. Nyt sitä voi pelata. Mukana humoristinen sanasto finanssipolitiikan termeistä.'
tags:
  - peli
  - finanssipolitiikka
  - julkinen talous
---

Suomen julkista taloutta pitäisi sopeuttaa miljardeilla. Sopeuttaminen on palapeliä, jossa palikat eivät istu toisiinsa ja niiden nimet ovat pitkiä. Tässä pelissä nimetkin osuvat kohdalleen: jokainen palikka on nimetty jonkin finanssipolitiikan (fipon) tai EU:n nettomenopolun termin mukaan. Mukana on myös muutama konkreettinen säästötoimi, joista on vaikea saada otetta.

Pelin kulku on tuttua Tetris-pelist: Täytä palikoilla vaakarivejä. Jokainen täysi rivi antaa 100 miljoonaa euroa sopeutusta julkiselle taloudelle, ja usean rivin kerralla tyhjentämisestä saa Brysselistä lisäbonusta. Jokainen sopeutettu miljardi vaikeuttaa urakkaa, ja tavoite on FIPO-ryhmän haarukan maksimi 11 miljardia. Alussa palikat ovat pieniä ja tuttuja, kuten menokehys ja kehysriihi. Myöhemmin mukaan tulevat kontrollitili, velkakestävyysanalyysi ja lopulta yleinen poikkeuslauseke, jonka keskellä on reikä. Onnea sopeutukseen!

<div id="fipo-peli" class="fipo-game" markdown="0">
  <div class="fipo-board-wrap">
    <div class="fipo-term" aria-live="polite">
      <span class="fipo-term-name">FIPO-palikat</span>
      <span class="fipo-term-short">Putoavan termin nimi näkyy tässä.</span>
    </div>
    <div class="fipo-toast" role="status"></div>
    <canvas class="fipo-board" tabindex="0" aria-label="Pelilauta"></canvas>
  </div>
  <div class="fipo-side">
    <button type="button" class="fipo-btn fipo-start">Aloita</button>
    <dl>
      <dt>Taso</dt><dd class="fipo-level">1 / 11</dd>
      <dt>Sopeutettu</dt><dd class="fipo-total">0,0 mrd €</dd>
      <dt>Rivit</dt><dd class="fipo-rows">0</dd>
      <dt>Ennätys</dt><dd class="fipo-best">0,0 mrd €</dd>
      <dt>Seuraava</dt>
    </dl>
    <canvas class="fipo-next" aria-hidden="true"></canvas>
    <span class="fipo-next-name">–</span>
    <div class="fipo-pad">
      <span></span><button type="button" class="fipo-btn" data-act="rotate" aria-label="Käännä">⟳</button><span></span>
      <button type="button" class="fipo-btn" data-act="left" aria-label="Vasemmalle">←</button>
      <button type="button" class="fipo-btn" data-act="down" aria-label="Alas">↓</button>
      <button type="button" class="fipo-btn" data-act="right" aria-label="Oikealle">→</button>
      <span></span><button type="button" class="fipo-btn" data-act="drop" aria-label="Pudota">⤓</button><span></span>
    </div>
    <p class="fipo-keys">Nuolet liikuttavat, ↑ kääntää, välilyönti pudottaa, P pitää tauon. Puhelimella: napauta kääntääksesi, pyyhkäise sivulle tai alas.</p>
  </div>
</div>

<script src="/assets/js/fipo-peli.js" defer></script>

Napauta Aloita-nappulaa, niin sopeutus pääsee käyntiin.

## Sanasto

Selitykset ovat kärjistettyjä mutta eivät keksittyjä. Värit kertovat, miltä tasolta palikka tulee mukaan.

<dl class="fipo-glossary" markdown="0">
  <dt><span class="fipo-tier" style="background:#5fd3c6"></span>Lisätalousarvio (taso 1)</dt>
  <dd>Talousarvion jatko-osa. Niitä tehdään vuosittain useampi, koska todellisuus ei suostu noudattamaan syksyllä hyväksyttyä käsikirjoitusta. Pelin helpoin palikka, koska se korjaa melkein mitä tahansa.</dd>

  <dt><span class="fipo-tier" style="background:#5fd3c6"></span>Menokehys (taso 1)</dt>
  <dd>Vaalikauden menokatto valtion menoille. Kehys pitää, kunnes tulee jotain tärkeää, ja silloin kehyksen ulkopuolelle löytyy yllättävän paljon tilaa.</dd>

  <dt><span class="fipo-tier" style="background:#5fd3c6"></span>Kehysriihi (taso 1)</dt>
  <dd>Kevään neuvottelu, jossa hallitus päättää julkisen talouden suunnitelmasta seuraaville vuosille. Riihi on perinteisesti paikka, jossa puitiin viljaa. Nyt siellä puidaan miljardeja, ja jyvät erotellaan akanoista lehdistötilaisuudessa.</dd>

  <dt><span class="fipo-tier" style="background:#5fd3c6"></span>Budjettiriihi (taso 1)</dt>
  <dd>Syksyn neuvottelu ensi vuoden talousarvioesityksestä. Sama porukka, sama sauna, eri vuodenaika.</dd>

  <dt><span class="fipo-tier" style="background:#8ab4f8"></span>Nettomenopolku (taso 3)</dt>
  <dd>EU:n uudistettujen finanssipoliittisten sääntöjen tärkein mittari. Siitä seurataan, kuinka nopeasti nettomenot saavat kasvaa. Nettomenoista on vähennetty korkomenot, EU-rahoitteiset ohjelmamenot ja niiden kansallinen osarahoitus, suhdannetyöttömyysmenot, kertaluonteiset toimet sekä harkinnanvaraiset tulotoimet. Jäljelle jää se osa menoista, josta hallitusta voi oikeasti syyttää.</dd>

  <dt><span class="fipo-tier" style="background:#8ab4f8"></span>Viitepolku (taso 3)</dt>
  <dd>Komission jäsenmaalle laskema ehdotus nettomenojen kasvusta, jolla velka saadaan kestävälle uralle. Jäsenmaa voi poiketa siitä, kunhan perustelee. Perusteluja kyllä löytyy.</dd>

  <dt><span class="fipo-tier" style="background:#8ab4f8"></span>Rakenteellinen jäämä (taso 3)</dt>
  <dd>Julkisen talouden alijäämä, josta on poistettu suhdanteiden ja kertaluonteisten erien vaikutus. Kukaan ei ole koskaan nähnyt sitä, sillä se on arvio, ja arvio muuttuu aina, kun tilastot päivittyvät. Siitä huolimatta siitä riidellään desimaalin tarkkuudella.</dd>

  <dt><span class="fipo-tier" style="background:#8ab4f8"></span>Velkasuhde (taso 3)</dt>
  <dd>Julkinen velka suhteessa bruttokansantuotteeseen. EU:n viitearvo on 60 prosenttia. Osoittaja kasvaa helposti ja nimittäjä vaikeasti, joten murtoluku on tässä pelissä L-kirjaimen muotoinen ja aina vähän vinossa.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Kontrollitili (taso 5)</dt>
  <dd>EU:n kirjanpito, johon merkitään jokainen poikkeama sovitulta nettomenopolulta. Kun poikkeamia kertyy yli 0,3 prosenttia BKT:sta vuodessa tai 0,6 prosenttia yhteensä, komissio voi alkaa harkita alijäämämenettelyä. Kontrollitili ei unohda koskaan, aivan kuten kirjaston myöhästymismaksut.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Velkajarru (taso 5)</dt>
  <dd>Kansallinen sääntö, jonka on tarkoitus pitää velkaantuminen kurissa myös silloin, kun EU katsoo muualle. Sen muoto pelissä on porras, koska jarruttaminen tapahtuu vaiheittain ja aina vasta seuraavalla vaalikaudella.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Kansallinen poikkeuslauseke (taso 5)</dt>
  <dd>Jäsenmaa voi saada luvan poiketa nettomenopolulta poikkeuksellisissa, sen omasta vallasta riippumattomissa olosuhteissa. Vuonna 2025 moni jäsenmaa Suomi mukaan lukien pyysi sitä puolustusmenojen kasvattamiseen. Palikka on plusmerkin muotoinen, koska se sallii plussaa.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Alijäämämenettely (taso 5)</dt>
  <dd>Menettely, joka käynnistyy, kun alijäämä ylittää kolme prosenttia BKT:sta tai velka ei alene sovitusti. Käytännössä jälki-istunto, jossa jäsenmaa kirjoittaa taululle sata kertaa "en enää ylitä viitearvoja". Pelissä se on myös hävityn pelin nimi.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Sopeutusjakso (taso 5)</dt>
  <dd>Aika, jonka kuluessa julkinen talous pitää saada kestävälle uralle. Perusjakso on neljä vuotta, mutta uudistuksin ja investoinnein sitä voi pidentää seitsemään. Moni valitsee seitsemän.</dd>

  <dt><span class="fipo-tier" style="background:#f2b134"></span>Indeksijäädytys (taso 5)</dt>
  <dd>Etuuksien indeksikorotukset jätetään tekemättä, jolloin hinnat nousevat mutta etuudet eivät. Orpon hallitus jäädytti useiden sosiaaliturvaetuuksien indeksikorotukset useaksi vuodeksi. Säästö on varma ja helposti laskettava, minkä vuoksi indeksit jäätyvät lähes joka hallituskaudella. Palikka on jääkuutio, jonka kylkeen on jäätynyt vielä yksi pala.</dd>

  <dt><span class="fipo-tier" style="background:#ef6f6c"></span>Finanssirakennesuunnitelma (taso 8)</dt>
  <dd>Keskipitkän aikavälin kansallinen finanssirakennesuunnitelma, jossa jäsenmaa sitoutuu nettomenopolkuun, uudistuksiin ja investointeihin. Sana on niin pitkä, että palikkakin on leveä.</dd>

  <dt><span class="fipo-tier" style="background:#ef6f6c"></span>Velkakestävyysanalyysi (taso 8)</dt>
  <dd>Komission laskelma siitä, kääntyykö velkasuhde laskuun myös epäsuotuisissa skenaarioissa. Kymmenen vuoden ennuste, jonka oletuksista riidellään enemmän kuin tuloksista. Palikka on porraskuvio, koska velan on tarkoitus laskea alaspäin askel kerrallaan.</dd>

  <dt><span class="fipo-tier" style="background:#ef6f6c"></span>Eurooppalainen ohjausjakso (taso 8)</dt>
  <dd>EU:n talouspolitiikan vuosikello: suosituksia, raportteja, arvioita ja taas suosituksia. Se ei koskaan lopu, se vain alkaa alusta. Palikka on C-kirjaimen muotoinen ja melkein ympyrä.</dd>

  <dt><span class="fipo-tier" style="background:#ef6f6c"></span>Korjausmekanismi (taso 8)</dt>
  <dd>Kansallisiin finanssipoliittisiin sääntöihin kirjattu automaattinen toimi. Kun tavoitteesta poiketaan, se pakottaa korjaamaan suuntaa. Ainakin paperilla automaattinen.</dd>

  <dt><span class="fipo-tier" style="background:#ef6f6c"></span>Tutkintokarttuman poisto (taso 8)</dt>
  <dd>Tutkinnon suorittanut saa valtion maksamaa eläkekarttumaa opiskeluvuosiltaan, kunhan hän myöhemmin käy töissä. Karttuman poistoa on esitetty säästökeinoksi. Säästö syntyy kuitenkin vasta vuosikymmenten päästä, kun nykyiset opiskelijat jäävät eläkkeelle, joten se sopii hyvin pitkän aikavälin kestävyyslaskelmiin ja huonosti ensi vuoden budjettiin. Palikka on ylioppilaslakin tai maisterinhatun muotoinen, valitse itse.</dd>

  <dt><span class="fipo-tier" style="background:#c084fc"></span>Suhdannetyöttömyysmenot (taso 10)</dt>
  <dd>Se osa työttömyysmenoista, jonka katsotaan johtuvan suhdanteista eikä politiikasta. Ne vähennetään nettomenoista, joten taantuma ei kaada nettomenopolkua. Jos työttömyys jää pysyväksi, menoja ei enää lasketa suhdanteen piikkiin. Palikka on leveä kuin lama.</dd>

  <dt><span class="fipo-tier" style="background:#c084fc"></span>Harkinnanvaraiset tulotoimet (taso 10)</dt>
  <dd>Veronkorotukset ja -alennukset, jotka huomioidaan nettomenoissa. Kun veroja korotetaan, menoja saa kasvattaa saman verran. Tämä on nettomenopolun huonoiten varjeltu salaisuus: polkua voi leventää myös tulopuolelta.</dd>

  <dt><span class="fipo-tier" style="background:#c084fc"></span>Yleinen poikkeuslauseke (taso 10)</dt>
  <dd>Lauseke, joka keskeyttää sääntöjen tiukimman soveltamisen, kun koko EU tai euroalue on vakavassa taantumassa. Se aktivoitiin koronapandemian aikana. Palikka on neliö, jonka keskellä on reikä, aivan kuten julkisessa taloudessa poikkeuksen jälkeen.</dd>

  <dt><span class="fipo-tier" style="background:#c084fc"></span>Eläkeläisten verotus (taso 10)</dt>
  <dd>Eläketuloa verotetaan Suomessa kireämmin kuin samansuuruista palkkaa, koska työtulovähennys koskee vain työtuloa. Eläkeläisten verotuksen kiristäminen ja keventäminen vuorottelevat sopeutus- ja vaalilupauslistoilla. Eläkeläisiä on paljon ja he äänestävät ahkerasti, joten palikka on pelin vaikeimpia. Se on kävelykepin muotoinen, ja koukku on ylhäällä.</dd>
</dl>

*Peli on tehty huumorimielessä. Termien selitykset on tiivistetty ja kärjistetty, eikä niitä kannata käyttää lähteenä budjettiriihessä.*
