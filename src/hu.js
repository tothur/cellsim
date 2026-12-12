// The numerical peak data and the six survey IDs are shared across editions.
export function magyarMintak(samples){
 const survey=[
  ['Sejtmag','DNS és RNS',
   'A 785 cm⁻¹ körüli sávhoz a pirimidingyűrűk rezgései, az 1094 cm⁻¹ körülihez a foszfátcsoportok rezgései járulnak hozzá. Mindkét sáv megjelenhet a DNS és az RNS spektrumában is.',
   'A magpórusok fehérjekomplexei szabályozzák a sejtmag és a citoszol közötti anyagforgalmat. A pórusok gyűrűiben nyolcszor ismétlődik ugyanaz a szerkezeti egység.'],
  ['Mitokondrium','Membránlipidek és fehérjék',
   'Az 1445 cm⁻¹ körüli sáv a CH₂-csoportok deformációs rezgéseire jellemző. Az 1655 cm⁻¹ körüli jelhez a fehérjék amid I sávja és a telítetlen lipidek C=C kötéseinek vegyértékrezgése is hozzájárulhat.',
   'A mitokondrium belső membránjának redői a kriszták. Figyeld meg a peremükön párokba rendeződő ATP-szintázokat.'],
  ['Durva felszínű ER','RNS és fehérjék',
   'A 785 cm⁻¹ körüli sáv nukleinsavakra, az 1003 cm⁻¹ körüli sáv a fehérjékben lévő fenilalaninra utal. A riboszómák RNS-ből és fehérjékből épülnek fel.',
   'A durva felszínű endoplazmatikus retikulumhoz (ER) kötődő riboszómák többek között membránfehérjéket és szekréciós fehérjéket szintetizálnak.'],
  ['Golgi-készülék','Kolintartalmú foszfolipidek',
   'A 720 cm⁻¹ körüli sáv a kolinra, az 1445 cm⁻¹ körüli sáv a CH₂-csoportokra jellemző. Együtt például foszfatidil-kolin jelenlétére utalhatnak.',
   'A Golgi-készülék módosítja és rendeltetési helyük szerint szétválogatja a fehérjéket és a lipideket. A Golgi-készülékről lefűződő vezikulák szállítják őket tovább.'],
  ['Lipidcsepp','Észterkötést tartalmazó lipidek',
   'Az 1445 cm⁻¹ körüli sáv a CH₂-csoportokra, az 1742 cm⁻¹ körüli sáv az észterek karbonilcsoportjára utal. Ilyen jelet adhatnak a trigliceridek és a koleszterinészterek is.',
   'A lipidcsepp belsejében semleges lipidek halmozódnak fel. A felszínét egyetlen foszfolipidréteg borítja.'],
  ['Mikrotubulus','Fehérjék',
   'Az 1003 cm⁻¹ körüli sáv a fenilalaninra jellemző. Az 1655 cm⁻¹ körüli jelhez az amid I rezgés is hozzájárulhat. A két sávból még nem derül ki, hogy a minta tartalmaz-e tubulint.',
   'A modellben a mikrotubulusok falát 13 párhuzamos, tubulinból felépülő protofilamentum alkotja. Figyeld meg, ahogy a motorfehérjék vezikulákat szállítanak a mikrotubulusok mentén.']
 ];
 survey.forEach((text,i)=>samples[i].splice(0,4,...text));
 const names={
   proteasome:'26S proteaszóma',endosome:'Korai endoszóma',lysosome:'Lizoszóma',
   mrna:'Hírvivő RNS (mRNS)',peptide:'Növekvő polipeptidlánc',
   linker:'Membránhorgony',channel:'Membráncsatorna',synthase:'ATP-szintáz',smooth:'Az ER csőhálózata',envelope:'A maghártya belső membránja',boundary:'A mitokondrium belső membránja',
   pore:'Magpóruskomplex',motor:'Motorfehérje',cortex:'Sejtkérgi filamentum',cargo:'A vezikula tartalma',
   protein:'Fehérjerészecske',export:'A magpóruson áthaladó részecske',matrix:'A mitokondrium mátrixa',
   membrane:'Sejthártya',vesicle:'Transzportvezikula',bud:'Golgi-vezikula',free:'Szabadon mozgó vezikula',
   chromatin:'Kromatin',ribosome:'Riboszóma',nucleolus:'Sejtmagvacska',
   crista:'Mitokondriális kriszta',surface:'A mitokondrium külső membránja',
   cytosol:'Citoszol',hull:'Hajótest',glass:'Optikai üveg',metal:'A tengeralattjáró szerelvénye'
 };
 const protein=['Fehérjék','Az 1003 cm⁻¹ körüli fenilalaninsáv és az 1655 cm⁻¹ körüli amid I sáv fehérjék jelenlétére utal. A fehérje típusa ezekből a sávokból nem állapítható meg.'];
 const vehicle=['A tengeralattjáró része','A modell ehhez az anyaghoz nem tartalmaz referenciaspektrumot.'];
 const from=i=>survey[i].slice(1,3);
 const types={
   proteasome:['Fehérjekomplex','A szabályozó részecske eltávolítja az aranyszínű ubikvitinláncot, és kitekeri a fehérjét. A proteaszóma belsejében a fehérje rövid peptidekre bomlik. A Raman-sávok önmagukban nem azonosítják a proteaszómát.'],
   endosome:[survey[1][1],'A zöld jelölők a membrán újrahasznosításának útját mutatják. A narancssárga részecskék az érő endoszómában maradnak. A membrán Raman-sávjai önmagukban nem azonosítják az endoszómát.'],
   lysosome:[survey[1][1],'A lizoszóma savas belsejében enzimek bontják kisebb egységekre a nagy molekulákat. Az animáció ezt a folyamatot szemlélteti. A sávokból nem határozható meg a pH.'],
   mrna:['RNS','Ezen az mRNS-en több riboszóma halad ugyanabba az irányba. A szimulált sávok alapján az mRNS önmagában nem különíthető el más RNS-típusoktól.'],
   peptide:['Aminosavakból álló lánc','A riboszóma aminosavakat kapcsol össze polipeptidlánccá. A sematikus spektrumból az aminosavak sorrendje nem állapítható meg.'],
   linker:['Kapcsolat a sejtvázzal','Kapcsolófehérjék rögzítik a sejtkéreg aktinhálózatát a sejthártyához. A Raman-sávokból nem derül ki, pontosan melyik fehérjéről van szó.'],
   channel:['Csatornafehérje','A lipid kettősrétegen átívelő csatornafehérje pórusán csak bizonyos ionok vagy molekulák juthatnak át. A csatorna nevét a játék a modellből ismeri.'],
   synthase:['Fehérjék','A sávokból önmagukban nem azonosítható az ATP-szintáz. A modellben az enzimek párokba rendeződve sorakoznak a kriszták peremén. Katalitikus fejük a mátrix felé néz.'],
   smooth:[survey[1][1],'A szimulált spektrumban lipidek és fehérjék is adnak jelet. Az ER elágazó csőhálózata összeköti a lemezes részeket a maghártya külső membránjával.'],
   envelope:[survey[1][1],'A lipidek és fehérjék sávjai átfedhetnek. A maghártya külső és belső membránja a magpórusoknál összefügg egymással.'],
   boundary:[survey[1][1],'Ezek a sávok más membránokra is jellemzőek. A kriszták keskeny nyakakon keresztül kapcsolódnak a mitokondrium belső membránjának többi részéhez.'],
   pore:protein,motor:protein,cortex:protein,cargo:protein,protein,export:protein,matrix:protein,
   membrane:[survey[3][1],'A két lipidréteg között a hidrofób láncok néznek egymás felé. A 720 és 1445 cm⁻¹ körüli sávok kolintartalmú lipidekre utalhatnak. Az M gombbal megnézheted a keresztmetszetet.'],vesicle:from(3),bud:from(3),free:from(3),chromatin:from(0),ribosome:from(2),
   nucleolus:['RNS és fehérjék','A 785 és az 1003 cm⁻¹ körüli sávok nukleinsavak és fehérjék jelenlétére utalnak. A sejtmagvacskában zajlik a riboszomális RNS feldolgozása és a riboszomális alegységek összeszerelése.'],
   crista:from(1),surface:from(1),
   cytosol:['Oldott fehérjék','A citoszol a sejtplazma vízben gazdag alapállománya. A szimulált spektrumban az oldott fehérjék gyenge sávjai láthatók.'],
   hull:vehicle,glass:vehicle,metal:vehicle
 };
 for(const id of Object.keys(samples).filter(k=>Number.isNaN(Number(k)))){
   if(!names[id]||!types[id])throw Error('Missing Hungarian sample '+id);
   samples[id].splice(0,3,names[id],...types[id]);
 }
}

export const iranyitas=[
 ['W / S','Gyorsítás / fékezés, majd hátramenet'],['Shift + W','Nagy sebesség'],
 ['Y / X','Oldalazás balra / jobbra'],['C vagy 1–4','Követőnézet, oldalnézet, felülnézet, belső nézet'],
 ['Jobb gomb + húzás','A kamera forgatása a hajó körül. A C gombbal visszatérhetsz a követőnézethez.'],
 ['Húzás','Kormányzás'],['A / D','Fordulás balra / jobbra'],['↑ / ↓','A hajóorr emelése / süllyesztése'],
 ['Q / E','Merülés / emelkedés'],['Kattintás vagy érintés','Mérés a kiválasztott pontban'],
 ['Görgő vagy + / −','Nagyítás / kicsinyítés'],['M','A sejthártya nagyított metszete'],['Szóköz','Mérés indítása vagy megismétlése'],
 ['Ő / Ú','Előző / következő réteg'],['V / Esc','A citoszol vizsgálata / kijelölés törlése'],
 ['N / Tab','Következő célpont / mérési napló'],['L / P','Fényszórók / szünet'],['F / R','Műszerek elrejtése vagy megjelenítése / vissza a kezdőpontra']
];
export const helpHU='<p>Ha elengeded a gyorsítógombot, a hajó lelassul. A bal karral előre, hátra és oldalra haladhatsz. A gyorsmenethez told teljesen előre. A jobb karral kormányozhatsz, a nyilakkal emelkedhetsz és merülhetsz. Koppintással mérhetsz, két ujjal nagyíthatsz és kicsinyíthetsz. A kamera ikonjával nézetet válthatsz.</p><p>A műszer nézetváltáskor is követi a kijelölt célpontot. A Követés vége gombbal újra előre célozhatsz. Magyar billentyűzeten az Y, angol kiosztáson a Z gombbal oldalazhatsz balra. Angol kiosztáson a [ és ] gombbal válthatsz réteget.</p><p>A kék és lila színű, hordó alakú proteaszómák fehérjéket bontanak le. Keresd a zöld korai endoszómákat és a rózsaszín lizoszómákat. A rózsaszín mRNS-szálakon több riboszóma is készít egy-egy polipeptidláncot. Figyeld meg a mikrotubulusok mentén haladó transzportvezikulákat, a magpórusokon mindkét irányban áthaladó részecskéket és a hajócsavar keltette áramlást. Az emberi sejt modellje körülbelül 24 µm széles. A színek, az átlátszóság, a mozgások és az apró részletek méretarányai a szemléltetést szolgálják. A Raman-spektrumok szimuláltak.</p>';
