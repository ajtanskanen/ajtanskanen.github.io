=== Talouspelit ===
Contributors: ajtanskanen
Tags: games, economics, embed, shortcode
Requires at least: 5.0
Requires PHP: 7.0
Stable tag: 1.2.0

Talouspoliittiset selainpelit WordPress-sivuille upotettavina.

== Description ==

Lisäosa sisältää yhdeksän humoristista talouspoliittista selainpeliä blogista https://ajtanskanen.github.io. Pelit toimivat kokonaan lisäosan omista tiedostoista, eivätkä ne lataa mitään ulkopuolisilta palvelimilta.

Jokainen peli näytetään omassa kehyksessään (iframe). Siksi WordPress-teeman tyylit eivät sotke peliä, eikä peli sotke teemaa. Kehys asettaa korkeutensa automaattisesti pelin mukaan, ja pelikenttä mitoitetaan lukijan näytön korkeuden mukaan.

== Installation ==

1. Valitse WordPressin hallinnassa Lisäosat → Lisää uusi → Lataa lisäosa.
2. Valitse tiedosto talouspelit.zip ja paina Asenna nyt.
3. Ota lisäosa käyttöön.
4. Lisää artikkeliin tai sivulle Lyhytkoodi-lohko (Shortcode) ja kirjoita siihen esimerkiksi [talouspeli peli="elakejahti"].

== Pelit ==

[talouspeli peli="fipo-palikat"]      FIPO-palikat: sopeuta 11 miljardia
[talouspeli peli="fipo-palikat-pro"]  FIPO-palikat Pro: mahdoton taso
[talouspeli peli="vm-invaders"]       VM invaders
[talouspeli peli="vaalirata"]         Vaalirata: tie eduskuntaan
[talouspeli peli="tuottavuusloikka"]  Tuottavuusloikka
[talouspeli peli="tupo-tykit"]        TUPO-tykit: työmarkkinoiden kaksintaistelu
[talouspeli peli="elakejahti"]        Eläkejahti: nuori sukupolvi sokkelossa
[talouspeli peli="elakelinna"]        Eläkelinna: nuori etsii eläkeaarrettaan
[talouspeli peli="elakelinna-3d"]     Eläkelinna 3D: zombit tulevat silmille

[talouspeli peli="lista"] näyttää listan kaikista peleistä ja niiden lyhytkoodeista.

== Asetukset ==

korkeus: kiinteä korkeus pikseleinä, esim. [talouspeli peli="vaalirata" korkeus="700"]. Ilman tätä korkeus säätyy automaattisesti.
leveys: "leveä" tai "koko" levittää pelin tekstipalstaa leveämmäksi teemoissa, jotka tukevat leveitä lohkoja. Esim. [talouspeli peli="tupo-tykit" leveys="leveä"]

Pelin sivupaneeli asettuu pelikentän viereen, jos tilaa on tarpeeksi. Kapeassa tekstipalstassa se asettuu kentän alle.

== Ilman lisäosaa ==

Kansion games/ voi myös kopioida mille tahansa palvelimelle sellaisenaan. Silloin pelin voi upottaa tavallisella iframella:

<iframe src="https://oma-palvelin.fi/games/elakejahti.html" style="width:100%;height:900px;border:0"></iframe>

Automaattinen korkeus vaatii lisäksi host.js-skriptin ja class="talouspeli" iframeen.

== Changelog ==

= 1.2.0 =
* Uusi peli: Eläkelinna 3D.

= 1.1.0 =
* Uusi peli: Eläkelinna.

= 1.0.0 =
* Ensimmäinen versio: seitsemän peliä.
