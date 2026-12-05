/* Eläkemiljoona: a fifteen-step quiz on Finnish earnings-related pensions.
   Each correct answer climbs the prize ladder. Two steps are safe levels, three lifelines help once each,
   and you may retire at any point with what you have. The last questions stump most actuaries. */
(function () {
  'use strict';

  var root = document.getElementById('elakemiljoona');
  if (!root) return;

  var W = 640, H = 400;
  var canvas = root.querySelector('canvas.miljoona-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.miljoona-start'), soundBtn = root.querySelector('.miljoona-sound');
  var msgEl = root.querySelector('.miljoona-msg');
  var qEl = root.querySelector('.miljoona-q'), potEl = root.querySelector('.miljoona-pot');
  var safeEl = root.querySelector('.miljoona-safe'), bestEl = root.querySelector('.miljoona-best');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // ---------- the prize ladder ----------
  var PRIZES = [100, 200, 500, 1000, 2000, 3000, 5000, 10000, 20000, 50000, 75000, 100000, 250000, 500000, 1000000];
  var SAFE = { 3: 'Takuueläke', 9: 'Kertynyt eläke' }; // index of the step that is safe once answered
  // how often the actuary's favourite is right, step by step
  var ACTUARY = [0.95, 0.94, 0.92, 0.89, 0.86, 0.82, 0.78, 0.73, 0.68, 0.63, 0.58, 0.53, 0.48, 0.44, 0.4];

  // ---------- questions: three or four per step, easiest first; the answers are shuffled when asked ----------
  // a: answers, c: index of the right one, e: explanation shown after answering
  var Q = [
    [ // 1 – 100 €
      { q: 'Mikä organisaatio on työeläkejärjestelmän yhteinen kehittämis- ja tilastokeskus?',
        a: ['Kela', 'Eläketurvakeskus', 'Finanssivalvonta', 'Keva'], c: 1,
        e: 'Eläketurvakeskus (ETK) laatii työeläkejärjestelmän tilastot ja ennusteet ja kehittää järjestelmää. Kela hoitaa kansaneläkkeet ja Keva julkisen alan eläkkeet.' },
      { q: 'Minkä ikäisenä työeläkettä alkaa karttua vuoden 2017 uudistuksen jälkeen?',
        a: ['16-vuotiaana', '17-vuotiaana', '18-vuotiaana', '23-vuotiaana'], c: 1,
        e: 'Vuodesta 2017 eläkettä on karttunut 17 vuoden iästä. Sitä ennen karttuminen alkoi 18-vuotiaana, ja ennen vuotta 2005 vasta 23-vuotiaana.' },
      { q: 'Kuka hoitaa kuntien työntekijöiden eläketurvan?',
        a: ['Kela', 'Keva', 'Valtiokonttori', 'Kuntaliitto'], c: 1,
        e: 'Keva hoitaa kunta-alan sekä valtion, kirkon ja Kelan henkilöstön eläketurvaa.' }
    ],
    [ // 2 – 200 €
      { q: 'Mikä laki koskee yksityisen alan palkansaajien työeläketurvaa?',
        a: ['YEL', 'TyEL', 'MYEL', 'JuEL'], c: 1,
        e: 'Työntekijän eläkelaki (TyEL) koskee yksityisen alan palkansaajia. YEL on yrittäjien, MYEL maatalousyrittäjien ja JuEL julkisen alan eläkelaki.' },
      { q: 'Kuinka monta prosenttia vuosiansioista vanhuuseläkettä karttuu vuodessa perussäännön mukaan?',
        a: ['1,0 %', '1,5 %', '1,9 %', '4,5 %'], c: 1,
        e: 'Vuodesta 2017 eläkettä karttuu 1,5 prosenttia vuosiansioista iästä riippumatta. 1,9 ja 4,5 prosenttia olivat vanhoja ikäsidonnaisia karttumia.' },
      { q: 'Keitä YEL-vakuutus koskee?',
        a: ['Ylempiä toimihenkilöitä', 'Yrittäjiä', 'Yliopistojen henkilöstöä', 'Yleisradion työntekijöitä'], c: 1,
        e: 'Yrittäjän eläkelaki (YEL) koskee yrittäjiä. Eläke ja sosiaaliturva määräytyvät yrittäjän itse vahvistaman työtulon mukaan.' }
    ],
    [ // 3 – 500 €
      { q: 'Paljonko vanhuuseläke kasvaa kuukautta kohden, kun sen ottamista lykätään alimman vanhuuseläkeiän jälkeen?',
        a: ['0,2 %', '0,4 %', '0,6 %', '1,0 %'], c: 1,
        e: 'Lykkäyskorotus on 0,4 prosenttia jokaiselta kuukaudelta, jonka eläkkeen ottamista lykätään alimman vanhuuseläkeiän jälkeen. Vuodessa se tekee 4,8 prosenttia.' },
      { q: 'Kuinka suuri on hintojen muutoksen paino työeläkeindeksissä?',
        a: ['20 %', '50 %', '80 %', '100 %'], c: 2,
        e: 'Maksussa olevia eläkkeitä tarkistetaan työeläkeindeksillä, jossa hintojen muutoksen paino on 80 ja palkkojen 20 prosenttia. Siksi sitä kutsutaan taitetuksi indeksiksi.' },
      { q: 'Mikä eläke myönnetään, kun työkyky on alentunut vähintään kaksi viidesosaa mutta alle kolme viidesosaa?',
        a: ['Kuntoutustuki', 'Osatyökyvyttömyyseläke', 'Osa-aikaeläke', 'Täysi työkyvyttömyyseläke'], c: 1,
        e: 'Osatyökyvyttömyyseläke myönnetään, kun työkyky on alentunut vähintään kaksi viidesosaa. Täyteen eläkkeeseen tarvitaan vähintään kolmen viidesosan alenema.' }
    ],
    [ // 4 – 1 000 € (safe)
      { q: 'Minä vuonna työntekijäin eläkelaki (TEL) tuli voimaan?',
        a: ['1937', '1956', '1962', '1977'], c: 2,
        e: 'TEL tuli voimaan 1.7.1962. Vuonna 1937 säädettiin ensimmäinen kansaneläkelaki ja vuonna 1956 uusi kansaneläkelaki.' },
      { q: 'Mikä kerroin pienentää alkavaa eläkettä, kun elinajanodote pitenee?',
        a: ['Palkkakerroin', 'Elinaikakerroin', 'Varhennuskerroin', 'Huoltosuhdekerroin'], c: 1,
        e: 'Elinaikakerroin sopeuttaa alkavan eläkkeen elinajanodotteen kasvuun. Kun eläkettä maksetaan pidempään, kuukausieläke on hieman pienempi.' },
      { q: 'Kuinka suuren osan karttuneesta eläkkeestä voi ottaa osittaisena varhennettuna vanhuuseläkkeenä?',
        a: ['10 tai 20 %', '25 tai 50 %', '30 tai 60 %', '40 tai 80 %'], c: 1,
        e: 'Osittaisena varhennettuna vanhuuseläkkeenä voi ottaa 25 tai 50 prosenttia siihen mennessä karttuneesta eläkkeestä.' }
    ],
    [ // 5 – 2 000 €
      { q: 'Kuinka suuri on ansiotason muutoksen paino palkkakertoimessa?',
        a: ['20 %', '50 %', '80 %', '100 %'], c: 2,
        e: 'Palkkakertoimella tarkistetaan aiempien vuosien ansiot eläkettä laskettaessa. Siinä palkkojen paino on 80 ja hintojen 20 prosenttia, eli painot ovat päinvastaiset kuin työeläkeindeksissä.' },
      { q: 'Paljonko varhennettu vanhuuseläke pienenee pysyvästi jokaista varhennettua kuukautta kohden?',
        a: ['0,2 %', '0,4 %', '0,5 %', '0,6 %'], c: 1,
        e: 'Varhennusvähennys on 0,4 prosenttia jokaiselta kuukaudelta, jonka eläke alkaa ennen alinta vanhuuseläkeikää. Vähennys on pysyvä.' },
      { q: 'Kuinka paljon työkyvyn on vähintään alennuttava, jotta saa täyden työkyvyttömyyseläkkeen?',
        a: ['40 %', '50 %', '60 %', '80 %'], c: 2,
        e: 'Täysi työkyvyttömyyseläke edellyttää, että työkyky on alentunut vähintään kolme viidesosaa eli 60 prosenttia.' }
    ],
    [ // 6 – 3 000 €
      { q: 'Mikä on ensimmäinen ikäluokka, jonka alin vanhuuseläkeikä sidotaan elinajanodotteeseen?',
        a: ['1955', '1962', '1965', '1970'], c: 2,
        e: 'Vuonna 1965 ja myöhemmin syntyneiden eläkeikä riippuu elinajanodotteen kehityksestä. Vuosina 1962–1964 syntyneillä alin vanhuuseläkeikä on 65 vuotta.' },
      { q: 'Mikä on vuonna 1962 syntyneen alin vanhuuseläkeikä?',
        a: ['63 vuotta', '64 vuotta', '64 vuotta 9 kuukautta', '65 vuotta'], c: 3,
        e: 'Vuosina 1962–1964 syntyneiden alin vanhuuseläkeikä on 65 vuotta. Vuonna 1961 syntyneillä se on 64 vuotta 9 kuukautta.' },
      { q: 'Kuinka pitkään leskeneläkettä maksetaan, kun leski on syntynyt 1975 tai myöhemmin (vuoden 2022 uudistus)?',
        a: ['5 vuotta', '10 vuotta tai kunnes nuorin lapsi täyttää 18', '15 vuotta', 'Koko loppuelämän'], c: 1,
        e: 'Vuoden 2022 perhe-eläkeuudistuksessa nuorempien leskien leskeneläke muuttui määräaikaiseksi. Sitä maksetaan 10 vuotta tai siihen asti, kun nuorin lapsi täyttää 18 vuotta, jos se on myöhemmin.' }
    ],
    [ // 7 – 5 000 €
      { q: 'Ennen vuotta 2017 eläkettä karttui 63–67-vuotiaana ns. superkarttumalla. Kuinka paljon vuodessa?',
        a: ['1,9 %', '2,5 %', '3,5 %', '4,5 %'], c: 3,
        e: 'Vuosina 2005–2016 eläkettä karttui 63–67-vuotiaana 4,5 prosenttia vuosiansioista. Vuoden 2017 uudistus poisti superkarttuman.' },
      { q: 'Mihin ikään asti työeläkejärjestelmän lapseneläkettä maksetaan vuodesta 2022 alkaen?',
        a: ['16 vuotta', '18 vuotta', '20 vuotta', '25 vuotta'], c: 2,
        e: 'Vuoden 2022 uudistuksessa lapseneläkkeen ikäraja nousi 18 vuodesta 20 vuoteen.' },
      { q: 'Työuraeläke edellyttää 63 vuoden ikää ja vähintään kuinka pitkää työuraa rasittavassa ja kuluttavassa työssä?',
        a: ['25 vuotta', '30 vuotta', '38 vuotta', '40 vuotta'], c: 2,
        e: 'Työuraeläke tuli vuoden 2017 uudistuksessa. Se edellyttää 63 vuoden ikää, 38 vuotta rasittavaa ja kuluttavaa työtä sekä heikentynyttä työkykyä.' }
    ],
    [ // 8 – 10 000 €
      { q: 'Minä vuonna takuueläke otettiin käyttöön?',
        a: ['2005', '2008', '2011', '2017'], c: 2,
        e: 'Takuueläke tuli voimaan maaliskuussa 2011. Se takaa vähimmäiseläkkeen niille, joiden muut eläkkeet jäävät pieniksi.' },
      { q: 'Minkä etuuden osittainen varhennettu vanhuuseläke korvasi vuonna 2017?',
        a: ['Yksilöllisen varhaiseläkkeen', 'Osa-aikaeläkkeen', 'Työttömyyseläkkeen', 'Kuntoutustuen'], c: 1,
        e: 'Osa-aikaeläke poistui vuoden 2017 uudistuksessa, ja tilalle tuli osittainen varhennettu vanhuuseläke. Sitä voi saada ilman, että työaikaa lyhennetään.' },
      { q: 'Kuinka paljon kansaneläke pienenee, kun työeläke ylittää tulorajan?',
        a: ['25 senttiä euroa kohden', '50 senttiä euroa kohden', '75 senttiä euroa kohden', 'Euron euroa kohden'], c: 1,
        e: 'Kansaneläke on työeläkevähenteinen: se pienenee 50 prosenttia siitä osasta työeläkettä, joka ylittää tulorajan. Riittävän suurella työeläkkeellä kansaneläkettä ei makseta.' }
    ],
    [ // 9 – 20 000 €
      { q: 'Minä vuonna elinaikakerrointa alettiin soveltaa alkaviin työeläkkeisiin?',
        a: ['2005', '2010', '2017', '2025'], c: 1,
        e: 'Elinaikakerroin päätettiin vuoden 2005 uudistuksessa, mutta sitä alettiin soveltaa vuonna 2010 alkaviin eläkkeisiin.' },
      { q: 'Minkä ikäiselle ikäluokalle elinaikakerroin vahvistetaan?',
        a: ['60-vuotiaille', '62-vuotiaille', '63-vuotiaille', '65-vuotiaille'], c: 1,
        e: 'Sosiaali- ja terveysministeriö vahvistaa elinaikakertoimen kullekin ikäluokalle sinä vuonna, jona ikäluokka täyttää 62 vuotta.' },
      { q: 'Minä vuonna työeläkeindeksin painot muuttuivat nykyisiksi: palkat 20 % ja hinnat 80 %?',
        a: ['1977', '1996', '2005', '2017'], c: 1,
        e: 'Taitettu indeksi, jossa palkkojen paino on 20 ja hintojen 80 prosenttia, on ollut käytössä vuodesta 1996.' }
    ],
    [ // 10 – 50 000 € (safe)
      { q: 'Vuosina 2005–2016 vanhuuseläkkeelle sai jäädä joustavasti minkä ikävälin aikana?',
        a: ['62–65 vuotta', '63–68 vuotta', '63–70 vuotta', '65–68 vuotta'], c: 1,
        e: 'Vuoden 2005 uudistus toi joustavan eläkeiän 63–68 vuotta. Vuoden 2017 uudistus korvasi sen ikäluokittain nousevalla alimmalla vanhuuseläkeiällä.' },
      { q: 'Kuinka paljon varhennettu vanhuuseläke pieneni kuukautta kohden ennen vuotta 2017?',
        a: ['0,4 %', '0,5 %', '0,6 %', '0,7 %'], c: 2,
        e: 'Ennen vuotta 2017 vanhuuseläkkeen sai varhennettuna 62-vuotiaana, ja varhennusvähennys oli 0,6 prosenttia kuukaudessa. Nykyään osittaisessa varhentamisessa vähennys on 0,4 prosenttia.' },
      { q: 'Ennen vuotta 2017 lykkäyskorotusta sai, kun vanhuuseläkkeen aloitusta lykkäsi minkä iän yli?',
        a: ['63 vuoden', '65 vuoden', '67 vuoden', '68 vuoden'], c: 3,
        e: 'Vuosina 2005–2016 lykkäyskorotus oli 0,4 prosenttia kuukaudessa, mutta vasta 68 vuoden iän jälkeen. Nykyään korotusta saa jo alimman vanhuuseläkeiän jälkeen.' }
    ],
    [ // 11 – 75 000 €
      { q: 'Kuinka suuri osa elinajanodotteen kasvusta siirtyy alimpaan vanhuuseläkeikään?',
        a: ['Yksi kolmasosa', 'Puolet', 'Kaksi kolmasosaa', 'Koko kasvu'], c: 2,
        e: 'Vuoden 2017 uudistuksessa tavoitteeksi otettiin, että työssäolon ja eläkkeelläolon suhde pysyy ennallaan. Siksi eläkeikä nousee noin kaksi kolmasosaa elinajanodotteen kasvusta.' },
      { q: 'Kuinka paljon alin vanhuuseläkeikä voi enintään nousta ikäluokasta seuraavaan?',
        a: ['1 kuukauden', '2 kuukautta', '3 kuukautta', '6 kuukautta'], c: 1,
        e: 'Elinajanodotteeseen sidottu eläkeikä voi nousta enintään kaksi kuukautta ikäluokkaa kohden.' },
      { q: 'Mikä oli 53–62-vuotiaiden siirtymäkauden karttumaprosentti vuosina 2017–2025?',
        a: ['1,5 %', '1,7 %', '1,9 %', '2,0 %'], c: 1,
        e: 'Siirtymäkaudella 2017–2025 eläkettä karttui 53–62-vuotiaana 1,7 prosenttia vuosiansioista. Samaan aikaan näiden ikäisten työntekijän eläkemaksu oli korkeampi.' }
    ],
    [ // 12 – 100 000 €
      { q: 'Vuosina 1996–2004 TEL-eläke laskettiin kunkin työsuhteen viimeisten vuosien ansioista. Kuinka monen vuoden?',
        a: ['2 vuoden', '4 vuoden', '10 vuoden', '15 vuoden'], c: 2,
        e: 'Vuonna 1996 eläkepalkan laskenta-aika piteni neljästä vuodesta kymmeneen. Vuodesta 2005 alkaen eläke on karttunut koko työuran ansioista.' },
      { q: 'Mihin ikään työeläkkeen karttuminen päättyy vuonna 1962 tai myöhemmin syntyneillä?',
        a: ['68 vuotta', '69 vuotta', '70 vuotta', '75 vuotta'], c: 2,
        e: 'Vakuuttamisvelvollisuus ja karttuminen päättyvät 70-vuotiaana, kun syntymävuosi on 1962 tai myöhemmin. Vuosina 1958–1961 syntyneillä raja on 69 ja sitä ennen syntyneillä 68 vuotta.' },
      { q: 'Mikä oli TEL-eläkkeen enimmäismäärä eläkepalkasta ennen vuotta 2005?',
        a: ['50 %', '60 %', '66 %', '80 %'], c: 1,
        e: 'TEL-eläke oli enintään 60 prosenttia eläkepalkasta. Vuoden 2005 uudistus poisti enimmäisrajan.' },
      { q: 'Kuinka paljon eläkettä karttui vuosiansioista 18–52-vuotiaana vuosina 2005–2016?',
        a: ['1,0 %', '1,5 %', '1,7 %', '1,9 %'], c: 1,
        e: 'Vuoden 2005 säännöillä karttuma oli 1,5 prosenttia 18–52-vuotiaana, 1,9 prosenttia 53–62-vuotiaana ja 4,5 prosenttia 63–67-vuotiaana.' }
    ],
    [ // 13 – 250 000 €
      { q: 'Vanhempainpäivärahan ajalta karttuu eläkettä. Kuinka monesta prosentista etuuden perusteena olevaa tuloa?',
        a: ['65 %', '75 %', '100 %', '117 %'], c: 3,
        e: 'Vanhempainetuuksien ajalta eläkettä karttuu 1,5 prosenttia 117 prosentista sitä tuloa, jonka perusteella etuus on laskettu.' },
      { q: 'Minä vuonna palkansaajat alkoivat maksaa työeläkemaksua?',
        a: ['1962', '1977', '1993', '2005'], c: 2,
        e: 'Työntekijän eläkemaksu otettiin käyttöön vuonna 1993 laman aikaan. Sitä ennen maksun maksoi kokonaan työnantaja.' },
      { q: 'Kuinka suuri on yksityisen alan TyEL-maksu keskimäärin palkoista?',
        a: ['Noin 14 %', 'Noin 19 %', 'Noin 24 %', 'Noin 29 %'], c: 2,
        e: 'Keskimääräinen TyEL-maksu on noin 24 prosenttia palkoista. Siitä työntekijä maksaa noin 7 prosenttia ja työnantaja loput.' },
      { q: 'Mitä tarkoittaa tavoite-eläkeikä?',
        a: ['Ikää, jolloin eläkettä alkaa karttua', 'Ikää, jossa lykkäyskorotus kumoaa elinaikakertoimen vaikutuksen', 'Ikää, jolloin eläkkeen karttuminen päättyy', 'Työuraeläkkeen alaikärajaa'], c: 1,
        e: 'Tavoite-eläkeikä vahvistetaan jokaiselle ikäluokalle. Jos jatkaa töissä siihen asti, lykkäyskorotus kompensoi elinaikakertoimen pienentävän vaikutuksen.' }
    ],
    [ // 14 – 500 000 €
      { q: 'Vuosina 2005–2016 eläke karttui palkasta, josta oli ensin vähennetty mitä?',
        a: ['Ennakonpidätys', 'Työntekijän työeläkemaksu', 'Työttömyysvakuutusmaksu', 'Sairausvakuutusmaksu'], c: 1,
        e: 'Vuosina 2005–2016 karttumaan käytetty palkka oli palkka, josta oli vähennetty työntekijän työeläkemaksu. Vuoden 2017 uudistus poisti vähennyksen ja laski karttumaprosenttia vastaavasti.' },
      { q: 'Kuka vastaa eläkkeistä, jos työeläkeyhtiö menee konkurssiin?',
        a: ['Valtio', 'Eläketurvakeskus', 'Muut työeläkevakuuttajat yhdessä', 'Kela'], c: 2,
        e: 'Työeläkevakuuttajilla on konkurssin varalta yhteisvastuu. Jos eläkeyhtiö menee konkurssiin, muut työeläkevakuuttajat vastaavat sen eläkkeistä yhdessä.' },
      { q: 'Työkyvyttömyyseläkkeen tulevan ajan eläkkeessä käytetään keskimääräisiä ansioita kuinka monelta edelliseltä vuodelta?',
        a: ['2 vuodelta', '3 vuodelta', '5 vuodelta', '10 vuodelta'], c: 2,
        e: 'Tulevan ajan eläke lasketaan eläketapahtumaa edeltävän viiden kalenterivuoden ansioiden perusteella. Sen ajalta eläke karttuu alimpaan vanhuuseläkeikään asti.' }
    ],
    [ // 15 – 1 000 000 €
      { q: 'Mitä diskonttokorkoa elinaikakertoimen laskennassa käytetään?',
        a: ['0 %', '2 %', '3 %', '4 %'], c: 1,
        e: 'Elinaikakerroin lasketaan kahden prosentin korolla diskontaten. Laskenta perustuu viiden edellisen vuoden kuolevuuteen.' },
      { q: 'Mikä on TyEL-vakuutusten vastuuvelan laskuperustekorko?',
        a: ['1,5 %', '2 %', '3 %', '4,25 %'], c: 2,
        e: 'TyEL-vastuuvelka lasketaan kolmen prosentin laskuperustekorolla. Sen päälle tulee sijoitustuottoihin sidottu vastuuvelan täydennys.' },
      { q: 'Mikä oli vuonna 1955 syntyneiden alin vanhuuseläkeikä?',
        a: ['63 vuotta', '63 vuotta 3 kuukautta', '63 vuotta 6 kuukautta', '64 vuotta'], c: 1,
        e: 'Vuoden 2017 uudistuksessa eläkeikä alkoi nousta kolmella kuukaudella ikäluokkaa kohden. Vuonna 1955 syntyneillä se on 63 vuotta 3 kuukautta ja vuonna 1958 syntyneillä 64 vuotta.' },
      { q: 'Kuinka monen vuoden kuolevuustietoihin elinaikakertoimen laskenta perustuu?',
        a: ['1 vuoden', '3 vuoden', '5 vuoden', '10 vuoden'], c: 2,
        e: 'Elinaikakerroin lasketaan viiden edellisen vuoden kuolevuustiedoista. Lyhyt jakso tasoittaa satunnaisvaihtelua mutta seuraa silti eliniän kehitystä.' }
    ]
  ];

  // ---------- state ----------
  var state = 'idle', step, cur, order, sel, lifes, removed, odds, used, result, revealAt = 0, lockTimer = null, t = 0, last, prize, endT = 0;
  function since(at) { return (performance.now() - at) / 1000; } // timers follow the clock, not the frame rate
  var best = 0;
  try { best = +localStorage.getItem('miljoona-best') || 0; } catch (e) { /* ignore */ }

  // ---------- sound ----------
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('miljoona-sound') !== '0'; } catch (e) { /* ignore */ }
  function audio() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { AC = new C(); } catch (e) { AC = null; } } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var sfx = {
    pick: function () { tone(520, 0.08, 'triangle', 0.1); },
    lock: function () { tone(220, 0.9, 'sawtooth', 0.05, 180); tone(330, 0.9, 'triangle', 0.05, 300); },
    right: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.12, null, i * 0.09); }); },
    wrong: function () { tone(300, 0.5, 'sawtooth', 0.1, 120); tone(200, 0.6, 'square', 0.05, 90, 0.1); },
    life: function () { tone(700, 0.12, 'sine', 0.1, 1000); },
    win: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.13, null, i * 0.12); }); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('miljoona-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // ---------- helpers ----------
  function fmt(n) { return n.toLocaleString('fi-FI').replace(/ /g, ' ') + ' €'; }
  function say(s) { if (msgEl) msgEl.textContent = s; }
  function safePrize() { var p = 0; for (var i = 0; i < step; i++) if (SAFE[i]) p = PRIZES[i]; return p; }
  function banked() { return step > 0 ? PRIZES[step - 1] : 0; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function hud() {
    if (qEl) qEl.textContent = state === 'idle' ? '–' : Math.min(step + 1, PRIZES.length) + ' / ' + PRIZES.length;
    if (potEl) potEl.textContent = state === 'idle' ? '–' : fmt(banked());
    if (safeEl) safeEl.textContent = state === 'idle' ? '–' : fmt(safePrize());
    if (bestEl) bestEl.textContent = best ? fmt(best) : '–';
  }

  // ---------- game flow ----------
  function newGame() {
    audio();
    step = 0; lifes = [true, true, true]; used = Q.map(function () { return []; });
    state = 'ask'; result = null; clearTimeout(lockTimer);
    startBtn.textContent = 'Uusi peli';
    ask();
    say('Kysymys 1 on 100 euron arvoinen. Napauta vastausta ja lukitse se napauttamalla uudelleen.');
  }
  function ask() {
    var pool = Q[step], free = [];
    for (var i = 0; i < pool.length; i++) if (used[step].indexOf(i) < 0) free.push(i);
    if (!free.length) { used[step] = []; free = pool.map(function (x, i) { return i; }); }
    var k = free[Math.floor(Math.random() * free.length)];
    used[step].push(k);
    cur = pool[k]; order = shuffle([0, 1, 2, 3]);
    sel = -1; removed = [false, false, false, false]; odds = null; state = 'ask';
    hud();
  }
  function rightSlot() { return order.indexOf(cur.c); }
  function lock() {
    if (state !== 'ask' || sel < 0) return;
    if (sel === 4) { retire(); return; }
    state = 'lock'; sfx.lock();
    lockTimer = setTimeout(reveal, (1.6 + step * 0.07) * 1000); // the suspense grows with the prize
    say('Vastaus lukittu. Katsotaan…');
  }
  function reveal() {
    var ok = sel === rightSlot();
    if (state !== 'lock') return;
    state = 'reveal'; revealAt = performance.now();
    if (ok) {
      sfx.right();
      if (step === PRIZES.length - 1) { step++; finish('won'); return; }
      say('Oikein! Potti on nyt ' + fmt(PRIZES[step]) + '. ' + cur.e);
      result = 'right';
    } else {
      sfx.wrong(); result = 'wrong';
      say('Väärin. Oikea vastaus oli ' + cur.a[cur.c] + '. ' + cur.e);
    }
  }
  function next() {
    if (state !== 'reveal') return;
    if (result === 'right') { step++; if (SAFE[step - 1]) say('Turvataso! ' + fmt(PRIZES[step - 1]) + ' on nyt varma.'); else say(''); ask(); }
    else finish('over');
  }
  function retire() { finish('retired'); }
  function finish(how) {
    state = 'over'; result = how; endT = performance.now();
    prize = how === 'won' ? PRIZES[PRIZES.length - 1] : how === 'retired' ? banked() : safePrize();
    if (how === 'won') sfx.win();
    if (prize > best) { best = prize; try { localStorage.setItem('miljoona-best', String(best)); } catch (e) { /* ignore */ } }
    say(how === 'won' ? 'Miljoona! Se maksetaan työeläkkeenä, joten elinaikakerroin ja taitettu indeksi hoitavat loput.'
      : how === 'retired' ? 'Jäit eläkkeelle ' + fmt(prize) + ' potilla.'
        : 'Peli päättyi. Turvatasolta jäi käteen ' + fmt(prize) + '.');
    startBtn.textContent = 'Uusi peli';
    hud();
  }

  // ---------- lifelines ----------
  var LIFE = [
    { name: 'Taita indeksi', short: 'Taita', sub: '–2 väärää' },
    { name: 'Kysy aktuaarilta', short: 'Aktuaari', sub: 'arvio' },
    { name: 'Pyydä eläkeote', short: 'Eläkeote', sub: 'uusi kysymys' }
  ];
  function useLife(i) {
    if (state !== 'ask' || !lifes[i]) return;
    lifes[i] = false; sfx.life();
    if (i === 0) {
      var right = rightSlot(), wrong = [0, 1, 2, 3].filter(function (s) { return s !== right && !removed[s]; });
      shuffle(wrong).slice(0, 2).forEach(function (s) { removed[s] = true; });
      if (removed[sel]) sel = -1;
      if (odds) actuary();
      say('Indeksi taitettiin. Kaksi väärää vastausta poistui, kuten puolet eläkkeen ostovoimasta aikoinaan.');
    } else if (i === 1) {
      actuary();
      var top = odds.indexOf(Math.max.apply(null, odds));
      say('Aktuaari arvioi vaihtoehdon ' + 'ABCD'[top] + ' todennäköisyydeksi ' + Math.round(odds[top]) + ' %. Tulos riippuu oletuksista.');
    } else {
      var keep = cur;
      ask();
      if (cur === keep) ask();
      say('Eläkeote tilattu. Saat uuden kysymyksen samalta portaalta.');
    }
  }
  function actuary() {
    var live = [0, 1, 2, 3].filter(function (s) { return !removed[s]; }), right = rightSlot();
    var hit = Math.random() < ACTUARY[step];
    var fav = hit ? right : live.filter(function (s) { return s !== right; })[Math.floor(Math.random() * (live.length - 1))];
    var w = [0, 0, 0, 0];
    live.forEach(function (s) { w[s] = 0.15 + Math.random() * 0.5; });
    w[fav] += 0.9 + ACTUARY[step] * 1.2;
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    odds = w.map(function (x) { return x / sum * 100; });
  }

  // ---------- layout ----------
  var BOX = { x: 20, y: 66, w: 600, h: 112 };
  function ansRect(i) { return { x: i % 2 ? 325 : 20, y: i < 2 ? 192 : 262, w: 295, h: 60 }; }
  function lifeRect(i) { return { x: 380 + i * 82, y: 8, w: 76, h: 34 }; }
  var QUIT = { x: 20, y: 338, w: 230, h: 46 }, NEXT = { x: 420, y: 338, w: 200, h: 46 };
  function inside(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var tst = line ? line + ' ' + w : w; if (ctx.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; });
    if (line) lines.push(line);
    return lines;
  }
  // text that fits a box: shrink the font until the lines fit
  function fitText(text, x, y, w, h, size, weight, color, align) {
    var lines, lh;
    for (; size >= 10; size--) { ctx.font = weight + ' ' + size + 'px ' + FONT; lines = wrap(text, w); lh = size * 1.22; if (lines.length * lh <= h) break; }
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    var y0 = y + h / 2 - (lines.length - 1) * lh / 2, xx = align === 'left' ? x : x + w / 2;
    lines.forEach(function (l, i) { ctx.fillText(l, xx, y0 + i * lh); });
  }
  function bg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12263a'); g.addColorStop(1, '#0a1622');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // a faint rising pension curve
    ctx.strokeStyle = 'rgba(95, 211, 198, 0.08)'; ctx.lineWidth = 3; ctx.beginPath();
    for (var x = 0; x <= W; x += 8) { var y = H - 30 - Math.pow(x / W, 1.8) * 260 - Math.sin(x / 40 + t * 0.6) * 4; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke();
  }
  function button(r, label, fill, color, size) {
    rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill();
    fitText(label, r.x + 8, r.y + 2, r.w - 16, r.h - 4, size || 15, '700', color || '#fff');
  }
  function drawLadder() {
    var x0 = 20, x1 = 360, n = PRIZES.length, gap = 3, w = (x1 - x0 - gap * (n - 1)) / n;
    for (var i = 0; i < n; i++) {
      var x = x0 + i * (w + gap), done = i < step, now = i === step && state !== 'over';
      ctx.fillStyle = done ? '#5fd3c6' : now ? '#f2b134' : 'rgba(255,255,255,0.13)';
      rr(x, 34, w, 8, 3); ctx.fill();
      if (SAFE[i]) { ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 1.5; rr(x - 1, 33, w + 2, 10, 4); ctx.stroke(); }
    }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 17px ' + FONT;
    var s = Math.min(step, n - 1);
    var lbl = 'Kysymys ' + (s + 1) + '/' + n, px = x0 + ctx.measureText(lbl).width + 12;
    ctx.fillText(lbl, x0, 24);
    ctx.fillStyle = '#f2b134';
    ctx.fillText(fmt(PRIZES[s]), px, 24);
    var pw = ctx.measureText(fmt(PRIZES[s])).width;
    if (SAFE[s]) { ctx.fillStyle = '#c9d3df'; ctx.font = '600 11px ' + FONT; ctx.fillText('turvataso', px + pw + 8, 24); }
  }
  function drawLifes() {
    LIFE.forEach(function (l, i) {
      var r = lifeRect(i), on = lifes[i] && state === 'ask';
      rr(r.x, r.y, r.w, r.h, 17);
      ctx.fillStyle = lifes[i] ? (on ? 'rgba(95, 211, 198, 0.22)' : 'rgba(95, 211, 198, 0.12)') : 'rgba(255,255,255,0.05)'; ctx.fill();
      ctx.strokeStyle = lifes[i] ? '#5fd3c6' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = lifes[i] ? '#fff' : 'rgba(255,255,255,0.3)'; ctx.font = '700 12px ' + FONT; ctx.fillText(l.short, r.x + r.w / 2, r.y + 12);
      ctx.fillStyle = lifes[i] ? '#9fe3da' : 'rgba(255,255,255,0.25)'; ctx.font = '600 9px ' + FONT; ctx.fillText(l.sub, r.x + r.w / 2, r.y + 25);
      if (!lifes[i]) { ctx.strokeStyle = 'rgba(230, 73, 128, 0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + r.h - 8); ctx.lineTo(r.x + r.w - 10, r.y + 8); ctx.stroke(); }
    });
  }
  function drawQuestion() {
    rr(BOX.x, BOX.y, BOX.w, BOX.h, 14);
    var g = ctx.createLinearGradient(0, BOX.y, 0, BOX.y + BOX.h); g.addColorStop(0, '#1d3a57'); g.addColorStop(1, '#162d45');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(95, 211, 198, 0.55)'; ctx.lineWidth = 2; ctx.stroke();
    if (state === 'reveal') {
      var ok = result === 'right';
      ctx.fillStyle = ok ? '#5fd3c6' : '#ff6b8b'; ctx.font = '800 18px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(ok ? 'Oikein!' : 'Väärin', BOX.x + 16, BOX.y + 26);
      fitText(cur.e, BOX.x + 16, BOX.y + 34, BOX.w - 32, BOX.h - 40, 15, '500', '#e8eef4', 'left');
    } else fitText(cur.q, BOX.x + 18, BOX.y + 8, BOX.w - 36, BOX.h - 16, 20, '700', '#fff');
  }
  function drawAnswers() {
    var right = rightSlot(), pulse = 0.5 + 0.5 * Math.sin(t * 9);
    for (var s = 0; s < 4; s++) {
      var r = ansRect(s), gone = removed[s];
      var fill = 'rgba(255,255,255,0.08)', stroke = 'rgba(255,255,255,0.25)', txt = '#fff';
      if (gone) { fill = 'rgba(255,255,255,0.03)'; stroke = 'rgba(255,255,255,0.08)'; txt = 'rgba(255,255,255,0.22)'; }
      if (s === sel && state === 'ask') { fill = 'rgba(242, 177, 52, 0.28)'; stroke = '#f2b134'; }
      if (s === sel && state === 'lock') { fill = 'rgba(242, 177, 52, ' + (0.35 + pulse * 0.3) + ')'; stroke = '#f2b134'; }
      if (state === 'reveal' || (state === 'over' && cur)) {
        if (s === right) { fill = 'rgba(95, 211, 198, 0.4)'; stroke = '#5fd3c6'; }
        else if (s === sel) { fill = 'rgba(230, 73, 128, 0.4)'; stroke = '#ff6b8b'; }
      }
      rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
      // letter badge
      ctx.beginPath(); ctx.arc(r.x + 22, r.y + r.h / 2, 13, 0, Math.PI * 2);
      ctx.fillStyle = gone ? 'rgba(255,255,255,0.06)' : 'rgba(242, 177, 52, 0.9)'; ctx.fill();
      ctx.fillStyle = gone ? 'rgba(255,255,255,0.25)' : '#0f1d2b'; ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ABCD'[s], r.x + 22, r.y + r.h / 2 + 1);
      if (!gone) fitText(cur.a[order[s]], r.x + 42, r.y + 4, r.w - 52, r.h - (odds ? 14 : 8), 16, '600', txt, 'left');
      // the actuary's estimate as a bar along the bottom edge
      if (odds && !gone) {
        var bw = (r.w - 52) * odds[s] / 100;
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(r.x + 42, r.y + r.h - 9, r.w - 52, 5, 2); ctx.fill();
        ctx.fillStyle = '#5fd3c6'; rr(r.x + 42, r.y + r.h - 9, Math.max(3, bw), 5, 2); ctx.fill();
        ctx.fillStyle = '#9fe3da'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(Math.round(odds[s]) + ' %', r.x + r.w - 10, r.y + 13);
      }
    }
  }
  function drawBottom() {
    if (state === 'ask') {
      var q = sel === 4;
      button(QUIT, q ? 'Varmasti? Napauta uudelleen' : 'Jää eläkkeelle · ' + fmt(banked()), q ? '#e64980' : 'rgba(255,255,255,0.12)', '#fff', 14);
      ctx.fillStyle = '#c9d3df'; ctx.font = '600 13px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(sel >= 0 && sel < 4 ? 'Napauta uudelleen lukitaksesi vastauksen' : 'Valitse vastaus', W - 20, QUIT.y + QUIT.h / 2);
    } else if (state === 'lock') {
      ctx.fillStyle = '#f2b134'; ctx.font = '700 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Vastaus lukittu…', W / 2, QUIT.y + QUIT.h / 2);
    } else if (state === 'reveal') {
      ctx.fillStyle = '#c9d3df'; ctx.font = '600 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(result === 'right' ? 'Potti: ' + fmt(PRIZES[step]) : 'Turvataso: ' + fmt(safePrize()), 20, NEXT.y + NEXT.h / 2);
      button(NEXT, result === 'right' ? 'Seuraava kysymys ▶' : 'Katso tulos ▶', result === 'right' ? '#5fd3c6' : '#e64980', result === 'right' ? '#0f1d2b' : '#fff', 15);
    }
  }
  function drawIdle() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f2b134'; ctx.font = '900 46px ' + FONT; ctx.fillText('Eläkemiljoona', W / 2, 108);
    ctx.fillStyle = '#fff'; ctx.font = '600 17px ' + FONT; ctx.fillText('15 kysymystä työeläkkeistä. Viimeiset ovat vaikeita myös aktuaareille.', W / 2, 142);
    var rows = [['Taita indeksi', 'poistaa kaksi väärää vastausta'], ['Kysy aktuaarilta', 'antaa arvion, joka epävarmistuu loppua kohti'],
      ['Pyydä eläkeote', 'vaihtaa kysymyksen toiseen samalta portaalta'], ['Jää eläkkeelle', 'lopettaa ja pitää kertyneen potin']];
    rows.forEach(function (r, i) {
      var y = 186 + i * 30;
      ctx.textAlign = 'right'; ctx.fillStyle = '#5fd3c6'; ctx.font = '700 15px ' + FONT; ctx.fillText(r[0], 262, y);
      ctx.textAlign = 'left'; ctx.fillStyle = '#c9d3df'; ctx.font = '500 15px ' + FONT; ctx.fillText(r[1], 276, y);
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#c9d3df'; ctx.font = '500 14px ' + FONT;
    ctx.fillText('Turvatasot: 1 000 € (takuueläke) ja 50 000 € (kertynyt eläke).', W / 2, 322);
    rr(W / 2 - 110, 340, 220, 44, 22); ctx.fillStyle = '#e64980'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 17px ' + FONT; ctx.textBaseline = 'middle'; ctx.fillText('Aloita ▶', W / 2, 362);
  }
  function drawOver() {
    ctx.fillStyle = 'rgba(10, 22, 34, 0.86)'; ctx.fillRect(0, 0, W, H);
    var won = result === 'won';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = won ? '#f2b134' : result === 'retired' ? '#5fd3c6' : '#ff6b8b'; ctx.font = '900 34px ' + FONT;
    ctx.fillText(won ? 'MILJOONA!' : result === 'retired' ? 'Jäit eläkkeelle' : 'Peli päättyi', W / 2, 92);
    ctx.fillStyle = '#fff'; ctx.font = '900 54px ' + FONT; ctx.fillText(fmt(prize), W / 2, 168);
    var lines = won ? ['Miljoona maksetaan työeläkkeenä. Elinaikakerroin pienentää sen,', 'taitettu indeksi pitää huolen lopusta, ja verottaja ottaa osansa.']
      : result === 'retired' ? ['Viisas päätös. Lykkäyskorotusta ei tästä pelistä saa,', 'mutta ei myöskään varhennusvähennystä.']
        : prize ? ['Turvataso piti. ' + (prize === 1000 ? 'Takuueläke on parempi kuin ei mitään.' : 'Kertynyttä eläkettä ei voi menettää.'), 'Oikea vastaus oli: ' + cur.a[cur.c] + '.']
          : ['Turvatasoa ei vielä ollut, joten potti tyhjeni.', 'Oikea vastaus oli: ' + cur.a[cur.c] + '.'];
    ctx.fillStyle = '#c9d3df'; ctx.font = '500 16px ' + FONT;
    lines.forEach(function (l, i) { fitText(l, 40, 196 + i * 26, W - 80, 24, 16, '500', '#c9d3df'); });
    if (best) { ctx.fillStyle = '#9fe3da'; ctx.font = '600 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('Paras tulos: ' + fmt(best), W / 2, 276); }
    if (since(endT) > 0.7) {
      rr(W / 2 - 110, 300, 220, 44, 22); ctx.fillStyle = '#e64980'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 17px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText('Uusi peli ▶', W / 2, 322);
    }
  }
  function draw() {
    ctx.save();
    bg();
    if (state === 'idle') drawIdle();
    else {
      drawLadder(); drawLifes(); drawQuestion(); drawAnswers(); drawBottom();
      if (state === 'over') drawOver();
    }
    ctx.restore();
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    draw();
    requestAnimationFrame(loop);
  }

  // #miljoona-kansi draws a 1600×900 cover picture of the million-euro question for the blog card
  var COVER = location.hash === '#miljoona-kansi';
  function resize() {
    if (COVER) { canvas.width = 1600; canvas.height = 900; ctx.setTransform(2.25, 0, 0, 2.25, 80, 0); draw(); return; }
    var avail = Math.max(240, Math.min(root.querySelector('.miljoona-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  function pick(s) {
    if (state !== 'ask') return;
    if (s < 4 && removed[s]) return;
    if (sel === s) { lock(); return; }
    sel = s; sfx.pick();
  }
  canvas.addEventListener('pointerdown', function (e) {
    var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    canvas.focus({ preventScroll: true });
    if (state === 'idle') { newGame(); return; }
    if (state === 'over') { if (performance.now() - endT > 700) newGame(); return; }
    if (state === 'reveal') { if (since(revealAt) > 0.3) next(); return; }
    if (state !== 'ask') return;
    for (var i = 0; i < 3; i++) if (inside(lifeRect(i), x, y)) { useLife(i); return; }
    for (var s = 0; s < 4; s++) if (inside(ansRect(s), x, y)) { pick(s); return; }
    if (inside(QUIT, x, y)) { pick(4); return; }
    sel = -1;
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'm' || k === 'M') { setSound(!soundOn); return; }
    if (state === 'idle' || (state === 'over' && since(endT) > 0.7)) { if (k === 'Enter' || k === ' ') { e.preventDefault(); newGame(); } return; }
    if (state === 'reveal') { if ((k === 'Enter' || k === ' ') && since(revealAt) > 0.3) { e.preventDefault(); next(); } return; }
    if (state !== 'ask') return;
    var idx = 'abcd'.indexOf(k.toLowerCase()); if (idx < 0) idx = '1234'.indexOf(k);
    if (idx >= 0) { e.preventDefault(); if (sel === idx) lock(); else pick(idx); return; }
    if (k === 'Enter' || k === ' ') { if (sel >= 0) { e.preventDefault(); lock(); } return; }
    var li = 'iko'.indexOf(k.toLowerCase()); if (li >= 0) { e.preventDefault(); useLife(li); return; }
    if (k === 'e' || k === 'E') { e.preventDefault(); pick(4); }
  });
  root.querySelectorAll('[data-ans]').forEach(function (b) {
    b.addEventListener('click', function () { pick(+b.getAttribute('data-ans')); b.blur(); });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.pick(); });
  startBtn.addEventListener('click', function () { newGame(); startBtn.blur(); canvas.focus({ preventScroll: true }); });
  window.addEventListener('resize', resize);

  // Test hook, only active with #miljoona-debug in the URL
  if (location.hash === '#miljoona-debug') {
    window.miljoonaDebug = {
      info: function () { return { state: state, step: step, sel: sel, right: cur ? rightSlot() : null, q: cur && cur.q, lifes: lifes && lifes.slice(), removed: removed && removed.slice(), odds: odds, prize: prize, result: result }; },
      answer: function (s) { pick(s); pick(s); clearTimeout(lockTimer); reveal(); revealAt = 0; return this; },
      jump: function (n) { step = n; ask(); return this.info(); },
      count: function () { return Q.map(function (l) { return l.length; }); }
    };
  }

  if (COVER) {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#0d1b29;overflow:hidden';
    canvas.style.cssText = 'display:block;width:1600px;height:900px'; document.body.appendChild(canvas);
    step = PRIZES.length - 1; lifes = [true, false, true]; used = Q.map(function () { return []; });
    cur = Q[step][0]; order = [0, 1, 2, 3]; removed = [false, false, false, false]; sel = 2; state = 'ask';
    odds = [14, 37, 38, 11]; // the actuary is torn, and the cover gives nothing away
  }
  setSound(soundOn);
  hud();
  resize();
  requestAnimationFrame(loop);
})();
