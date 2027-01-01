/* Żaropył — moduł JS 4b/22: 04b-decisions.js
   drzewo decyzji kampanii: rozgałęzienia misji, decyzje po misjach
   i wydarzenia w trakcie misji, reputacja frakcji i trwałe modyfikatory
   kolejnych misji. Kampania nie jest linią: akty II i III mają gałęzie
   równoległe (kolejność wyboru gracza), a każda decyzja zmienia start,
   zagrożenia albo daninę następnych misji. Stan drzewa zapisuje się
   razem z postępem kampanii (CAMP.decisions / CAMP.rep). */
"use strict";
var FACTIONS={
  senior:{name:'Senior Auron',icon:'☀',desc:'lenno, danina i honor'},
  gildia:{name:'Gildia kupców',icon:'✦',desc:'kontrakty, zapasy i budulec'},
  lud:   {name:'Lud Tharune',icon:'⌂',desc:'morale, ludzie i wolne miasto'},
  talu:  {name:'Talu spod popiołu',icon:'◉',desc:'cisza, echo i przymierze'}
};
/* decyzje po ukończeniu misji: 3 gałęzie (finał 4), część wymaga
   stylu ukończenia misji (cisza, brak kradzieży, powaleni banici)
   albo reputacji. mods działają na WSZYSTKIE kolejne misje kampanii. */
var DECISIONS={
 'po-m1':{who:'lira',title:'Pierwsza danina, pierwszy wybór',
  text:'Lira Voss waży żaropył i patrzy na ciebie znad księgi: „Senior pyta, jakim kasztelanem będziesz. Hojnym dla tronu, dla ludzi — czy takim, co słucha popieliska?”',
  options:[
   {id:'tron',title:'Danina ponad miarę',desc:'Obiecaj seniorowi więcej w kolejnych misjach. Tron odwdzięcza się budulcem na start.',rep:{senior:2,gildia:1},mods:{goal:5,stone:10}},
   {id:'ludzie',title:'Zapas dla ludzi',desc:'Zatrzymaj część zapasów w lennie. Poddani zapamiętają, kto ich karmił.',rep:{lud:2},mods:{food:12,morale:4}},
   {id:'nasluch',title:'Nasłuch popielisk',desc:'Każ wieżom rosy grać ciszej. Pod popiołem coś odpowiada rytmem.',rep:{talu:1,lud:1},mods:{noiseMul:0.94}}]},
 'po-m2':{who:'elowen',title:'Ogród albo spichlerz seniora',
  text:'Matka Elowen zamyka kronikę doliny: „Dolina rosy może karmić lenno, płacić seniorowi — albo uczyć nas ciszy. Wybierz, kasztelanie, bo ryjowiec słucha każdej decyzji.”',
  options:[
   {id:'cisza',title:'Pieśń ciszy',desc:'Twoi ludzie nauczyli się pracować bez budzenia bestii. Hałas rośnie wolniej już na zawsze.',rep:{talu:2},mods:{noiseMul:0.90,wormCalm:0.15},reqPerf:{kind:'quiet',n:70,label:'ukończ misję z hałasem poniżej 70%'}},
   {id:'cysterny',title:'Cysterny seniora',desc:'Woda z doliny płynie do zapasów lenna. Kolejne misje zaczynasz z pełniejszymi zbiornikami.',rep:{senior:1,gildia:1},mods:{water:16}},
   {id:'ogrod',title:'Ogród dla poddanych',desc:'Rozdaj żywność i otwórz dolinę osadnikom. Morale rośnie, spichlerze też.',rep:{lud:2},mods:{food:10,morale:5}}]},
 'po-m3':{who:'lira',title:'Równiny, banici i kontrakt',
  text:'„Równiny oddały daninę” — mówi Lira. „Teraz zdecyduj: kontrakt Gildii, okup dla Seweryna, czy mur, który powie banitom: nie.”',
  options:[
   {id:'kontrakt',title:'Kontrakt Gildii',desc:'Składy nietknięte, więc Gildia płaci z góry budulcem. W zamian daniny rosną.',rep:{gildia:2},mods:{stone:16,goal:5},reqPerf:{kind:'noStolen',n:0,label:'ukończ misję bez żadnej kradzieży'}},
   {id:'okup',title:'Okup dla Seweryna',desc:'Zapłać banitom częścią przyszłej daniny. Najazdy przychodzą później i rzadziej.',rep:{lud:1},mods:{raidDelay:45,raidGap:20,goal:5}},
   {id:'mur',title:'Mur i wieże',desc:'Budulec na obronę i jasny sygnał dla popielisk. Banici zwlekają dłużej.',rep:{senior:1,lud:1},mods:{raidDelay:25,stone:8}}]},
 'po-m4':{who:'tomasz',title:'Groble Tomasza',
  text:'Tomasz z Ciosu wyciera ręce o fartuch: „Wyspy połączone, kasztelanie. Mogę wyszkolić terminatora, oddać groble kupcom — albo osadnikom. Twoje słowo.”',
  options:[
   {id:'terminator',title:'Terminator budowniczego',desc:'Tomasz szkoli pomocnika. Budowa kolejnych misji idzie wyraźnie szybciej.',rep:{lud:1},mods:{builderMul:1.18}},
   {id:'kupcy',title:'Groble kupieckie',desc:'Gildia płaci za przejścia między wyspami budulcem i żywnością na start.',rep:{gildia:2},mods:{stone:14,food:8}},
   {id:'osadnicy',title:'Wyspy dla ludzi',desc:'Nowi osadnicy na wschodniej wyspie: dodatkowy tragarz w każdej kolejnej misji.',rep:{lud:2},mods:{porters:1,morale:3}}]},
 'po-m5':{who:'auron',title:'Granica i przywileje',
  text:'Głos Aurona z orbity: „Warsztaty granicy są twoje na stałe, kasztelanie — w każdej kolejnej misji. Pytanie brzmi, komu będą służyć.”',
  options:[
   {id:'warsztaty',title:'Warsztaty seniora',desc:'Granica pracuje dla tronu: szybsza budowa i budulec na start kolejnych misji.',rep:{senior:2},mods:{builderMul:1.12,stone:12}},
   {id:'przywilej',title:'Przywilej Gildii',desc:'Kupcy dostają pierwszeństwo w składach i płacą zapasami. Daniny rosną.',rep:{gildia:2},mods:{goal:5,water:14,food:14}},
   {id:'wolne',title:'Wolne miasto',desc:'Granica rządzi się sama. Ludzie przychodzą chętniej, senior patrzy krzywo.',rep:{lud:2,senior:-1},mods:{morale:6,porters:1}}]},
 'po-m6':{who:'seweryn',title:'Kanion po bitwie',
  text:'Z popielisk wraca tylko echo śmiechu Seweryna. Kanion jest twój — zdecyduj, czy będzie twierdzą, drogą rozejmu, czy rynkiem Gildii.',
  options:[
   {id:'glowa',title:'Polowanie na Seweryna',desc:'Garnizon ściga banitów w popieliskach. Najazdy słabną na długo.',rep:{senior:2,lud:1},mods:{raidGap:25,raidDelay:30},reqPerf:{kind:'raiders',n:4,label:'powal co najmniej 4 banitów w tej misji'}},
   {id:'rozejm',title:'Rozejm z banitami',desc:'Seweryn dostaje część daniny i zostawia składy w spokoju. Rzadsze najazdy, większa danina.',rep:{lud:1,gildia:1},mods:{raidGap:35,goal:5}},
   {id:'rynek',title:'Kanion Gildii',desc:'Kupcy płacą budulcem za przełęcz. Banici, wściekli, przychodzą wcześniej.',rep:{gildia:2},mods:{stone:18,raidDelay:-15}}]},
 'po-m7':{who:'kazimir',title:'List od Kazimira',
  text:'Baron pisze własnoręcznie: „Przegrałem wyścig, nie wojnę. Możemy się bić honorowo, handlować — albo zapytaj swoich ludzi, kogo wolą.”',
  options:[
   {id:'honor',title:'Pojedynek honorowy',desc:'Senior docenia honor: Kazimir ściga się wolniej, a twój kasztelan zaczyna kolejne misje silniejszy.',rep:{senior:2},mods:{rivalMul:0.92,heroLvl:1}},
   {id:'kupic',title:'Kupić Kazimira',desc:'Gildia płaci baronowi za spokój. Wyścig daniny wyraźnie zwalnia, ale twoja danina rośnie.',rep:{gildia:2,senior:-1},mods:{rivalMul:0.85,goal:10}},
   {id:'ludprzeciw',title:'Lud przeciw baronowi',desc:'Poddani sami pilnują składów i przychodzą do pracy. Kazimir traci zapał.',rep:{lud:2},mods:{morale:6,rivalMul:0.95,porters:1}}]},
 'po-m8':{who:'elowen',title:'Spiżarnia ryjowca',
  text:'Elowen gasi lampę nad kraterem: „Pod popiołem ktoś powtarza rytm twoich wież. Możesz odpowiedzieć, kopać głębiej — albo zbudować ciszy świątynię.”',
  options:[
   {id:'przymierze',title:'Przymierze z Talu',desc:'Echo staje się rozmową. Hałas rośnie znacznie wolniej, ryjowiec śpi głębiej.',rep:{talu:3},mods:{noiseMul:0.85,wormCalm:0.25},reqRep:{faction:'talu',n:2,label:'reputacja Talu co najmniej 2'}},
   {id:'wydobycie',title:'Wydobycie krateru',desc:'Gildia płaci budulcem za głębokie kopanie. Głośniej, ale bogaciej.',rep:{gildia:2,talu:-1},mods:{stone:20,noiseMul:1.08}},
   {id:'swiatynia',title:'Świątynia ciszy',desc:'Kaplica i dzwonnica nad kraterem. Ludzie spokojniejsi, popielisko cichsze.',rep:{lud:2,talu:1},mods:{morale:5,noiseMul:0.94}}]},
 'po-m9':{who:'auron',title:'Ostatnie słowo seniora',
  text:'„Danina przyjęta, Radomirze. Lenno jest twoje. Powiedz tylko, czym Tharune ma być, gdy statek osadników poprosi o ratunek.” Ta decyzja ustawia ratunek kolonii i drogę do światów za bramą.',
  options:[
   {id:'dziedziczne',title:'Lenno dziedziczne',desc:'Senior zwalnia cię z części ratunkowej daniny i dosypuje wody na drogę statku.',rep:{senior:3},mods:{goal:-10,water:20},reqRep:{faction:'senior',n:4,label:'reputacja Seniora co najmniej 4'}},
   {id:'wolna',title:'Wolna kolonia',desc:'Tharune rządzi się samo. Ludzie przychodzą tłumnie, danina ratunkowa rośnie.',rep:{lud:3,senior:-2},mods:{morale:8,porters:2,goal:5}},
   {id:'ratunek',title:'Kontrakt ratunkowy Gildii',desc:'Gildia finansuje ratunek zapasami. W zamian danina ratunkowa rośnie.',rep:{gildia:3},mods:{food:24,stone:16,goal:5}},
   {id:'glos',title:'Głos popielisk',desc:'Oddajesz głos Talu. Cisza niesie statek bezpieczniej niż danina.',rep:{talu:3},mods:{noiseMul:0.80,goal:-5},reqRep:{faction:'talu',n:4,label:'reputacja Talu co najmniej 4'}}]} ,
 'po-m10':{who:'talu',title:'Adresy, których nie ma w kronice',
  text:'Statek uratowany, a brama pokazuje adresy spoza kroniki: lód i ogień czekają jako pierwsze światy. Talu pyta tonami, kim będziesz za bramą.',
  options:[
   {id:'odkrywca',title:'Odkrywca światów',desc:'Idziesz za bramę po wiedzę: budowniczy szybciej, zapasy na start kolejnych misji.',rep:{talu:2,lud:1},mods:{builderMul:1.10,water:10}},
   {id:'straznik',title:'Strażnik adresów',desc:'Adresy to tajemnica lenna: najazdy rzadziej, senior docenia dyskrecję.',rep:{senior:2},mods:{raidGap:20,raidDelay:20}},
   {id:'kupiec',title:'Kupiec światów',desc:'Gildia finansuje wyprawy za bramę budulcem i żywnością. Daniny rosną.',rep:{gildia:2},mods:{stone:16,food:12,goal:5}}]},
 'po-m11':{who:'elowen',title:'Lód albo ogień',
  text:'Elowen zamyka kronikę lodu: „Cisza lodu nauczyła nas słuchać. Teraz zdecyduj, co zabierzesz w ogień.”',
  options:[
   {id:'cisza-lodu',title:'Cisza lodu',desc:'Hałas rośnie wolniej już na zawsze, ryjowiec śpi głębiej.',rep:{talu:2},mods:{noiseMul:0.92,wormCalm:0.15},reqPerf:{kind:'quiet',n:70,label:'ukończ misję z hałasem poniżej 70%'}},
   {id:'zapasy-lodu',title:'Zapasy z lodu',desc:'Zamarznięte cysterny topnieją w zapas wody na kolejne misje.',rep:{lud:1,gildia:1},mods:{water:18}},
   {id:'mapa-lodu',title:'Mapa zwiadowców',desc:'Lodowi zwiadowcy znają drogi światów: tragarz więcej na start.',rep:{lud:2},mods:{porters:1,morale:3}}]},
 'po-m12':{who:'tomasz',title:'Żar kuźni',
  text:'Tomasz gasi miechy: „Kuźnia głębi może kuć broń, narzędzia albo złoto Gildii. Wybierz, kasztelanie.”',
  options:[
   {id:'bron',title:'Broń dla garnizonu',desc:'Kasztelan silniejszy, Kazimir i banici zwlekają dłużej.',rep:{senior:2},mods:{heroLvl:1,raidDelay:20}},
   {id:'narzedzia',title:'Narzędzia budowniczych',desc:'Budowa kolejnych misji wyraźnie szybsza.',rep:{lud:2},mods:{builderMul:1.15}},
   {id:'zloto',title:'Złoto Gildii',desc:'Budulec i żywność na start, daniny rosną.',rep:{gildia:2},mods:{stone:18,food:10,goal:5}}]},
 'po-m13':{who:'lira',title:'Port otwarty czy zamknięty',
  text:'Lira patrzy na łodzie: „Morze Rosy może być szlakiem handlowym, drogą osadników albo tajemnicą lenna.”',
  options:[
   {id:'szlak',title:'Szlak handlowy',desc:'Kupcy płacą zapasami na start kolejnych misji.',rep:{gildia:2},mods:{food:16,stone:12}},
   {id:'osadnicy-morza',title:'Osadnicy morza',desc:'Nowi ludzie przypływają łodziami: tragarz i morale.',rep:{lud:2},mods:{porters:1,morale:4}},
   {id:'tajemnica',title:'Tajemnica morza',desc:'Adres morza zostaje w kronice ciszy: hałas wolniej.',rep:{talu:2},mods:{noiseMul:0.94}}]},
 'po-m14':{who:'seweryn',title:'Wiatr pustyni',
  text:'Z wydm wraca echo śmiechu Seweryna. Pustynia burz jest twoja — zdecyduj, czy będzie młynem, posterunkiem czy rynkiem karawan.',
  options:[
   {id:'posterunek',title:'Posterunek burzowy',desc:'Jeźdźcy patrolują wydmy: najazdy rzadziej i później.',rep:{senior:1,lud:1},mods:{raidGap:20,raidDelay:25},reqPerf:{kind:'noStolen',n:0,label:'ukończ misję bez żadnej kradzieży'}},
   {id:'mlyny',title:'Młyny dla ludzi',desc:'Żywność i morale na start kolejnych misji.',rep:{lud:2},mods:{food:18,morale:4}},
   {id:'karawany',title:'Rynek karawan',desc:'Gildia płaci budulcem za szlak przez pustynię.',rep:{gildia:2},mods:{stone:20,goal:5}}]},
 'po-m15':{who:'tomasz',title:'Głębia pod lenna',
  text:'Tomasz zdejmuje hełm z lampą: „Chodniki mogą dawać budulec, schronienie albo ciszę. Co wybierasz, kasztelanie?”',
  options:[
   {id:'wydobycie-glebi',title:'Wydobycie głębi',desc:'Budulec na start kolejnych misji, głośniej na popielisku.',rep:{gildia:2},mods:{stone:22,noiseMul:1.05}},
   {id:'schronienie',title:'Schronienie w głębi',desc:'Ludzie mają gdzie uciec przed ryjowcem: morale i woda.',rep:{lud:2},mods:{morale:6,water:12}},
   {id:'cisza-glebi',title:'Cisza głębi',desc:'Kopacze uczą lenno ciszy: hałas wolniej, bestia śpi głębiej.',rep:{talu:2},mods:{noiseMul:0.92,wormCalm:0.15}}]},
 'po-m16':{who:'lira',title:'Cennik miasta',
  text:'Lira zamyka księgę miasta: „Cennik jest twój, kasztelanie. Pytanie, czy miasto będzie bankiem, domem czy twierdzą handlu.”',
  options:[
   {id:'bank',title:'Miasto-bank',desc:'Kontrakty płacą zapasami, daniny rosną.',rep:{gildia:3},mods:{stone:16,food:14,goal:5}},
   {id:'dom',title:'Miasto-dom',desc:'Osadnicy z całego miasta: tragarze i morale.',rep:{lud:3},mods:{porters:1,morale:6}},
   {id:'przywilej-miasta',title:'Przywilej seniora',desc:'Senior uznaje miasto lennem dziedzicznym: danina mniejsza.',rep:{senior:3},mods:{goal:-10,water:14},reqRep:{faction:'senior',n:6,label:'reputacja Seniora co najmniej 6'}}]},
 'po-m17':{who:'odon',title:'Po oblężeniu',
  text:'Odon liczy strzały w murze: „Twierdza wytrzymała. Teraz zdecyduj: ścigać Seweryna, odbudować przełęcz czy przyjąć banitów do garnizonu.”',
  options:[
   {id:'poscig',title:'Pościg za Sewerynem',desc:'Najazdy słabną na długo, senior docenia zwycięstwo.',rep:{senior:2,lud:1},mods:{raidGap:30,raidDelay:30},reqPerf:{kind:'raiders',n:8,label:'powal co najmniej 8 banitów w tej misji'}},
   {id:'odbudowa',title:'Odbudowa przełęczy',desc:'Budulec i budowniczy na kolejne misje.',rep:{lud:2},mods:{stone:16,builderMul:1.10}},
   {id:'amnestia',title:'Amnestia banitów',desc:'Banici wstępują do garnizonu: morale i tragarz.',rep:{lud:2,talu:1},mods:{morale:5,porters:1}}]},
 'po-m18':{who:'talu',title:'Nasiona ogrodu',
  text:'Talu podaje ci nasiona w dłoni z kryształu. Tonami pyta: posiejesz je w lenna, oddasz Gildii czy zostawisz ogrodowi?',
  options:[
   {id:'siew',title:'Siew w lenna',desc:'Żywność i morale rosną w kolejnych misjach.',rep:{lud:2,talu:1},mods:{food:20,morale:5}},
   {id:'przymierze-ogrodu',title:'Przymierze ogrodu',desc:'Cisza ogrodu niesie się przez bramę: hałas znacznie wolniej.',rep:{talu:3},mods:{noiseMul:0.85,wormCalm:0.25},reqRep:{faction:'talu',n:6,label:'reputacja Talu co najmniej 6'}},
   {id:'handel-nasion',title:'Handel nasionami',desc:'Gildia płaci budulcem i wodą za nasiona ogrodu.',rep:{gildia:2},mods:{stone:16,water:14,goal:5}}]},
 'po-m19':{who:'kazimir',title:'Sztandary obok siebie',
  text:'Kazimir składa broń na arenie: „Frakcje wybrały, kuzynie. Został tron światów i wielki ryjowiec. Pytanie, czyim sztandarem go obudzisz.” Ta decyzja ustawia finał światów.',
  options:[
   {id:'sztandar-seniora',title:'Sztandar seniora',desc:'Senior zwalnia z części daniny finału i dosypuje wody.',rep:{senior:3},mods:{goal:-15,water:20},reqRep:{faction:'senior',n:8,label:'reputacja Seniora co najmniej 8'}},
   {id:'sztandar-ludu',title:'Sztandar ludu',desc:'Lud światów staje za tobą: tragarze i morale na finał.',rep:{lud:3},mods:{porters:2,morale:8}},
   {id:'sztandar-gildii',title:'Sztandar Gildii',desc:'Gildia finansuje finał zapasami. Danina rośnie.',rep:{gildia:3},mods:{food:24,stone:20,goal:5}},
   {id:'sztandar-talu',title:'Sztandar Talu',desc:'Pieśń ciszy niesie finał: hałas znacznie wolniej, danina mniejsza.',rep:{talu:3},mods:{noiseMul:0.80,goal:-10},reqRep:{faction:'talu',n:8,label:'reputacja Talu co najmniej 8'}}]}

};
/* wydarzenia w trakcie misji: jedno na misję, wybór od razu zmienia
   sytuację na planszy i reputację; nie wraca przy powtórce misji.
   Triggery oparte o postęp daniny (nie sam czas/hałas): szybki gracz
   kończył misję 1 w 2:04 i wydarzenie o czasie 150 s nigdy nie
   wyskakiwało, a cichy gracz omijał wydarzenie misji 8. */
var MISSION_EVENTS={
 'm1':{trigger:function(){return S.spice>=15||S.t>=120;},who:'elowen',title:'Wędrowiec z popielisk',
  text:'Na końcu wschodniej drogi stoi człowiek z pustym bukłakiem. „Słyszałem, że kasztelan karmi ludzi. Prawdą to?”',
  options:[
   {id:'przyjac',title:'Przyjąć do lenna',desc:'−6 żywności, ale nowy tragarz od razu bierze się do pracy.',rep:{lud:1},fx:{food:-6,porters:1}},
   {id:'woda',title:'Dać wodę i drogę',desc:'−6 wody. Wędrowiec znika w popielisku, a echo jego kroków usypia bestię (−15 hałasu).',rep:{talu:1},fx:{water:-6,noise:-15}},
   {id:'przepedzic',title:'Przepędzić',desc:'Senior lubi twardą rękę. Ludzie mniej (−4 morale).',rep:{senior:1},fx:{morale:-4}}]},
 'm2':{trigger:function(){return S.spice>=30;},who:'elowen',title:'Susza w dolinie',
  text:'Rosa przestała zbierać się na wieżach. Elowen patrzy w niebo bez chmur: „Dolina wstrzymuje oddech, kasztelanie. Co robimy?”',
  options:[
   {id:'racje',title:'Racjonować wodę',desc:'Cysterny pod strażą: +8 wody z oszczędności, −4 morale.',rep:{senior:1},fx:{water:8,morale:-4}},
   {id:'uczta',title:'Uczta dla ludzi',desc:'−10 żywności, ale morale +8 i lud pamięta hojność.',rep:{lud:1},fx:{food:-10,morale:8}},
   {id:'modlitwa',title:'Modlitwa rosy',desc:'Wieże nucą ciszej. Hałas −20, a spod popiołu wraca echo.',rep:{talu:1},fx:{noise:-20}}]},
 'm3':{trigger:function(){return S.raidWarned||S.stats.raids>0||S.spice>=40;},who:'seweryn',title:'Posłaniec Seweryna',
  text:'Banita z białą szmatą na włóczni: „Seweryn mówi: dajcie jeść, a najazd pójdzie bokiem. Albo przyjdźcie po nas sami.”',
  options:[
   {id:'okup',title:'Zapłacić żywnością',desc:'−12 żywności. Najazd opóźnia się o minutę.',rep:{lud:1},fx:{food:-12,raidDelayNow:60}},
   {id:'odmowa',title:'Odmówić',desc:'Morale garnizonu +3. Senior usłyszy o twardej ręce.',rep:{senior:1},fx:{morale:3}},
   {id:'pulapka',title:'Zastawić pułapkę',desc:'−6 budulca na kolce przy składach: następny najazd będzie o banitę słabszy.',rep:{gildia:1},fx:{stone:-6,raidWeaken:1}}]},
 'm4':{trigger:function(){return S.spice>=45;},who:'tomasz',title:'Sztorm popieliskowy',
  text:'Wiatr niesie popiół przez groble tak gęsto, że nie widać wieży. Tomasz krzyczy: „Kasztelanie! Schować ludzi, czy kończyć robotę?”',
  options:[
   {id:'schronic',title:'Schronić tragarzy',desc:'Cisza na popielisku: hałas −25, morale +2.',rep:{lud:1},fx:{noise:-25,morale:2}},
   {id:'pracowac',title:'Pracować dalej',desc:'Sztorm odsłania kamień: +10 budulca, ale hałas +20.',rep:{gildia:1},fx:{stone:10,noise:20}}]},
 'm5':{trigger:function(){return S.spice>=50||S.t>=240;},who:'auron',title:'Inspekcja seniora',
  text:'Statek inspektora Aurona zawisa nad granicą. Marszałek dworu żąda raportu, uczty albo… ciszy. Wybierz, co zobaczy senior.',
  options:[
   {id:'warsztaty',title:'Pokazać warsztaty',desc:'Inspektor wraca z pochwałą i budulcem dla granicy (+10).',rep:{senior:1},fx:{stone:10}},
   {id:'uczta',title:'Uczta dla inspektora',desc:'−14 żywności. Raport będzie entuzjastyczny.',rep:{senior:2},fx:{food:-14}},
   {id:'ukryc',title:'Ukryć zapasy Gildii',desc:'Kupcy odwdzięczają się żywnością (+10). Senior niczego nie widzi. Prawie.',rep:{gildia:1,senior:-1},fx:{food:10}}]},
 'm6':{trigger:function(){return S.spice>=55;},who:'odon',title:'Jeniec z kanionu',
  text:'Odon prowadzi związanego banitę: „Złapany przy składach, kasztelanie. Co z nim? Ludzie patrzą.”',
  options:[
   {id:'wypuscic',title:'Wypuścić',desc:'Miłosierdzie wraca echem: najazdy rzadziej już na zawsze.',rep:{lud:1},mods:{raidGap:15}},
   {id:'garnizon',title:'Wcielić do garnizonu',desc:'Jeśli masz koszary, jeniec wstępuje do wojska. Inaczej oddaje łup (+8 żywności).',rep:{senior:1},fx:{recruit:1,food:8}},
   {id:'wymiana',title:'Wymienić za okup',desc:'Seweryn płaci żywnością za swojego człowieka (+14).',rep:{gildia:1},fx:{food:14}}]},
 'm7':{trigger:function(){return S.spice>=60;},who:'kazimir',title:'List Kazimira',
  text:'„Kuzynie kasztelanie, wyścig daniny to jedno. Honor to drugie. Spotkajmy się jak rycerze — albo jak kupcy.”',
  options:[
   {id:'pojedynek',title:'Przyjąć pojedynek',desc:'Kasztelan wraca z blizną i doświadczeniem (+4 XP).',rep:{senior:1},fx:{heroXP:4}},
   {id:'negocjacje',title:'Negocjować przez Gildię',desc:'−10 żywności na ucztę posłów: danina Kazimira cofa się o 8.',rep:{gildia:1},fx:{food:-10,rivalSpice:-8}},
   {id:'kpina',title:'Publiczna kpina',desc:'Morale +6, ale Kazimir ściga się odtąd szybciej.',rep:{lud:1},fx:{morale:6},mods:{rivalMul:1.06}}]},
 'm8':{trigger:function(){return S.noise>=70||S.worm.state==='stir'||S.spice>=60;},who:'talu',title:'Echo pod kraterem',
  text:'Popielisko drży — ale w drżeniu jest rytm. Trzy tony, pauza, trzy tony. To nie ryjowiec. To pytanie.',
  options:[
   {id:'odpowiedziec',title:'Odpowiedzieć tonami',desc:'Echo wraca spokojniejsze: hałas −30.',rep:{talu:2},fx:{noise:-30}},
   {id:'uciszyc',title:'Uciszyć zbieraczy',desc:'Hałas −15, morale +2. Pytanie zostaje bez odpowiedzi.',rep:{lud:1},fx:{noise:-15,morale:2}},
   {id:'kopac',title:'Kopać szybciej',desc:'+12 budulca z krateru, hałas +15. Echo milknie.',rep:{gildia:1},fx:{stone:12,noise:15}}]},
 'm9':{trigger:function(){return S.spice>=75;},who:'lira',title:'Ostatnia oferta Gildii',
  text:'Lira kładzie na stole kontrakt: „Sprzedaj zapasy teraz, kasztelanie, a budulec na finał masz jak w banku. Albo trzymaj się honoru. Albo ludzi.”',
  options:[
   {id:'sprzedac',title:'Sprzedać zapasy',desc:'−16 żywności i −10 wody za +24 budulca.',rep:{gildia:2},fx:{food:-16,water:-10,stone:24}},
   {id:'odmowic',title:'Odmówić',desc:'Senior i garnizon widzą twardą rękę: morale +4.',rep:{senior:1},fx:{morale:4}},
   {id:'podzielic',title:'Podzielić z ludźmi',desc:'−10 żywności, morale +9. Lud Tharune stoi za tobą murem.',rep:{lud:2},fx:{food:-10,morale:9}}]},
 'm10':{trigger:function(){return S.spice>=50;},who:'talu',title:'Sygnał statku',
  text:'Z orbity płynie słaby sygnał osadników: woda się kończy. Pod popiołem Talu powtarza go tonami, jakby pytała: już?',
  options:[
   {id:'odpowiedz',title:'Odpowiedzieć od razu',desc:'Statek wie, że pomoc idzie: morale +5.',rep:{talu:1},fx:{morale:5}},
   {id:'zapasy',title:'Najpierw zapasy',desc:'Kupcy z archipelagu dorzucają +12 żywności na ratunek.',rep:{gildia:1},fx:{food:12}},
   {id:'nasluch',title:'Nasłuch ciszy z Talu',desc:'Wspólna cisza: hałas −25.',rep:{talu:2},fx:{noise:-25},reqRep:{faction:'talu',n:3,label:'reputacja Talu co najmniej 3'}}]} ,
 'm11':{trigger:function(){return S.spice>=40;},who:'elowen',title:'Mróz na wieżach',
  text:'Wieże rosy zamarzają w połowie nocy. Elowen trzyma bryłę lodu: „Topić zapasem, czekać na odwilż czy słuchać, co lód mówi?”',
  options:[
   {id:'topic',title:'Topić lodową cysternę',desc:'+14 wody z lodu, morale −3 za nocną pracę.',rep:{lud:1},fx:{water:14,morale:-3}},
   {id:'czekac',title:'Czekać na odwilż',desc:'Cisza na lodzie: hałas −20.',rep:{talu:1},fx:{noise:-20}},
   {id:'sprzedac-lod',title:'Sprzedać lód Gildii',desc:'+12 budulca za kryształy lodu.',rep:{gildia:1},fx:{stone:12}}]},
 'm12':{trigger:function(){return S.spice>=45;},who:'tomasz',title:'Wstrząs głębi',
  text:'Ziemia drży, a z kanału lawy pryska żar. Tomasz krzyczy: „Zawory, kasztelanie! Ujarzmić, wykorzystać czy uciekać na skałę?”',
  options:[
   {id:'ujarzmicz',title:'Ujarzmić lawę',desc:'Hałas −20, morale +3. Kuźnia płonie równiej.',rep:{lud:1},fx:{noise:-20,morale:3}},
   {id:'wykorzystac',title:'Wykorzystać żar',desc:'+14 budulca z lawowych bloków, hałas +15.',rep:{gildia:1},fx:{stone:14,noise:15}},
   {id:'schronic-lawa',title:'Schronić ludzi',desc:'Morale +5, −8 żywności na postój.',rep:{lud:1},fx:{morale:5,food:-8}}]},
 'm13':{trigger:function(){return S.spice>=40;},who:'lira',title:'Przypływ stulecia',
  text:'Morze Rosy podnosi się wyżej niż groble. Lira liczy łodzie: „Łapać przypływ, chronić składy czy wysłać żeglarzy po zapasy?”',
  options:[
   {id:'lapac',title:'Łapać przypływ',desc:'+16 wody i +8 żywności z morza.',rep:{gildia:1},fx:{water:16,food:8}},
   {id:'chronic',title:'Chronić składy',desc:'Morale +4, hałas −10.',rep:{senior:1},fx:{morale:4,noise:-10}},
   {id:'zeglarze',title:'Żeglarze po zapasy',desc:'+14 żywności od wyspiarzy.',rep:{lud:1},fx:{food:14}}]},
 'm14':{trigger:function(){return S.spice>=45||S.stats.raids>0;},who:'seweryn',title:'Karawana w burzy',
  text:'W burzy piaskowej gubi się karawana Gildii, a Seweryn już ją widzi. Ratować, handlować czy zastawić pułapkę na banitów?',
  options:[
   {id:'ratowac',title:'Ratować karawanę',desc:'−8 wody dla ludzi karawany, morale +6.',rep:{lud:1},fx:{water:-8,morale:6}},
   {id:'handlowac',title:'Handlować w burzy',desc:'+16 budulca za wodę i drogę przez wydmy.',rep:{gildia:1},fx:{stone:16,water:-6}},
   {id:'pulapka-burza',title:'Pułapka na Seweryna',desc:'Następny najazd o banitę słabszy.',rep:{senior:1},fx:{raidWeaken:1}}]},
 'm15':{trigger:function(){return S.spice>=50;},who:'tomasz',title:'Głos w chodniku',
  text:'Z głębi chodnika wraca echo kroków, których nikt nie stawiał. Tomasz gasi lampę: „Słuchać, kopać dalej czy zamknąć chodnik?”',
  options:[
   {id:'sluchac-glebia',title:'Słuchać głębi',desc:'Hałas −25. Echo odpowiada rytmem Talu.',rep:{talu:1},fx:{noise:-25}},
   {id:'kopac-dalej',title:'Kopać dalej',desc:'+16 budulca, hałas +15.',rep:{gildia:1},fx:{stone:16,noise:15}},
   {id:'zamknac',title:'Zamknąć chodnik',desc:'Morale +4, ludzie śpią spokojniej.',rep:{lud:1},fx:{morale:4}}]},
 'm16':{trigger:function(){return S.spice>=55;},who:'kazimir',title:'Oferta Kazimira',
  text:'Kazimir proponuje spółkę: wspólny bank, wspólna danina, wspólne miasto. Lira patrzy na ciebie znad księgi.',
  options:[
   {id:'spolka',title:'Przyjąć spółkę',desc:'+18 budulca, ale danina Kazimira przyspiesza.',rep:{gildia:1},fx:{stone:18},mods:{rivalMul:1.05}},
   {id:'odmowic-miasto',title:'Odmówić',desc:'Morale +5. Miasto widzi twardą rękę.',rep:{senior:1},fx:{morale:5}},
   {id:'wykupic',title:'Wykupić udziały',desc:'−14 żywności na ucztę posłów: danina Kazimira cofa się o 10.',rep:{gildia:1},fx:{food:-14,rivalSpice:-10}}]},
 'm17':{trigger:function(){return S.stats.raids>=1||S.spice>=50;},who:'odon',title:'Wycieczka za mury',
  text:'Odon proponuje nocną wycieczkę tarczowników za mury twierdzy. Ryzyko duże, nagroda większa.',
  options:[
   {id:'wycieczka',title:'Wysłać wycieczkę',desc:'Następny najazd o banitę słabszy, morale +3.',rep:{senior:1},fx:{raidWeaken:1,morale:3}},
   {id:'trzymac-mury',title:'Trzymać mury',desc:'Hałas −15, morale +2.',rep:{lud:1},fx:{noise:-15,morale:2}},
   {id:'okup-oblezenie',title:'Okup dla oblegających',desc:'−14 żywności. Najazd opóźnia się o minutę.',rep:{lud:1},fx:{food:-14,raidDelayNow:60}}]},
 'm18':{trigger:function(){return S.spice>=45;},who:'talu',title:'Owoce ogrodu',
  text:'Drzewa ogrodu owocują w jedną noc. Talu pyta tonami: zebrać dla lenna, zostawić ptakom ciszy czy wysłać przez bramę?',
  options:[
   {id:'zebrac',title:'Zebrać dla lenna',desc:'+18 żywności z ogrodu.',rep:{lud:1},fx:{food:18}},
   {id:'zostawic',title:'Zostawić ptakom ciszy',desc:'Hałas −30, morale +4.',rep:{talu:2},fx:{noise:-30,morale:4}},
   {id:'wyslac-brama',title:'Wysłać przez bramę',desc:'+14 budulca od kupców zza bramy.',rep:{gildia:1},fx:{stone:14}}]},
 'm19':{trigger:function(){return S.spice>=60;},who:'kazimir',title:'Posłowie frakcji',
  text:'Posłowie czterech frakcji czekają na arenie. Kazimir już przemawia. Twoja kolej, kasztelanie.',
  options:[
   {id:'przemowa',title:'Przemówić do ludu',desc:'Morale +8.',rep:{lud:1},fx:{morale:8}},
   {id:'kontrakt-frakcji',title:'Kontrakt z Gildią',desc:'+18 budulca, danina Kazimira cofa się o 6.',rep:{gildia:1},fx:{stone:18,rivalSpice:-6}},
   {id:'piesn-frakcji',title:'Pieśń z Talu',desc:'Hałas −25.',rep:{talu:1},fx:{noise:-25}}]},
 'm20':{trigger:function(){return S.spice>=70;},who:'auron',title:'Oddech wielkiego ryjowca',
  text:'Pod tronem światów ziemia oddycha. Auron mówi cicho: „To nie alarm, kasztelanie. To pytanie, czy światy potrafią być cicho razem.”',
  options:[
   {id:'cisza-swiatow',title:'Cisza światów',desc:'Hałas −35, morale +5.',rep:{talu:2},fx:{noise:-35,morale:5}},
   {id:'uczta-swiatow',title:'Uczta światów',desc:'−16 żywności, morale +10.',rep:{lud:1},fx:{food:-16,morale:10}},
   {id:'danina-swiatow',title:'Danina światów',desc:'+20 budulca od wszystkich światów, hałas +10.',rep:{gildia:1},fx:{stone:20,noise:10}}]}

};
/* epilog misji 10 zależy od najsilniejszej frakcji drzewa decyzji */
var EPILOGUES={
 senior:'Statek osadników dostaje wodę, żywność i żaropył na drogę, a Auron Vey ogłasza Tharune lennem dziedzicznym rodu Radomira. Kronika zamyka się pieczęcią seniora — a pod popiołem ryjowiec śpi dalej.',
 gildia:'Statek osadników dostaje zapasy z kontraktu ratunkowego, a Lira Voss otwiera na Tharune pierwszą faktorię Gildii. Lenno bogaci się, kronika pachnie złotem gwiezdnym, a banici omijają składy szerokim łukiem.',
 lud:'Statek osadników ląduje nie na lennie, lecz w wolnym mieście Tharune. Ludzie, których karmiłeś przez całą kampanię, sami niosą wodę i żywność na pokład. Kronikę pisze już nie Elowen, lecz rada miasta.',
 talu:'Statek osadników dostaje zapasy, a z popielisk płynie ostatni sygnał, już nie echo, lecz zdanie: „Słyszę cię. Do zobaczenia, kasztelanie.” Kolonia uratowana — przez samotnego człowieka i obcego sojusznika spod popiołu.'
};
var EPILOGUES_WORLDS={
 senior:'Tron światów uznaje seniora, a Auron Vey ogłasza Tharune lennem dziedzicznym wszystkich adresów bramy. Wielki ryjowiec śpi pod tronem, a kronika zamyka się pieczęcią seniora.',
 gildia:'Tron światów staje się giełdą adresów: Lira Voss otwiera faktorie na każdym świecie, a danina płynie łodziami, karawanami i przez bramę. Wielki ryjowiec śpi, bo handel nauczył się ciszy.',
 lud:'Tron światów należy do ludzi wszystkich światów: rada lenna zasiada obok kasztelana, a wielki ryjowiec śpi pod miastem, które samo niesie wodę i żywność przez bramę.',
 talu:'Tron światów śpiewa czterema tonami naraz. Talu siada obok kasztelana i mówi zdaniem, nie echem: „Światy słyszą się nawzajem. Do zobaczenia, kasztelanie.” Wielki ryjowiec śpi najgłębiej ze wszystkich.'
};
function decisionDef(key){ return DECISIONS[key]||null; }
function chosenOption(key){
  var id=CAMP.decisions&&CAMP.decisions[key];
  if(!id) return null;
  var def=DECISIONS[key];
  if(def) for(var i=0;i<def.options.length;i++) if(def.options[i].id===id) return def.options[i];
  var mid=key.replace(/^ev-/,'');
  var ev=MISSION_EVENTS[mid];
  if(ev) for(var j=0;j<ev.options.length;j++) if(ev.options[j].id===id) return ev.options[j];
  return null;
}
var _modsCache=null,_modsCacheKey='';
/* Skutki decyzji liczą się tylko z misji PRZED bieżącą (beforeIdx =
   indeks misji w CAMPAIGN). Dawniej suma wszystkich decyzji ze starego
   zapisu przeciekała do powtórki misji 1: danina 40 rosła do 50,
   żywność startowała 92/80, a decyzja wyglądała na narzuconą.
   Bez argumentu = cała kampania (drzewo decyzji). */
function campMods(beforeIdx){
  var cacheKey=(beforeIdx==null?'all':beforeIdx);
  if(_modsCache&&_modsCacheKey===cacheKey) return _modsCache;
  var m={water:0,food:0,stone:0,goal:0,noiseMul:1,raidDelay:0,raidGap:0,
         rivalMul:1,morale:0,porters:0,heroLvl:0,builderMul:1,wormCalm:0};
  Object.keys(CAMP.decisions||{}).forEach(function(key){
    if(beforeIdx!=null){
      var mid=key.replace(/^(ev|po)-/,'');
      var mi=CAMPAIGN.indexOf(missionById(mid));
      if(mi<0||mi>=beforeIdx) return;
    }
    var o=chosenOption(key); if(!o||!o.mods) return;
    Object.keys(o.mods).forEach(function(k){
      if(k==='noiseMul'||k==='rivalMul'||k==='builderMul') m[k]*=o.mods[k];
      else m[k]=(m[k]||0)+o.mods[k];
    });
  });
  _modsCache=m; _modsCacheKey=cacheKey; return m;
}
function modsSummary(m){
  var parts=[];
  if(m.goal) parts.push('danina '+(m.goal>0?'+':'')+m.goal);
  if(m.water) parts.push('woda na start +'+m.water);
  if(m.food) parts.push('żywność na start +'+m.food);
  if(m.stone) parts.push('budulec na start +'+m.stone);
  if(m.porters) parts.push('tragarze na start +'+m.porters);
  if(m.morale) parts.push('morale '+(m.morale>0?'+':'')+m.morale);
  if(m.noiseMul!==1) parts.push('hałas ×'+m.noiseMul.toFixed(2).replace('.',','));
  if(m.raidDelay) parts.push('pierwszy najazd '+(m.raidDelay>0?'+':'')+m.raidDelay+' s');
  if(m.raidGap) parts.push('najazdy co +'+m.raidGap+' s rzadziej');
  if(m.rivalMul!==1) parts.push('rywal ×'+m.rivalMul.toFixed(2).replace('.',','));
  if(m.builderMul!==1) parts.push('budowa ×'+m.builderMul.toFixed(2).replace('.',','));
  if(m.heroLvl) parts.push('kasztelan +'+m.heroLvl+' poziom');
  if(m.wormCalm) parts.push('ryjowiec śpi głębiej');
  return parts;
}
function optionModsTxt(o){
  if(!o.mods) return '';
  var m={water:0,food:0,stone:0,goal:0,noiseMul:1,raidDelay:0,raidGap:0,
         rivalMul:1,morale:0,porters:0,heroLvl:0,builderMul:1,wormCalm:0};
  Object.keys(o.mods).forEach(function(k){ m[k]=o.mods[k]; });
  var s=modsSummary(m);
  return s.length?'Kolejne misje: '+s.join(' · ')+'.':'';
}
function repTxt(rep){
  if(!rep) return '';
  return Object.keys(rep).map(function(f){
    return FACTIONS[f].icon+' '+FACTIONS[f].name+' '+(rep[f]>0?'+':'')+rep[f];
  }).join(' · ');
}
function dominantFaction(){
  var best='talu',bv=-1e9;
  Object.keys(FACTIONS).forEach(function(f){
    var v=(CAMP.rep&&CAMP.rep[f])||0;
    if(v>bv){ bv=v; best=f; }
  });
  return best;
}
function optionLock(o){
  if(o.reqRep&&((CAMP.rep&&CAMP.rep[o.reqRep.faction])||0)<o.reqRep.n)
    return '🔒 Wymaga: '+o.reqRep.label+' (masz '+((CAMP.rep&&CAMP.rep[o.reqRep.faction])||0)+').';
  if(o.reqPerf&&typeof S!=='undefined'&&S&&S.stats){
    var p=o.reqPerf, ok=true;
    if(p.kind==='quiet') ok=(S.maxNoise||0)<p.n;
    else if(p.kind==='noStolen') ok=S.stats.stolen===0;
    else if(p.kind==='raiders') ok=S.stats.raidersStopped>=p.n;
    else if(p.kind==='noEaten') ok=S.stats.eaten===0;
    if(!ok) return '🔒 Gałąź zamknięta: '+p.label+'.';
  }
  return null;
}
function applyDecision(key,option){
  if(!CAMP.decisions) CAMP.decisions={};
  if(!CAMP.rep) CAMP.rep={senior:0,gildia:0,lud:0,talu:0};
  /* jeden wybór = jeden skutek: ponowne zastosowanie tej samej
     decyzji (dwuklik, drugie stuknięcie w ten sam przycisk)
     nie dokłada reputacji drugi raz */
  if(CAMP.decisions[key]) return false;
  CAMP.decisions[key]=option.id;
  if(option.rep) Object.keys(option.rep).forEach(function(f){
    CAMP.rep[f]=(CAMP.rep[f]||0)+option.rep[f];
  });
  _modsCache=null;
  campSave();
  return true;
}
/* oczekująca decyzja przeżywa przeładowanie strony: modal wydarzenia
   w trakcie misji i decyzja po misji zapisują się w kampanii
   (CAMP.pendingDecision, ten sam klucz zaropyl-campaign-v1), a po
   wczytaniu gry/startu ten sam wybór wraca na ekran. Wybór albo
   świadome rozpoczęcie nowej gry/misji kasuje oczekiwanie. */
function setPendingDecision(kind,missionId){
  CAMP.pendingDecision={kind:kind,mission:missionId,
    key:(kind==='event'?'ev-':'po-')+missionId};
  campSave();
}
function clearPendingDecision(){
  if(CAMP.pendingDecision){ CAMP.pendingDecision=null; campSave(); }
}
function pendingDecisionDef(){
  var p=CAMP.pendingDecision;
  if(!p||!p.key) return null;
  if(chosenOption(p.key)) return null;
  return p.kind==='event'?MISSION_EVENTS[p.mission]:DECISIONS[p.key];
}
/* niepodjęta decyzja PO misji: przejście dalej (następna misja,
   powtórka, nowa gra) nie może jej kasować po cichu. Przyciski
   wyjścia z ekranu końca misji wołają guardPendingPostDecision:
   pierwsze stuknięcie tylko uzbraja ostrzeżenie i pokazuje panel
   decyzji, drugie — świadome — pomija decyzję. Bez przycisku
   (start z menu) guard zwraca true i wołający pokazuje modal. */
function pendingPostDecision(){
  var p=CAMP.pendingDecision;
  return (p&&p.kind==='post'&&pendingDecisionDef())?p:null;
}
function guardPendingPostDecision(btn){
  if(!pendingPostDecision()) return false;
  if(btn&&btn.dataset&&btn.dataset.skipDecisionArmed){
    delete btn.dataset.skipDecisionArmed;
    btn.classList.remove('armed');
    clearPendingDecision();
    return false;
  }
  var panel=document.getElementById('endDecision');
  if(panel&&panel.firstChild&&panel.scrollIntoView)
    panel.scrollIntoView({block:'start'});
  if(btn&&btn.dataset){
    var old=btn.textContent;
    btn.dataset.skipDecisionArmed='1';
    btn.classList.add('armed');
    btn.textContent='⚠ Pominąć decyzję kasztelana? Kliknij jeszcze raz — reputacja i skutki przepadną';
    setTimeout(function(){
      if(btn.dataset.skipDecisionArmed){
        delete btn.dataset.skipDecisionArmed;
        btn.classList.remove('armed');
        btn.textContent=old;
      }
    },5000);
  }
  return true;
}
function applyCampMods(){
  /* wołane z newGame tylko dla misji kampanii: decyzje z drzewa
     zmieniają start, daninę i zagrożenia tej misji */
  var mi=S.mission?CAMPAIGN.indexOf(missionById(S.mission)):null;
  var m=campMods(mi==null?undefined:mi);
  S.mods=m;
  S.goal=Math.max(20,S.goal+m.goal);
  S.water+=m.water; S.food+=m.food; S.stone+=m.stone;
  /* zapasy startowe nie przekraczają pojemności składów: HUD nie
     pokazuje już 92/80 żywności na starcie misji */
  if(typeof waterCap==='function') S.water=Math.min(waterCap(),S.water);
  if(typeof foodCap==='function') S.food=Math.min(foodCap(),S.food);
  S.noiseMul*=m.noiseMul;
  S.nextRaidT=Math.max(45,S.nextRaidT+m.raidDelay);
  S.morale=clamp(S.morale+m.morale,18,100);
  S.heroLevel=1+m.heroLvl;
  for(var i=0;i<m.porters;i++) spawnPorter(8.5,9);
  var parts=modsSummary(m);
  if(parts.length)
    log('🌳 Drzewo decyzji wpływa na tę misję: '+parts.join(' · ')+'.');
}
function repSummaryHTML(){
  var rep=CAMP.rep||{};
  return '<div class="repRow" aria-label="Reputacja frakcji">'+
    Object.keys(FACTIONS).map(function(f){
      var v=rep[f]||0;
      return '<span class="repChip'+(v>0?' pos':(v<0?' neg':''))+'" title="'+FACTIONS[f].desc+'">'+
        FACTIONS[f].icon+' '+FACTIONS[f].name+': <b>'+(v>0?'+':'')+v+'</b></span>';
    }).join('')+'</div>';
}
function decisionOptionsHTML(key,def){
  return def.options.map(function(o){
    var lock=optionLock(o);
    return '<button type="button" class="decisionOpt" data-decision="'+key+'" data-option="'+o.id+'"'+
      (lock?' disabled':'')+'>'+
      '<b>'+o.title+'</b><span>'+o.desc+'</span>'+
      (optionModsTxt(o)?'<span class="decisionMods">'+optionModsTxt(o)+'</span>':'')+
      '<span class="decisionRep">'+repTxt(o.rep)+'</span>'+
      (lock?'<span class="decisionLock">'+lock+'</span>':'')+
      '</button>';
  }).join('');
}
function wireDecisionButtons(root,onChosen){
  /* świeże opcje = świeży wybór (ten sam kontener wraca w kolejnych
     misjach, więc flaga poprzedniego wyboru nie może go blokować) */
  delete root.dataset.decisionTaken;
  root.querySelectorAll('[data-decision]').forEach(function(b){
    b.addEventListener('click',function(){
      /* jedno stuknięcie rozstrzyga: po wyborze wszystkie opcje
         gasną, a drugie stuknięcie (też w odłączony już węzeł
         po przerysowaniu panelu) nie wywołuje skutków ponownie */
      if(root.dataset.decisionTaken) return;
      var key=b.dataset.decision;
      var def=DECISIONS[key]||MISSION_EVENTS[key.replace(/^ev-/,'')];
      var o=null;
      def.options.forEach(function(x){ if(x.id===b.dataset.option) o=x; });
      if(!o||optionLock(o)) return;
      if(!applyDecision(key,o)) return;
      root.dataset.decisionTaken='1';
      root.querySelectorAll('[data-decision]').forEach(function(x){ x.disabled=true; });
      if(onChosen) onChosen(key,o);
    });
  });
}
/* panel decyzji po misji, w ekranie końca misji */
function renderPostMissionDecision(mission,container,onChosen){
  var key='po-'+mission.id, def=DECISIONS[key];
  if(!def){ container.innerHTML=''; if(onChosen) onChosen(null,null); return; }
  var chosen=chosenOption(key);
  if(chosen) clearPendingDecision();
  else setPendingDecision('post',mission.id);
  if(chosen){
    container.innerHTML='<div class="decisionDone">🌳 Decyzja kasztelana podjęta wcześniej w tej kampanii: <b>'+chosen.title+'</b> — '+
      chosen.desc+'<br><span class="fine">'+repTxt(chosen.rep)+
      (optionModsTxt(chosen)?' · '+optionModsTxt(chosen):'')+'</span></div>'+repSummaryHTML();
    if(onChosen) onChosen(key,chosen);
    return;
  }
  var who=CHARACTERS[def.who];
  container.innerHTML='<div class="decisionPanel"><p class="decisionGate">🌳 Decyzja kasztelana — wybierz jedną gałąź, zanim przejdziesz do kolejnej misji.</p>'+
    '<h3>'+def.title+'</h3>'+
    '<p class="decisionWho">'+who.name+' — '+who.role+'</p>'+
    '<p>'+def.text+'</p><div class="decisionOpts">'+decisionOptionsHTML(key,def)+'</div>'+
    '<p class="fine">Wybór jest trwały w tej kampanii i zmienia kolejne misje. Inną gałąź poznasz w nowej kampanii.</p>'+
    '<button type="button" class="ghostbtn decisionSkip" data-skip-decision="1">⚠ Pomiń decyzję — reputacja i skutki przepadną</button></div>';
  wireDecisionButtons(container,function(k,o){
    renderPostMissionDecision(mission,container,onChosen);
  });
  var skip=container.querySelector('[data-skip-decision]');
  if(skip) skip.addEventListener('click',function(){
    if(!skip.dataset.armed){
      skip.dataset.armed='1'; skip.classList.add('armed');
      skip.textContent='⚠ Na pewno pominąć? Kliknij jeszcze raz — decyzji nie da się cofnąć';
      setTimeout(function(){
        if(skip.dataset.armed){ delete skip.dataset.armed;
          skip.classList.remove('armed');
          skip.textContent='⚠ Pomiń decyzję — reputacja i skutki przepadną'; }
      },5000);
      return;
    }
    clearPendingDecision();
    container.innerHTML='<div class="decisionDone">🌳 Decyzja kasztelana pominięta — bez reputacji i skutków dla kolejnych misji.</div>'+repSummaryHTML();
    if(onChosen) onChosen(null,null);
  });
}
/* wydarzenie decyzyjne w trakcie misji (modal, pauza na czas wyboru) */
var _eventWasPaused=false;
function checkMissionEvent(){
  if(!S||!S.mission||S.over||!S.started) return;
  var ev=MISSION_EVENTS[S.mission];
  if(!ev) return;
  var key='ev-'+S.mission;
  if(CAMP.decisions&&CAMP.decisions[key]) return;
  if(S.eventShown) return;
  if(!ev.trigger()) return;
  showMissionEvent();
}
function showMissionEvent(){
  /* force-wariant dla wznowienia po przeładowaniu: eventShown
     z autosave nie może zgubić wyboru, który gracz jeszcze
     nie podjął — modal wraca dokładnie taki sam */
  var ev=MISSION_EVENTS[S.mission];
  if(!ev) return;
  var key='ev-'+S.mission;
  S.eventShown=true;
  setPendingDecision('event',S.mission);
  if(typeof autosave==='function') autosave(true);
  var who=CHARACTERS[ev.who];
  document.getElementById('decisionKicker').textContent='🌳 Decyzja kasztelana · '+(missionById(S.mission)||{}).title;
  document.getElementById('decisionTitle').textContent=ev.title;
  document.getElementById('decisionWho').textContent=who.name+' — '+who.role;
  document.getElementById('decisionText').textContent=ev.text;
  document.getElementById('decisionPortrait').innerHTML=portraitSVG(ev.who);
  var opts=document.getElementById('decisionOpts');
  opts.innerHTML=decisionOptionsHTML(key,ev);
  var skipEv=document.getElementById('btnDecisionSkip');
  if(skipEv) skipEv.hidden=true; /* wydarzenie w misji: bez pomijania */
  _eventWasPaused=S.paused;
  S.paused=true;
  var bp=document.getElementById('btnPause');
  if(bp){ bp.textContent='▶'; bp.classList.add('on'); }
  document.getElementById('ovDecision').hidden=false;
  wireDecisionButtons(opts,function(k,o){
    clearPendingDecision();
    applyEventFx(o);
    document.getElementById('ovDecision').hidden=true;
    if(typeof autosave==='function') autosave(true);
    if(!_eventWasPaused&&S.started&&!S.over){
      S.paused=false;
      if(bp){ bp.textContent='❚❚'; bp.classList.remove('on'); }
    }
    log('🌳 Decyzja: '+o.title+'. '+repTxt(o.rep)+'.');
    if(typeof buildSelectors==='function') buildSelectors();
  });
  sfx('complete',8,8,0.5);
}
function applyEventFx(o){
  var fx=o.fx||{};
  if(fx.water) S.water=clamp(S.water+fx.water,0,waterCap());
  if(fx.food) S.food=clamp(S.food+fx.food,0,foodCap());
  if(fx.stone) S.stone=Math.max(0,S.stone+fx.stone);
  if(fx.noise) S.noise=clamp(S.noise+fx.noise,0,120);
  if(fx.morale) S.morale=clamp(S.morale+fx.morale,18,100);
  if(fx.porters) for(var i=0;i<fx.porters;i++) spawnPorter(8.5,9);
  if(fx.heroXP&&typeof heroXP==='function') heroXP(fx.heroXP);
  if(fx.raidDelayNow){ S.nextRaidT+=fx.raidDelayNow; S.raidWarned=false; }
  if(fx.raidWeaken) S.raidWeaken=(S.raidWeaken||0)+fx.raidWeaken;
  if(fx.rivalSpice) S.rival.spice=Math.max(0,S.rival.spice+fx.rivalSpice);
  if(fx.recruit){
    var bk=firstBuilding('barracks');
    if(bk&&typeof spawnSoldier==='function') spawnSoldier(bk,S.trainType||'knight');
  }
  if(o.mods){ /* trwały skutek wydarzenia działa od kolejnych misji,
       nie zmienia daniny bieżącej misji w jej trakcie */
    var _mi=S.mission?CAMPAIGN.indexOf(missionById(S.mission)):null;
    S.mods=campMods(_mi==null?undefined:_mi);
  }
  if(typeof updateHUD==='function') updateHUD();
}
/* decyzja po misji wznowiona po przeładowaniu na ekranie końca:
   ten sam wybór w modalu nad ekranem startowym; po wyborze gracz
   zostaje w menu kampanii z odblokowanymi gałęziami */
function showPendingPostDecision(){
  var p=CAMP.pendingDecision, def=pendingDecisionDef();
  if(!p||p.kind!=='post'||!def) return false;
  var who=CHARACTERS[def.who];
  var mission=missionById(p.mission);
  document.getElementById('decisionKicker').textContent=
    '🌳 Decyzja kasztelana · po misji „'+(mission?mission.title:p.mission)+'”';
  document.getElementById('decisionTitle').textContent=def.title;
  document.getElementById('decisionWho').textContent=who.name+' — '+who.role;
  document.getElementById('decisionText').textContent=def.text;
  document.getElementById('decisionPortrait').innerHTML=portraitSVG(def.who);
  var opts=document.getElementById('decisionOpts');
  opts.innerHTML=decisionOptionsHTML(p.key,def);
  var skip=document.getElementById('btnDecisionSkip');
  if(skip){
    skip.hidden=false;
    delete skip.dataset.armed; skip.classList.remove('armed');
    skip.textContent='⚠ Pomiń decyzję — reputacja i skutki przepadną';
    skip.onclick=function(){
      if(!skip.dataset.armed){
        skip.dataset.armed='1'; skip.classList.add('armed');
        skip.textContent='⚠ Na pewno pominąć? Kliknij jeszcze raz — decyzji nie da się cofnąć';
        setTimeout(function(){
          if(skip.dataset.armed){ delete skip.dataset.armed;
            skip.classList.remove('armed');
            skip.textContent='⚠ Pomiń decyzję — reputacja i skutki przepadną'; }
        },5000);
        return;
      }
      clearPendingDecision();
      document.getElementById('ovDecision').hidden=true;
      if(typeof buildSelectors==='function') buildSelectors();
    };
  }
  document.getElementById('ovDecision').hidden=false;
  wireDecisionButtons(opts,function(k,o){
    clearPendingDecision();
    document.getElementById('ovDecision').hidden=true;
    if(typeof buildSelectors==='function') buildSelectors();
  });
  return true;
}
/* wołane po starcie strony i po wczytaniu autosave: oczekujący
   wybór wraca na ekran zamiast ginąć przy przeładowaniu.
   Zapis sprzed tej zmiany: eventShown=true w autosave bez
   pendingDecision też wznawia modal wydarzenia. */
function restorePendingDecision(){
  var p=CAMP.pendingDecision;
  if(p&&chosenOption(p.key)){ clearPendingDecision(); p=null; }
  if(p&&p.kind==='event'){
    if(S&&S.started&&!S.over&&S.mission===p.mission){ showMissionEvent(); return true; }
    return false; /* modal wróci po „Kontynuuj” z autosave tej misji */
  }
  if(p&&p.kind==='post') return showPendingPostDecision();
  if(S&&S.started&&!S.over&&S.mission&&S.eventShown&&
     MISSION_EVENTS[S.mission]&&!chosenOption('ev-'+S.mission)){
    showMissionEvent(); return true;
  }
  return false;
}
/* drzewo decyzji jako osobny pełny arkusz (telefon): ten sam węzeł
   DOM przenosi się do arkusza i wraca na miejsce po zamknięciu,
   więc przycisk resetu kampanii i jego obsługa zostają bez zmian */
var _treeHome=null;
function openDecisionTree(){
  var tree=document.getElementById('decisionTree');
  var body=document.getElementById('treeSheetBody');
  var ov=document.getElementById('ovTree');
  if(!tree||!body||!ov) return;
  if(typeof renderDecisionTree==='function'){
    var reset=document.getElementById('btnResetCampaign');
    renderDecisionTree();
    if(reset) tree.appendChild(reset);
  }
  _treeHome={parent:tree.parentNode,next:tree.nextSibling};
  body.appendChild(tree);
  ov.hidden=false;
  var close=document.getElementById('btnTreeClose');
  if(close) close.focus();
}
function closeDecisionTree(){
  var tree=document.getElementById('decisionTree');
  var ov=document.getElementById('ovTree');
  if(ov) ov.hidden=true;
  if(tree&&_treeHome&&_treeHome.parent){
    if(_treeHome.next&&_treeHome.next.parentNode===_treeHome.parent)
      _treeHome.parent.insertBefore(tree,_treeHome.next);
    else _treeHome.parent.appendChild(tree);
  }
  _treeHome=null;
  var btn=document.getElementById('btnDecisionTree');
  if(btn) btn.focus();
}
(function(){
  var btn=document.getElementById('btnDecisionTree');
  if(btn) btn.addEventListener('click',openDecisionTree);
  var close=document.getElementById('btnTreeClose');
  if(close) close.addEventListener('click',closeDecisionTree);
  var ov=document.getElementById('ovTree');
  if(ov) ov.addEventListener('click',function(e){
    if(e.target===ov) closeDecisionTree();
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&ov&&!ov.hidden) closeDecisionTree();
  });
})();
/* widok drzewa w panelu kampanii: akty, gałęzie równoległe, wybory */
function renderDecisionTree(){
  var box=document.getElementById('decisionTree');
  if(!box) return;
  var acts=['Akt I','Akt II','Akt III','Finał'];
  var html='<h3 class="treeTitle">🌳 Drzewo decyzji kampanii</h3>'+repSummaryHTML();
  var mods=modsSummary(campMods());
  if(mods.length) html+='<p class="fine">Aktywne skutki decyzji: '+mods.join(' · ')+'.</p>';
  function nodeHTML(x){
    var m=x.m, done=!!CAMP.done[m.id], unlocked=missionUnlocked(x.i);
    var dec=chosenOption('po-'+m.id);
    var ev=chosenOption('ev-'+m.id);
    return '<span class="treeNode'+(done?' done':(unlocked?' open':' locked'))+'" title="'+m.title+'">'+
      (done?'✓':(unlocked?'▶':'🔒'))+' '+(x.i+1)+'. '+m.title+
      (dec&&dec.title?'<span class="treeDec">🌳 '+dec.title+'</span>':'')+
      (ev&&ev.title?'<span class="treeDec ev">✦ '+ev.title+'</span>':'')+
      '</span>';
  }
  function byId(id){
    for(var i=0;i<CAMPAIGN.length;i++) if(CAMPAIGN[i].id===id) return {m:CAMPAIGN[i],i:i};
    return null;
  }
  /* graf, nie łańcuch: gałęzie równoległe stoją jedna pod drugą
     między rozwidleniem ⑂ a połączeniem ⑃ */
  var layout=[
    {act:'Akt I',seq:['m1','m2','m3']},
    {act:'Akt II',fork:['m4','m5'],join:'m6'},
    {act:'Akt III',fork:['m7','m8'],join:'m9'},
    {act:'Akt III',seq:['m10']},
    {act:'Akt IV',fork:['m11','m12'],join:'m13'},
    {act:'Akt V',fork:['m14','m15'],join:'m16'},
    {act:'Akt VI',fork:['m17','m18'],join:'m19'},
    {act:'Finał światów',seq:['m20']}
  ];
  layout.forEach(function(row){
    html+='<div class="treeAct"><span class="treeActName">'+row.act+'</span><div class="treeNodes">';
    if(row.seq){
      html+=row.seq.map(function(id){return nodeHTML(byId(id));})
        .join('<span class="treeArrow">→</span>');
    } else {
      html+='<span class="treeFork" title="Gałęzie równoległe: kolejność dowolna">⑂</span>'+
        '<span class="treeBranch">'+row.fork.map(function(id){return nodeHTML(byId(id));}).join('')+'</span>'+
        '<span class="treeFork" title="Obie gałęzie muszą być ukończone">⑃</span>'+
        '<span class="treeArrow">→</span>'+nodeHTML(byId(row.join));
    }
    html+='</div></div>';
  });
  html+='<p class="fine">Akty II–VI mają gałęzie równoległe: kolejność misji wybierasz sam, a decyzje po każdej misji zmieniają następne. Finał światów zależy od reputacji frakcji.</p>';
  box.innerHTML=html;
}
function resetCampaign(){
  CAMP={done:{},stars:{},decisions:{},rep:{senior:0,gildia:0,lud:0,talu:0},
    pendingDecision:null};
  _modsCache=null; _modsCacheKey='';
  campSave();
  chosenMissionIdx=0;
  /* „od zera” znaczy od zera: autosave bieżącej gry i dziedziczenie
     światów też znikają, inaczej stara misja wracała przyciskiem
     Kontynuuj, a reputacja/zapasy przeciekały do nowej kampanii */
  try{ localStorage.removeItem('zaropyl-autosave-v4'); }catch(e){}
  try{ localStorage.removeItem('zaropyl-inherit'); }catch(e){}
  if(typeof refreshContinueBtn==='function') refreshContinueBtn();
}
