// Shared dialogue for the game and the offline recording scripts.

// [polytonic Greek, transliteration, English]
export const common=[
  ['Χαῖρε, ὦ ξένε.','Khaire, o xene.','Greetings, stranger.'],
  ['Χαῖρε, ὦ ἄρχων!','Khaire, o arkhon!','Hail, archon!'],
  ['Τί βούλει;','Ti boulei?','What do you want?'],
  ['Νὴ τὸν Δία!','Ne ton Dia!','By Zeus!'],
  ['Σχολή μοι οὐκ ἔστιν.','Skhole moi ouk estin.','I have no time to spare.'],
  ['Ναί, ναί.','Nai, nai.','Yes, yes.'],
  ['Μηδὲν ἄγαν.','Meden agan.','Nothing in excess.'],
  ['Γνῶθι σεαυτόν.','Gnothi seauton.','Know yourself.'],
  ['Ὦ θεοί!','O theoi!','O gods!'],
  ['Ἔρρωσο.','Errhoso.','Farewell.'],
  ['Καλὴ ἡ ἡμέρα.','Kale he hemera.','A fine day.'],
  ['Ὦ φίλε.','O phile.','My friend.'],
  ['Τί νέον;','Ti neon?','What’s new?'],
  ['Οὐ μανθάνω.','Ou manthano.','I don’t understand.']
]
export const greekTrader=[
  ['Ἡ ναῦς ἀφίκετο.','He naus aphiketo.','The ship has arrived.'],
  ['Τὸ κέρδος πρῶτον.','To kerdos proton.','Profit first.'],
  ['Πόσου;','Posou?','How much?'],
  ['Χαῖρε, ὦ ξένε.','Khaire, o xene.','Greetings, stranger.']
]

// Display transcription, approximate phonemes for Kokoro, English gloss.
// These are dramatic readings. See VOICES.md for text sources and limitations.
// An optional fourth entry names the only trader who says that line.
export const foreignLines={
  Egyptian:[
    ['Ankh wedja seneb!','ˈɑːnx, wˈɛʤɑ sˈɛnɛb!','Life, prosperity and health!'],
    ['Inedj her-ek!','ɪnˈɛʤ hˈɛɾɛk!','Greetings to you!'],
    ['Em hotep!','ɛm hˈoːtɛp!','In peace! Welcome!'],
    ['Ink Hori.','ˈɪŋk hˈoːɾi.','I am Hori.','Hori'],
    ['Dua Ptah!','dˈuːɑ ptˈɑːh!','Praise Ptah!']
  ],
  Etruscan:[
    ['Mi Venel.','mi wˈɛnɛl.','I’m Venel.','Venel'],
    ['Mi culichna Venelus.','mi kˈulikʰna wˈɛnɛlus.','The cup reads “I belong to Venel.”','Venel'],
    ['Venel Larthal clan.','wˈɛnɛl lˈarθal klˈan.','Venel, son of Larth.','Venel'],
    ['Thu, zal, ci.','θˈu, tsˈal, kˈi.','One, two, three.'],
    ['Mini mulvanice Venel.','mˈini mulwˈanike wˈɛnɛl.','The gift reads “Venel gave me.”','Venel']
  ],
  Punic:[
    ['Avo, donni!','ˈaːwoː, dˈɔnni!','Greetings, my lord!'],
    ['Anno byn Mytthymballe.','ˈannoː bɪn mɪtɪmbˈalle.','Hanno, son of Mytthymbal.','Hanno'],
    ['Ythalonim ualonuth sicorathi.','ˈiθ alˈoːnim walˈoːnuθ sikoːrˈaːθi.','I call on the gods and goddesses.'],
    ['Tanit pene Baal!','tˈaːnit pˈeːne bˈaʔal!','Tanit, face of Baal!','Hanno'],
    ['Anoki Abibaal.','ʔanˈoːki ʔabiːbˈaʔal.','I am Abibaal.','Abibaal'],
    ['Melqart, baal Sor!','mɪlkˈart, bˈaʔal sˈoːr!','Melqart, lord of Tyre!','Abibaal']
  ]
}
// The lines a visiting trader can say: their language's shared lines plus their own.
export const traderLines=(tongue,name)=>(foreignLines[tongue]||greekTrader).filter(line=>!line[3]||line[3]===name)

export const trades=[
  [/fisher/i,[['Ἰχθῦς νεαροί!','Ikhthus nearoi!','Fresh fish!'],['Γαλήνη ἡ θάλασσα.','Galene he thalassa.','The sea is calm.'],['Πλήρη τὰ δίκτυα.','Plere ta diktua.','The nets are full.'],['Πόσειδον, σῷζε τὰς ναῦς.','Poseidon, soize tas naus.','Poseidon, save the boats.'],['Θάλαττα, θάλαττα!','Thalatta, thalatta!','The sea, the sea!'],['Ὄζω ἰχθύων.','Ozo ikhthuon.','I smell of fish.']]],
  [/dock|beacon|lighthouse/i,[['Ἱστίον ὁρῶ!','Histion horo!','I see a sail!'],['Τὸ πῦρ καίεται.','To pur kaietai.','The fire is burning.'],['Ἄνεμος ἐκ βορρᾶ.','Anemos ek borra.','Wind from the north.'],['Πρὸ νυκτὸς ἀνάψω.','Pro nuktos anapso.','I’ll light it before nightfall.'],['Χειμὼν ἔρχεται.','Kheimon erkhetai.','A storm is coming.']]],
  [/wheat/i,[['Καλὸς ὁ σῖτος.','Kalos ho sitos.','The grain is good.'],['Δήμητερ, σῷζε ἡμᾶς.','Demeter, soize hemas.','Demeter, keep us safe.'],['Ὗσον, ὗσον, ὦ φίλε Ζεῦ.','Huson, huson, o phile Zeu.','Rain, rain, dear Zeus.'],['Θέρος ἐγγύς.','Theros engus.','Harvest is near.'],['Οἱ βόες κάμνουσιν.','Hoi boes kamnousin.','The oxen are tired.']]],
  [/olive/i,[['Χρυσοῦν τὸ ἔλαιον.','Khrusoun to elaion.','The oil is golden.'],['Ἀθηνᾶς δῶρον ἡ ἐλαία.','Athenas doron he elaia.','The olive is Athena’s gift.'],['Πολλαὶ αἱ ἐλαῖαι τῷδε τῷ ἔτει.','Pollai hai elaiai toide toi etei.','Plenty of olives this year.'],['Γεῦσαι.','Geusai.','Have a taste.']]],
  [/vintner/i,[['Ἐν οἴνῳ ἀλήθεια.','En oinoi aletheia.','In wine, truth.'],['Ἰὼ Διόνυσε!','Io Dionuse!','Hail, Dionysus!'],['Γλυκὺς ὁ βότρυς.','Glukus ho botrus.','The grapes are sweet.'],['Ἡ Αἴτνη καπνίζει.','He Aitne kapnizei.','Etna is smoking.']]],
  [/silphium/i,[['Τὸ σίλφιον χρυσοῦ ἄξιον.','To silphion khrusou axion.','Silphium is worth its weight in gold.'],['Μὴ ἅπτου.','Me haptou.','Don’t touch.'],['Πολύτιμος ἡ ῥίζα.','Polutimos he rhiza.','The root is precious.']]],
  [/porter|storekeeper/i,[['Βαρὺς ὁ σάκκος.','Barus ho sakkos.','The sack is heavy.'],['Πάντα ἀριθμῶ.','Panta arithmo.','I count everything.'],['Ἐκποδών!','Ekpodon!','Out of the way!'],['Ἔτι ἓν φορτίον.','Eti hen phortion.','One more load.']]],
  [/fruit|householder/i,[['Σῦκα καλά!','Suka kala!','Fine figs!'],['Πόσου;','Posou?','How much?'],['Δυοῖν ὀβολοῖν.','Duoin oboloin.','Two obols.'],['Ὠνοῦ, ὦ φίλε.','Onou, o phile.','Buy something, friend.']]],
  [/merchant|patron/i,[['Τὸ κέρδος πρῶτον.','To kerdos proton.','Profit first.'],['Χρήματ’ ἀνήρ.','Khremat’ aner.','Money makes the man.'],['Ἡ ναῦς ἀφίκετο.','He naus aphiketo.','The ship has arrived.'],['Ἑσπέρας συμπόσιον.','Hesperas sumposion.','A symposium this evening.']]],
  [/broker|scythian/i,[['Δέρματα καλά!','Dermata kala!','Fine furs!'],['Ἐκ Σκυθίας ἥκω.','Ek Skuthias heko.','I have come from Scythia.'],['Μακρὰ ἡ ὁδός.','Makra he hodos.','The road is long.']]],
  [/noble resident|estate/i,[['Καλὸς κἀγαθός.','Kalos kagathos.','Fine and good.'],['Οἱ κῆποι ἀνθοῦσιν.','Hoi kepoi anthousin.','The gardens are in bloom.'],['Ἡ μήτηρ μου ἐπαινεῖ.','He meter mou epainei.','My mother approves.'],['Βραδὺς ὁ μάγειρος.','Bradus ho mageiros.','The cook is slow.']]],
  [/labourer/i,[['Ἔργον ζητῶ.','Ergon zeto.','I’m looking for work.'],['Ὀβολὸς τὴν ἡμέραν.','Obolos ten hemeran.','An obol a day.'],['Ἡ στέγη ῥεῖ.','He stege rhei.','The roof leaks.'],['Ἔργον δ’ οὐδὲν ὄνειδος.','Ergon d’ ouden oneidos.','Work is no disgrace.']]],
  [/mason|builder|sculptor/i,[['Πόνος πόνῳ πόνον φέρει.','Ponos ponoi ponon pherei.','Toil brings toil upon toil.'],['Βαρὺς ὁ λίθος.','Barus ho lithos.','The stone is heavy.'],['Χαλεπὰ τὰ καλά.','Khalepa ta kala.','Beautiful things are hard.'],['Ὀρθὸς ὁ τοῖχος.','Orthos ho toikhos.','The wall is straight.'],['Ἀνάγκη.','Ananke.','Necessity.']]],
  [/miner|furnace/i,[['Μέλας ὁ σίδηρος.','Melas ho sideros.','The iron is dark.'],['Χλωρὸς ὁ λίθος.','Khloros ho lithos.','The stone is green.'],['Ἥφαιστε, βοήθει.','Hephaiste, boethei.','Hephaestus, help me.'],['Θερμὴ ἡ κάμινος.','Therme he kaminos.','The furnace is hot.'],['Ξύλα, ξύλα!','Xula, xula!','Wood, more wood!']]],
  [/woodcutter|carpenter|artisan/i,[['Ὀξὺς ὁ πέλεκυς.','Oxus ho pelekus.','The axe is sharp.'],['Δένδρον πίπτει!','Dendron piptei!','Tree falling!'],['Καλὴ ἡ θύρα.','Kale he thura.','A fine door.'],['Τέχνη τύχην ἔστερξε.','Tekhne tukhen esterxe.','Craft and luck love each other.']]],
  [/potter/i,[['Καλὸς ὁ κέραμος.','Kalos ho keramos.','A fine pot.'],['Ὁ τροχὸς στρέφεται.','Ho trokhos strephetai.','The wheel turns.'],['Κεραμεὺς κεραμεῖ κοτέει.','Kerameus keramei kotei.','Potter envies potter.'],['Θερμὴ ἡ κάμινος.','Therme he kaminos.','The kiln is hot.']]],
  [/weaver/i,[['Ἕτοιμος ὁ ἱστός.','Hetoimos ho histos.','The loom is ready.'],['Λεπτὸν τὸ νῆμα.','Lepton to nema.','The thread is fine.'],['Ἀθηνᾶ Ἐργάνη, βοήθει.','Athena Ergane, boethei.','Athena of crafts, help me.'],['Καλὸν τὸ ἱμάτιον.','Kalon to himation.','A fine cloak.']]],
  [/priest/i,[['Οἱ θεοὶ ὁρῶσιν.','Hoi theoi horosin.','The gods are watching.'],['Εὐφημεῖτε.','Euphemeite.','Keep a holy silence.'],['Ἑκὰς ἑκὰς ἔστε, βέβηλοι.','Hekas hekas este, bebeloi.','Stand back, the uninitiated!'],['Θῦσον τοῖς θεοῖς.','Thuson tois theois.','Sacrifice to the gods.'],['Ἀγαθοὶ οἱ οἰωνοί.','Agathoi hoi oionoi.','The omens are good.']]],
  [/^actor/i,[['Ἰοὺ ἰού!','Iou iou!','Alas, alas!'],['Ὦ τάλας ἐγώ.','O talas ego.','Oh, wretched me.'],['Βρεκεκεκὲξ κοὰξ κοάξ!','Brekekekex koax koax!','Brekekekex koax koax! (the frogs)'],['Ποῦ τὸ προσωπεῖον;','Pou to prosopeion?','Where’s my mask?'],['Οἴμοι.','Oimoi.','Woe is me.']]],
  [/poet|lyre/i,[['Ἄνδρα μοι ἔννεπε, Μοῦσα.','Andra moi ennepe, Mousa.','Tell me, Muse, of the man.'],['Μῆνιν ἄειδε, θεά.','Menin aeide, thea.','Sing, goddess, of the wrath.'],['Ἔρος δηὖτέ μ’ ὁ λυσιμελὴς δόνει.','Eros deute m’ ho lusimeles donei.','Love, the limb-loosener, shakes me again.'],['Μοῦσαι, ἔλθετε.','Mousai, elthete.','Come, Muses.']]],
  [/athlete/i,[['Νίκη!','Nike!','Victory!'],['Εἰς Ὀλυμπίαν!','Eis Olumpian!','To Olympia!'],['Θᾶττον!','Thatton!','Faster!'],['Αἰὲν ἀριστεύειν.','Aien aristeuein.','Always be the best.'],['Ἀσθμαίνω.','Asthmaino.','I’m out of breath.']]],
  [/physician/i,[['Ὁ βίος βραχύς, ἡ δὲ τέχνη μακρή.','Ho bios brakhus, he de tekhne makre.','Life is short, the art is long.'],['Ὠφελεῖν ἢ μὴ βλάπτειν.','Ophelein e me blaptein.','Help, or at least do no harm.'],['Δεῖξον τὴν γλῶτταν.','Deixon ten glottan.','Show me your tongue.'],['Ἀσκληπιέ, ἴασαι.','Asklepie, iasai.','Asclepius, heal.']]],
  [/water/i,[['Ἄριστον μὲν ὕδωρ.','Ariston men hudor.','Water is best.'],['Ψυχρὸν τὸ ὕδωρ.','Psukhron to hudor.','The water is cold.'],['Βαρεῖα ἡ ὑδρία.','Bareia he hudria.','The jug is heavy.'],['Πίε, ὦ φίλε.','Pie, o phile.','Drink, friend.']]],
  [/scribe|scholar/i,[['Ἓν οἶδα, ὅτι οὐδὲν οἶδα.','Hen oida, hoti ouden oida.','I know one thing: that I know nothing.'],['Γράμματα μανθάνειν δεῖ.','Grammata manthanein dei.','One must learn one’s letters.'],['Μέγα βιβλίον, μέγα κακόν.','Mega biblion, mega kakon.','A big book is a big evil.'],['Πάντα ῥεῖ.','Panta rhei.','Everything flows.']]],
  [/guard|drill/i,[['Ἀλαλαί!','Alalai!','Alalai! (war cry)'],['Ἢ τὰν ἢ ἐπὶ τᾶς.','E tan e epi tas.','With your shield or on it.'],['Μολὼν λαβέ.','Molon labe.','Come and take it.'],['Τὴν τάξιν τηρεῖτε!','Ten taxin tereite!','Hold the line!'],['Τίς εἶ;','Tis ei?','Who goes there?']]],
  [/gardener|grove/i,[['Θάλλει τὰ ἄνθη.','Thallei ta anthe.','The flowers are blooming.'],['Ῥόδα καλά.','Rhoda kala.','Lovely roses.'],['Ἡσυχία.','Hesukhia.','Peace and quiet.'],['Μὴ πάτει τὴν πόαν.','Me patei ten poan.','Keep off the grass.']]],
  [/horse/i,[['Ἵπποι ταχεῖς!','Hippoi takheis!','Swift horses!'],['Ἄριστος ὁ Λιβυκὸς ἵππος.','Aristos ho Libukos hippos.','The Libyan horse is the best.'],['Ὠνοῦ ἵππον.','Onou hippon.','Buy a horse.']]]
]

// Revellers greet the player with lines from their own procession.
export const festivalLines={
  athena:[
    ['Χαῖρε, Ἀθηνᾶ!','Khaire, Athena!','Hail, Athena!'],
    ['Ὡς καλὸς ὁ πέπλος!','Hos kalos ho peplos!','How beautiful the robe is!'],
    ['Ἰδού, ἡ γλαῦξ!','Idou, he glaux!','Look, the owl!']
  ],
  poseidon:[
    ['Χαῖρε, Πόσειδον!','Khaire, Poseidon!','Hail, Poseidon!'],
    ['Σῷζε τοὺς ναύτας!','Soize tous nautas!','Keep the sailors safe!'],
    ['Ἰδού, αἱ νῆες!','Idou, hai nees!','Look, the ships!']
  ],
  demeter:[
    ['Χαῖρε, Δήμητερ!','Khaire, Demeter!','Hail, Demeter!'],
    ['Λάβε ἄρτον!','Labe arton!','Take some bread!'],
    ['Πολὺς ὁ σῖτος!','Polus ho sitos!','What a harvest of grain!']
  ],
  apollo:[
    ['Ἰὴ Παιάν!','Ie Paian!','Hail, Apollo the healer!'],
    ['Ἄκουε τῆς λύρας!','Akoue tes luras!','Listen to the lyre!'],
    ['Ἄγε, χορεύωμεν!','Age, khoreuomen!','Come, let us dance!']
  ],
  zeus:[
    ['Χαῖρε, Ζεῦ Σωτήρ!','Khaire, Zeu Soter!','Hail, Zeus the Saviour!'],
    ['Ἰδού, αἴθρη!','Idou, aithre!','Look, clear skies!'],
    ['Ἔπαυσεν ὁ χειμών.','Epausen ho kheimon.','The storm has ended.']
  ],
  hades:[
    ['Χαῖρε, Πλούτων!','Khaire, Plouton!','Hail, Plouton, giver of wealth!'],
    ['Ἰδού, ὁ σίδηρος!','Idou, ho sideros!','Look, the iron!'],
    ['Φυλάσσετε τοὺς λύχνους!','Phulassete tous lukhnous!','Keep your lamps lit!']
  ],
  hera:[
    ['Ὑμὴν Ὑμέναιε!','Humen Humenaie!','Hymen, god of weddings!'],
    ['Χαῖρε, Ἥρα!','Khaire, Hera!','Hail, Hera!'],
    ['Εὐτυχεῖτε, ὦ νυμφίοι!','Eutukheite, o numphioi!','Good fortune to the couple!']
  ],
  hermes:[
    ['Χαῖρε, Ἑρμῆ!','Khaire, Herme!','Hail, Hermes!'],
    ['Κοινὸς Ἑρμῆς!','Koinos Hermes!','Hermes shares the luck!'],
    ['Εὐπλοΐα!','Euploia!','Fair sailing!']
  ]
}

// Greek voices read modern monotonic spelling, so drop breathings and iota
// subscripts and turn graves and circumflexes into the single accent.
export function monotonic(text){
  return text.normalize('NFD').replace(/[̓̔ͅ]/g,'').replace(/[̀͂]/g,'́').normalize('NFC')
}

// Every distinct line, and the id its recording is stored under.
export const allLines=[...new Map([...common,...greekTrader,...trades.flatMap(([,l])=>l),...Object.values(festivalLines).flat()].map(l=>[l[0],l])).values()]
export function clipId(text){
  let h=2166136261
  for(const c of text){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}
  return h.toString(16).padStart(8,'0')
}

// The recorded voices: pitch shift from Melina's own voice, speaking rate in
// words per minute and, since she won't speak slower than about 150, a tempo
// stretch for slower voices. Each citizen keeps one of their gender's voices.
export const voices={
  f0:{pitch:1,rate:150},
  f1:{pitch:1.07,rate:166},
  f2:{pitch:.95,rate:150,tempo:.9},
  m0:{pitch:.9,rate:150},
  m1:{pitch:.86,rate:150,tempo:.92},
  m2:{pitch:.93,rate:162}
}
