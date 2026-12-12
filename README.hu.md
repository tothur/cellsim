# A sejt mélyén

Nyisd meg az [A sejt mélyén](https://tothur.github.io/cellsim/#hu) című játékot egy WebGL 2-t támogató böngészőben, bekapcsolt hardveres gyorsítással. A játékhoz nincs szükség internetkapcsolatra. Induláskor egy mitokondrium van a célkeresztben. Az első szimulált Raman-spektrum felvételéhez nyomd meg a **szóközt**.

A felső eszköztáron és a menükben az **EN** és a **HU** gombbal válthatsz nyelvet. A hajó helyzete, a kameranézet, a kijelölt célpont és a mérési napló nyelvváltáskor megmarad. Ha a böngésző engedélyezi a helyi adattárolást, a játék megjegyzi a választásodat.

## Irányítás

| Billentyű vagy művelet | Hatás |
| --- | --- |
| W / S | Gyorsítás / fékezés, majd hátramenet. Ha elengeded a gombot, a hajó fokozatosan megáll. |
| Shift + W | Nagyobb sebesség |
| A / D vagy ← / → | Fordulás balra / jobbra |
| ↑ / ↓ | A hajóorr emelése / süllyesztése |
| Q / E | Merülés / emelkedés az orr irányának megváltoztatása nélkül |
| Y / X | Oldalazás balra / jobbra magyar billentyűzeten. Angol kiosztáson a Z / X gombpár használható. |
| C vagy kameraikon | Nézetváltás |
| 1 / 2 / 3 / 4 | Követőnézet / oldalnézet / felülnézet / belső nézet |
| Húzás a jobb egérgombbal vagy az Option gomb nyomva tartásával | A kamera forgatása a tengeralattjáró körül. A C gombbal visszatérhetsz a követőnézethez. |
| Húzás | Kormányzás vízszintesen és függőlegesen |
| Görgő vagy + / − | Nagyítás / kicsinyítés. Ha követőnézetben nagyítasz, a kamera szabadon forgathatóvá válik. |
| Kattintás vagy érintés | Mérés a kiválasztott pontban, bármelyik nézetben |
| Szóköz vagy Mérés indítása | Az előtted lévő célpont vizsgálata vagy a kijelölt célpont újbóli mérése |
| Ő / Ú vagy Réteg | Az azonos látóirányba eső minták közötti váltás. Angol billentyűzeten a [ és ] gomb használható. |
| V vagy Citoszol | A környező citoszol vizsgálata |
| Esc vagy Követés vége | A kijelölés törlése. A műszer ismét előre céloz. |
| N | Fordulás a következő célpont felé |
| Tab vagy Napló | A hat célpont listája. A hajó a kiválasztott célpont felé fordul. Rövid leírást is kapsz róla. |
| L | Fényszórók be- és kikapcsolása |
| H / P | Súgó / szünet |
| F / R | Műszerek elrejtése vagy megjelenítése / visszatérés a kezdőpontra a mérési napló megőrzésével |

A bal karral előre, hátra és oldalra haladhatsz. A gyorsmenethez told teljesen előre. A jobb karral kormányozhatsz, a nyilakkal emelkedhetsz és merülhetsz. Koppintással mérhetsz, két ujjal nagyíthatsz és kicsinyíthetsz. Az iránytűn az északi irányt a játékban önkényesen jelöltük ki.

## A sejthártya közelről

Az **M** billentyűvel vagy a **Sejthártya** gombbal megállíthatod a játékot, és megnyithatod a sejthártya nagyított térbeli metszetét. Húzással forgathatod, a görgővel nagyíthatod. A részletek leírásához kattints a modellen látható összetevőkre vagy a jelmagyarázat elemeire. A középső ioncsatorna metszetén az ionok áthaladását is láthatod. A méretarányok, a színek és a mozgások a szemléltetést szolgálják. Az **M** vagy az **Esc** billentyűvel térhetsz vissza a hajóhoz. [A sejthártya szerkezete](https://www.ncbi.nlm.nih.gov/books/NBK9928/)

## Mit látsz a sejtben?

A modell egy körülbelül 24 × 18 × 24 µm méretű emberi sejtet ábrázol. Az ibolyaszínű maghártyán magpórusok láthatók. A sejtmag belsejében a kromatint és a sejtmagvacskát figyelheted meg. A magpórusokon keresztül mindkét irányban zajlik az anyagforgalom a sejtmag és a citoszol, vagyis a sejtplazma vízben gazdag alapállománya között.

A türkizkék mikrotubulusok mentén motorfehérjék szállítják a transzportvezikulákat. Ezek a membránnal határolt, apró sejtalkotók többek között fehérjéket és lipideket juttatnak el a sejt egyik részéből a másikba. A durva felszínű endoplazmatikus retikulum (ER) kék lemezeinek felszínén riboszómák ülnek. A rózsaszín, egymás fölött elhelyezkedő, lapos membránzsákok a Golgi-készülék ciszternái. A róluk lefűződő apró vezikulákat is láthatod. Az aranyszínű gömbök lipidcseppek. A mitokondriumok külső membránját áttetszővé tettük, hogy láthatók legyenek a belső membrán redői, a kriszták.

A modellben a színek, az átlátszóság, a zsúfoltság, a mozgások és az apró részletek méretarányai a szemléltetést szolgálják. A szállítási útvonalak előre meghatározottak és ismétlődnek. A tengeralattjáró mozgása és a műszer hatótávolsága a játék része. A nagyobb sejtalkotók határát a játék közelítőleg veszi figyelembe, a finomabb szerkezeteken át lehet haladni.

### Mit érdemes közelebbről megnézni?

- Kattints egy mitokondriumra, majd a **Réteg** gombbal válaszd ki a belső membránt, a krisztákat vagy a mátrixot. A lemezes kriszták keskeny nyakakkal kapcsolódnak a belső membrán többi részéhez. A peremükön párokba rendeződött ATP-szintázok sorakoznak. Az enzim nevét a játék a modellből ismeri, a fehérjékre jellemző Raman-sávok alapján önmagában nem azonosítható. [A kriszták és az ATP-szintáz elrendeződése](https://pmc.ncbi.nlm.nih.gov/articles/PMC11412358/)
- A maghártya két membránját magpórusok hidalják át. A modellben a pórusok nagyítva láthatók. A gyűrűkben nyolcszor ismétlődik ugyanaz a szerkezeti egység. [A maghártya és a magpórusok szerkezete](https://pmc.ncbi.nlm.nih.gov/articles/PMC11834525/)
- Az endoplazmatikus retikulum lemezei elágazó csőhálózattal és a maghártya külső membránjával állnak kapcsolatban. A játék a kapcsolódásokat szemlélteti, a belső térben zajló áramlást nem szimulálja. [Az ER hálózata](https://pmc.ncbi.nlm.nih.gov/articles/PMC8355327/)
- Kövess egy transzportvezikulát, és figyeld meg a motorfehérje felváltva lépő fejeit. A modellben a mikrotubulusok falát 13 párhuzamos protofilamentum alkotja. A csövek átmérőjét, az alegységeket és a motorfehérjék lépéseit a láthatóság kedvéért felnagyítottuk. [A mikrotubulusok és a kinezin](https://pmc.ncbi.nlm.nih.gov/articles/PMC3093571/)

A játék a képfrissítés üteméhez igazítja a felbontást, amely megfelelő kijelzőn akár 8,29 millió képpont is lehet. A részleteket a görgővel nagyíthatod ki.

## A hajócsavar keltette áramlás

Válts oldalnézetre a **2** gombbal, majd tartsd lenyomva a **W** gombot. Figyeld meg, hogyan sodorja magával az áramlás a közeli részecskéket. Ha az **S** gombot a megállás után is nyomva tartod, a hajócsavar forgásiránya megfordul, és a részecskék a hajófar felé mozdulnak.

A fénylő pontok az áramlást szemléltetik. A hajócsavar tengelyével párhuzamos áramláshoz a tengely körüli forgás társul. Mindkét hatás gyengül a távolsággal. A szabad részecskék és vezikulák az áramlással sodródnak. A motorfehérjékhez kapcsolódó transzportvezikulák a mikrotubulusok mentén haladnak. A játék egyszerűsített áramlási modellt használ, a valódi citoszol összetett mechanikai tulajdonságait csak részben jeleníti meg.

## A minta kiválasztása

Bármilyen távolságból rákattinthatsz a vizsgálandó részletre. A **Réteg** gombbal egyazon látóirány mentén másik célpontot is választhatsz, például az ER felszínén ülő riboszómát, a mitokondrium belsejét vagy egy vezikula tartalmát. A listában minden célponttípus egyszer szerepel. Ha a látóirányban csak a távoli sejthártya látszik, a műszer először a citoszolt jelöli ki. A sejthártyát a következő rétegben éred el.

A műszer a kijelölés törléséig követi a mozgó célpontot is. A mérési naplóban hat célpont szerepel. Elég egy részletüket megvizsgálnod. Ha például egy krisztát választasz ki, a játék a mitokondrium vizsgálatát is rögzíti. A további mintákat szabadon vizsgálhatod. A tengeralattjáró alkatrészeinél a játék az anyag vagy az alkatrész nevét jeleníti meg, mivel ezekhez nincs referenciaspektrum.

## A Raman-spektrum értelmezése

A szimulált Raman-spektrométer gerjesztő lézerének hullámhossza 785 nm, ami a közeli infravörös tartományba esik. A játékban látható zöld vonal a célzást segíti.

A grafikon vízszintes tengelyén a Raman-eltolódás 650 és 1800 cm⁻¹ közötti tartománya látható. A Raman-eltolódás a gerjesztő fény és a rugalmatlanul szórt fény hullámszámának különbsége. A függőleges tengely a szimulált intenzitást mutatja önkényes egységekben.

A játék a sejtmodellből ismeri a célpont nevét. A spektrumot az adott mintához rendelt jellemző sávokból, szimulált intenzitásokból és zajból állítja elő. Különböző molekulák sávjai átfedhetnek. A sávok együttesen utalhatnak egyes molekulacsoportok jelenlétére, de a játékban látható spektrumból önmagában nem lehet egyértelműen azonosítani a sejtalkotót vagy a keverék minden összetevőjét.

### Szakirodalom

- [Semmelweis Egyetem – Sejttan jegyzet, a Golgi-készülék és a vezikuláris transzport](https://gsi.semmelweis.hu/files/ebook/Sejttan_jegyzet_2023_v2.pdf#page=67)
- [Cooper – A mikrotubulusokhoz kapcsolódó motorfehérjék és a sejten belüli mozgás](https://ncbi.nlm.nih.gov/books/NBK9833/)
- [Raman-sávok értelmezése élő sejtekben](https://www.mdpi.com/2076-3921/11/3/573)
- [Az emberi sejt Raman-térképe](https://pmc.ncbi.nlm.nih.gov/articles/PMC12332844/)

## A játék újraépítése

A sejt és a sejten belüli mozgások kódja a `src/bio.js`, a tengeralattjáróé a `src/sub.js`, a kameráé a `src/views.js`, az áramlásé a `src/flow.js` fájlban található. A mintaválasztást a `src/scanner.js`, a műszert és a hajó irányítását a `src/game.js` kezeli. A felület sablonja a `src/index.html`, a magyar szövegek a `src/index.html`, a `src/hu.js` és az egyes felületeket kezelő modulok fájljaiban találhatók.

Az `npm ci`, majd az `npm run build` parancs futtatásával elkészül a kétnyelvű `index.html` fájl.
