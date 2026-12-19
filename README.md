# Radar

Český prohlížeč binárních dopravních měření GRS. Tabulka, grafy i export fungují lokálně v prohlížeči. Aplikace nepoužívá externí knihovny, neposílá soubory na server a po obnovení stránky se vrátí k umělé ukázce.

## Spuštění

1. Na GitHubu otevřete [index.html](./index.html) a klikněte na **Download raw file** (ikona stažení). Případně stáhněte [celý projekt jako ZIP](https://github.com/mart-arch/radar/archive/refs/heads/main.zip) a rozbalte ho.
2. Otevřete stažený soubor `index.html` v aktuální verzi prohlížeče Chrome, Edge, Firefox nebo Safari. Není potřeba nic instalovat.
3. Klikněte na **Otevřít GRS** nebo do okna přetáhněte jeden soubor. Po načtení zmizí označení ukázkových dat. Při chybě zůstanou předchozí výsledky na obrazovce.
4. Upravte limit podle měřeného místa. Výchozí hodnota 50 km/h je nastavení aplikace.

## Co lze zobrazit

- **Přehled** ukazuje počet měření, průměr, medián, minimum, maximum, V85, podíl nad limitem a změnu rychlosti. V prvním grafu přepnete přes jeho název mezi intenzitou provozu a vývojem rychlosti po hodinách nebo dnech. Následuje histogram a přehled podle dne v týdnu a hodiny.
- **Tabulka** nabízí řazení kliknutím na záhlaví, výběr velikosti stránky a přímý přechod na její číslo. U každého měření uvidíte také blok, pozici v souboru a původní bajty.
- **Soubor** ukazuje všechny bloky, časové značky a délku koncové výplně bez ohledu na filtry.
- **Další filtry** umožňují vybrat den v týdnu, čas (i přes půlnoc), rozmezí rychlostí, překročení limitu a vynechání nejistých časů. Pro návrat ke všem řádkům použijte **Obnovit**.
- **Export CSV** uloží všechny vybrané řádky v aktuálním řazení včetně těch na dalších stránkách. Používá UTF-8 s BOM a středník pro český Excel.

## Interpretace

V1 je vstupní rychlost, V2 výstupní. Rychlosti se uvádějí v km/h. Při přepnutí na V2 se z výběru vyřadí měření bez V2. Pokles je vypočtený jako V1 − V2 pouze pro úplné dvojice. Záporný pokles je zrychlení. V85 odpovídá hodnotě na pořadí zaokrouhleném z 0,85 × počet měření nahoru ve vzestupně seřazených datech. Překročení se počítá pro hodnoty striktně vyšší než limit.

Graf po hodinách sdružuje stejnou hodinu všech vybraných dní. Denní graf ukazuje dny s vybranými záznamy. Části dní a výpadky záznamu mohou ovlivnit počty. Jedno vozidlo může mít více měření.

Význam veličin popisuje [česká příručka GR36/GR48, str. 13–15](https://vseproobce.cz/wp-content/uploads/2025/11/NavodkobsluzeGR36-GR48.pdf) a [ukázka GRS 5.2, str. 8](https://webmium.blob.core.windows.net/users/112818/assets/58fd84d68da28fc4af9cea1c6d848c88/navodgr33lgr33clgr33salugr33calu.pdf).

## Podporovaný formát a omezení

Čtečka vychází z jednoho vzorku a pracuje s pětibajtovými záznamy. Rozložení bajtů a přiřazení směru jsou odvozené. Jiné varianty GRS mohou vyžadovat úpravu. Před vyhodnocením jednotlivých směrů ověřte jejich přiřazení podle známého měření z daného přístroje. Velikost vstupu je omezena na 10 MiB.

| Záznam | Výklad |
| --- | --- |
| Začíná FE nebo FF | Poslední bit prvního bajtu a horní čtyři bity druhého tvoří den, dolní čtyři bity měsíc. Další bajty nesou rok od 2000, hodinu a minutu. |
| Měření | Dva bajty počítají minuty od časové značky (big-endian), následuje V1, V2 a příznak směru. FF v poli V2 značí chybějící hodnotu. Předpokládaný směr je FF k radaru a 7F od radaru. |
| Koncové 1A | Výplň souboru se vynechá. |

Časy používají kalendář přístroje bez přepočtu časového pásma. U resetované úvodní značky 01.01.2000 00:00 se od závěrečné značky odečte minutový posun posledního měření. Takto získaný čas je odhad. Hvězdička v tabulce značí odhad nebo časový nesoulad. Pokud chybí obě použitelné značky, čtečka blok odmítne. Poslední blok s platným začátkem může zůstat otevřený.

## Testy

Pro vývoj stačí Node.js 20 nebo novější. V kořeni projektu spusťte `node --test radar.test.cjs`. Testy načítají kód přímo z HTML a používají uměle vytvořené záznamy. Vlastní soubory GRS a exporty CSV ponechte mimo veřejný repozitář.
