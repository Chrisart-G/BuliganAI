export interface SituationalGuide {
  id: string;
  titleEn: string;
  titleHil: string;
  keywords: RegExp;
  stepsEn: string;
  stepsHil: string;
  ragSummary: string;
}

export const SITUATIONAL_SURVIVAL_GUIDES: SituationalGuide[] = [
  {
    id: 'trapped_flood',
    titleEn: 'Trapped in a Flooded Room or Rising Water',
    titleHil: 'Na-trap sa Sulod sang Kwarto ukon Balay nga May Baha',
    keywords: /(trap.*(flood|baha|water|room|house|roof)|stuck.*(flood|baha|water)|rising water|taas.*tubig.*kwarto|na-?trap.*baha)/i,
    stepsEn:
      '🚨 **TRAPPED IN FLOODWATER — IMMEDIATE SURVIVAL STEPS:**\n\n' +
      '1. **Move to the highest level immediately**: Go to the 2nd floor or roof. Do NOT stay in a closed attic with no exit where rising water can trap you.\n' +
      '2. **Cut electricity safely**: Turn off the main breaker ONLY if your hands and feet are dry and you are NOT standing in water.\n' +
      '3. **Signal rescuers**: Hang a bright cloth/towel outside the window, blow a whistle 3 times, or flash your phone light at night.\n' +
      '4. **Do NOT swim in fast-moving floodwater**: Stay on stable high ground and hold onto floating containers (sealed empty water jugs) if needed.\n' +
      '5. **Call for rescue**: Report your exact Barangay, Purok, and number of people trapped.\n\n' +
      '📞 **MDRRMO Hinigaran Rescue**: 0920-918-2838 / 0917-849-3021\n' +
      '📞 **BFP Search & Rescue**: 0939-923-4512',
    stepsHil:
      '🚨 **NA-TRAP SA BAHA — GILAYON NGA HIMUON:**\n\n' +
      '1. **Saka sa pinakamataas nga parte**: Kadto sa 2nd floor ukon sa atop. INDI magtinir sa sirado nga kisame nga wala sang gwaan.\n' +
      '2. **Patya ang main breaker**: Himua lang ini kung MALA ang imo kamot kag tiil kag wala ka nagatindog sa tubig.\n' +
      '3. **Maghatag sang senyales sa rescuers**: Magbitay sang masilaw nga tela sa bintana, magpito sang 3 ka beses, ukon magpasiga sang flashlight.\n' +
      '4. **INDI maglangoy sa mabaskog nga sulog sang baha**: Magpabilin sa mataas nga lugar.\n' +
      '5. **Tawag sang rescue**: Isugid ang imo eksakto nga Barangay, Purok, kag pila kamo ka tawo.\n\n' +
      '📞 **MDRRMO Hinigaran Rescue**: 0920-918-2838\n' +
      '📞 **BFP Search & Rescue**: 0939-923-4512',
    ragSummary:
      'TRAPPED IN FLOOD: Move to highest floor/roof (never closed attic). Turn off breaker only if dry. Signal rescuers with bright cloth, 3 whistle blasts, or flashlight. Do not swim in fast current. Call MDRRMO 0920-918-2838 or BFP 0939-923-4512 with Barangay & Purok.',
  },
  {
    id: 'trapped_rubble',
    titleEn: 'Trapped Under Rubble (Earthquake / Landslide)',
    titleHil: 'Na-trap sa Idalom sang Gumba / Landslide ukon Linog',
    keywords: /(trap.*(rubble|debris|landslide|earthquake|linog|guho|collapsed)|buried|under.*wall|na-?trap.*(linog|landslide))/i,
    stepsEn:
      '🚨 **TRAPPED UNDER RUBBLE / DEBRIS:**\n\n' +
      '1. **Protect your breathing**: Cover your mouth and nose with your shirt or cloth to avoid inhaling dust.\n' +
      '2. **Do NOT light matches or lighters**: There may be leaking LPG/gas nearby.\n' +
      '3. **Tap instead of shouting**: Shouting wastes oxygen and makes you inhale dust. Tap rhythmically on a pipe, metal, or wall—or blow a whistle.\n' +
      '4. **Stay calm and conserve energy**: Send an SMS with your exact Barangay/Purok to MDRRMO if you have weak signal.\n\n' +
      '📞 **MDRRMO Hinigaran Rescue**: 0920-918-2838 | **BFP**: 0939-923-4512',
    stepsHil:
      '🚨 **NA-TRAP SA IDALOM SANG GUMBA / LANDSLIDE:**\n\n' +
      '1. **Tabuni ang ilong kag baba** gamit ang bayo ukon panyo para indi makahaklo sang yab-ok.\n' +
      '2. **INDI magpasiga sang posporo ukon lighter** bangud basi may gas leak.\n' +
      '3. **Magtuktok sa tubo ukon dingding** imbes nga magsinggit para makatipig sang hangin kag kusog (ukon magpito).\n' +
      '4. **Magpakalma kag magpadala sang text** sa MDRRMO kung may signal.\n\n' +
      '📞 **MDRRMO Hinigaran Rescue**: 0920-918-2838 | **BFP**: 0939-923-4512',
    ragSummary:
      'TRAPPED UNDER RUBBLE: Cover mouth/nose with cloth. No matches/lighters (gas leak risk). Tap on pipes/walls or blow whistle instead of shouting to save oxygen. Call/SMS MDRRMO 0920-918-2838 or BFP 0939-923-4512.',
  },
  {
    id: 'trapped_fire',
    titleEn: 'Trapped in a Smoke-Filled / Burning Room',
    titleHil: 'Na-trap sa Kwarto nga May Sunog kag Aso',
    keywords: /(trap.*(fire|sunog|smoke|aso)|smoke.*room|can.?t escape.*fire)/i,
    stepsEn:
      '🔥 **TRAPPED IN A BURNING / SMOKE-FILLED ROOM:**\n\n' +
      '1. **Stay low**: Clean air is near the floor—crawl on hands and knees.\n' +
      '2. **Feel the door first**: Use the back of your hand. If the door or doorknob is hot, DO NOT open it.\n' +
      '3. **Seal the room**: Stuff wet towels, clothes, or blankets under the door crack to block smoke.\n' +
      '4. **Signal from a window**: Open a window slightly for air and wave a bright cloth or flashlight to alert BFP firefighters.\n\n' +
      '📞 **BFP Hinigaran Fire Station**: 0939-923-4512 / (034) 391-7822',
    stepsHil:
      '🔥 **NA-TRAP SA KWARTO NGA MAY SUNOG KAG ASO:**\n\n' +
      '1. **Magkamang sa salog**: Ara sa idalom ang matinlo nga hangin.\n' +
      '2. **Hikapa anay ang puertahan**: Kung mainit ang puertahan ukon doorknob, INDI pagbuksi.\n' +
      '3. **Sanggaha ang idalom sang puertahan** sang basa nga tualya ukon bayo para indi makasulod ang aso.\n' +
      '4. **Magpakita sa bintana** kag magwagayway sang tela ukon flashlight para makita sang bombero.\n\n' +
      '📞 **BFP Hinigaran Fire Station**: 0939-923-4512 / (034) 391-7822',
    ragSummary:
      'TRAPPED IN FIRE/SMOKE: Crawl low under smoke. Feel door with back of hand—if hot, do not open. Seal door gaps with wet towels. Signal rescuers from window. Call BFP Hinigaran 0939-923-4512.',
  },
  {
    id: 'storm_surge',
    titleEn: 'Storm Surge & Coastal Flooding (Gargato, Miranda, Bocana, Calapi)',
    titleHil: 'Storm Surge / Daku nga Balod sa Baybayon',
    keywords: /(storm surge|tsunami|balod|seawall|coastal|baybay|receding water|high tide)/i,
    stepsEn:
      '🌊 **STORM SURGE / COASTAL EMERGENCY (HINIGARAN COASTAL BARANGAYS):**\n\n' +
      '1. **Evacuate inland/uphill IMMEDIATELY**: If you live in coastal barangays (Gargato, Miranda, Bocana, Calapi, Tuguis), move inland BEFORE the typhoon makes landfall.\n' +
      '2. **Warning sign**: If the sea suddenly pulls back unusually far, a dangerous surge or tsunami may follow—run to higher ground immediately.\n' +
      '3. **Never stay near seawalls or river mouths** during typhoon signals.\n\n' +
      '📞 **MDRRMO Hinigaran**: 0920-918-2838',
    stepsHil:
      '🌊 **STORM SURGE / BALOD SA BAYBAYON SANG HINIGARAN:**\n\n' +
      '1. **Mag-evacuate gilayon palayo sa baybay**: Ang mga residente sang Gargato, Miranda, Bocana, Calapi, kag Tuguis dapat magsaylo sa mataas nga lugar ANTES mag-abot ang bagyo.\n' +
      '2. **Senyales sang peligro**: Kung gulpi maghunas sang tuman ang dagat, magdalagan gilayon sa mataas nga lugar.\n' +
      '3. **Indi magpabilin malapit sa seawall** ukon suba.\n\n' +
      '📞 **MDRRMO Hinigaran**: 0920-918-2838',
    ragSummary:
      'STORM SURGE: Coastal Hinigaran barangays (Gargato, Miranda, Bocana, Calapi, Tuguis) must evacuate inland/uphill before landfall. Rapidly receding sea = immediate danger. Call MDRRMO 0920-918-2838.',
  },
  {
    id: 'electrocution',
    titleEn: 'Electrocution & Fallen Live Electric Wires',
    titleHil: 'Nakuryente / Natumba nga Poste kag Live Wire',
    keywords: /(electrocute|electric|kuryente|nakuryente|live wire|fallen wire|power line|poste|noneco)/i,
    stepsEn:
      '⚡ **ELECTROCUTION & LIVE WIRES SAFETY:**\n\n' +
      '1. **DO NOT touch the person** if they are still in contact with electricity or standing in electrified floodwater.\n' +
      '2. **Turn off the main power source** first (circuit breaker), or use a completely DRY wooden broom/plastic pole to push the wire away.\n' +
      '3. **Downed NONECO power lines**: Stay at least **10 meters (30 feet)** away—assume every fallen wire is live.\n' +
      '4. **Call medical/rescue immediately** once the power is safely disconnected.\n\n' +
      '📞 **MDRRMO**: 0920-918-2838 | **RHU Clinic**: 0919-834-5510 | **BFP**: 0939-923-4512',
    stepsHil:
      '⚡ **NAKURYENTE KAG NATUMBA NGA LIVE WIRE:**\n\n' +
      '1. **INDI pagtanduga ang tawo** kung ara pa siya sa kuryente ukon sa tubig nga may live wire.\n' +
      '2. **Patya anay ang main breaker**, ukon gamit sang MALA gid nga kahoy para ipahilayo ang wire.\n' +
      '3. **Natumba nga linya sang NONECO**: Magpalayo sang indi magnubo sa **10 metros**.\n' +
      '4. **Tawag gilayon sang bulig medikal** pagkatapos mapatay ang kuryente.\n\n' +
      '📞 **MDRRMO**: 0920-918-2838 | **RHU**: 0919-834-5510',
    ragSummary:
      'ELECTROCUTION / LIVE WIRES: Never touch victim while connected to power. Cut main breaker first or use dry wood. Stay 10m+ from downed NONECO lines. Call MDRRMO 0920-918-2838 or RHU 0919-834-5510.',
  },
  {
    id: 'drowning_cpr',
    titleEn: 'Drowning / Near-Drowning & Basic CPR',
    titleHil: 'Nalumos / Near-Drowning kag Basic CPR',
    keywords: /(drown|drowning|nalumos|lumos|cpr|not breathing|wala nagaginhawa)/i,
    stepsEn:
      '🛟 **DROWNING / NOT BREATHING — EMERGENCY STEPS:**\n\n' +
      '1. **Rescue safely**: Throw a rope, life vest, or empty sealed gallon jug—do NOT jump into strong currents if you cannot swim safely.\n' +
      '2. **Check responsiveness & breathing**: Lay the person flat on their back on a firm surface.\n' +
      '3. **If NOT breathing**: Start **Chest Compressions (CPR)** — push hard and fast in the center of the chest (100–120 pushes per minute, ~5 cm deep).\n' +
      '4. **If breathing**: Place them on their side (**recovery position**) so water can drain from the mouth and keep them warm.\n' +
      '5. **Rush to Hinigaran RHU / Hospital** immediately.\n\n' +
      '📞 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO Rescue**: 0920-918-2838',
    stepsHil:
      '🛟 **NALUMOS / WALA NAGAGINHAWA:**\n\n' +
      '1. **Luwas sing halong**: Ihaboy ang pisi ukon salbabida—indi maglumpat sa mabaskog nga sulog.\n' +
      '2. **Tan-awa kung nagaginhawa**: Pahigdaa sa patag nga lugar.\n' +
      '3. **Kung WALA nagaginhawa**: Sugdi ang **Chest Compressions (CPR)** — iduso sing mabaskog kag madasig ang tunga sang dughan (100–120 ka beses kada minuto).\n' +
      '4. **Kung nagaginhawa**: Patakilira (recovery position) para makagwa ang tubig sa baba kag tabuni sang habol.\n\n' +
      '📞 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO**: 0920-918-2838',
    ragSummary:
      'DROWNING/CPR: Rescue with rope/flotation. If not breathing, start chest compressions (center of chest, 100-120/min). If breathing, place on side (recovery position). Rush to Hinigaran RHU 0919-834-5510 or MDRRMO 0920-918-2838.',
  },
  {
    id: 'leptospirosis',
    titleEn: 'Leptospirosis & Wading in Floodwater',
    titleHil: 'Leptospirosis kag Paglubog sa Tubig Baha',
    keywords: /(lepto|leptospirosis|wade|wading|flood.*wound|baha.*pilas|rat urine)/i,
    stepsEn:
      '🦠 **FLOODWATER EXPOSURE & LEPTOSPIROSIS PREVENTION:**\n\n' +
      '1. **Wash immediately**: Thoroughly wash feet, legs, and any cuts with clean water and soap as soon as you exit floodwater.\n' +
      '2. **Visit Hinigaran RHU within 24–48 hours**: Ask a health worker about **prophylaxis** (preventive medication)—especially if you had an open wound.\n' +
      '3. **Watch for symptoms** (fever, calf muscle pain, red eyes, headache, yellowing skin) for up to 2 weeks and seek medical care immediately.\n\n' +
      '🏥 **Hinigaran Rural Health Unit (RHU)**: Poblacion 1 — 📞 **0919-834-5510**',
    stepsHil:
      '🦠 **LEPTOSPIROSIS KAG PAGLUBOG SA BAHA:**\n\n' +
      '1. **Hugas gilayon**: Hugasi sing maayo ang tiil kag pilas gamit ang matinlo nga tubig kag sabon.\n' +
      '2. **Magkadto sa Hinigaran RHU sa sulod sang 24–48 oras** para sa prophylaxis (bulong kontra leptospirosis), labi na kung may pilas ka.\n' +
      '3. **Bantayi ang sintomas**: Hilanat, sakit sa batiis, mapula nga mata, sakit sang ulo—magpakonsulta gilayon.\n\n' +
      '🏥 **Hinigaran RHU**: Poblacion 1 — 📞 **0919-834-5510**',
    ragSummary:
      'LEPTOSPIROSIS: Wash thoroughly with soap and clean water after floodwater exposure. Visit Hinigaran RHU (0919-834-5510) within 24-48h for prophylaxis, especially with open wounds.',
  },
  {
    id: 'snake_bite',
    titleEn: 'Snake or Animal Bite During Floods',
    titleHil: 'Kagat sang Man-og / Sapat sa Tion sang Baha',
    keywords: /(snake|man-?og|bite|kagat|venom|dog bite)/i,
    stepsEn:
      '🐍 **SNAKE BITE EMERGENCY FIRST AID:**\n\n' +
      '1. **Keep the person calm and STILL**: Movement spreads venom faster.\n' +
      '2. **Keep the bitten limb below heart level** and remove rings/watches/tight clothing before swelling starts.\n' +
      '3. **DO NOT** cut the wound, suck out the venom, apply ice, or tie a tight tourniquet.\n' +
      '4. **Rush immediately to the nearest hospital / Hinigaran RHU** for antivenom assessment.\n\n' +
      '🏥 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO**: 0920-918-2838',
    stepsHil:
      '🐍 **KAGAT SANG MAN-OG — FIRST AID:**\n\n' +
      '1. **Magpakalma kag INDI maghulag-hulag** para indi maglapta dayon ang hilo.\n' +
      '2. **Ipaidalom sa lebel sang tagipusuon** ang nakagtan nga parte kag huksa ang singsing ukon relo.\n' +
      '3. **INDI** paghiwaon, indi pagsuyopon ang hilo, kag indi maghigot sang hugot nga tourniquet.\n' +
      '4. **Dal-a gilayon sa ospital / Hinigaran RHU**.\n\n' +
      '🏥 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO**: 0920-918-2838',
    ragSummary:
      'SNAKE BITE: Keep victim calm and still, limb below heart level. Do NOT cut, suck venom, or apply tight tourniquet. Rush to Hinigaran RHU 0919-834-5510 or MDRRMO 0920-918-2838.',
  },
  {
    id: 'vulnerable_care',
    titleEn: 'Caring for Babies, Pregnant Women, Elderly & PWDs',
    titleHil: 'Pag-atipan sa Bata, Nagabusong, Tigulang kag PWD',
    keywords: /(baby|infant|child|pregnant|labor|nagabusong|elderly|senior|tigulang|pwd|disabled|wheelchair|fever)/i,
    stepsEn:
      '👨‍👩‍👧 **VULNERABLE FAMILY MEMBERS (PREGNANT / INFANTS / ELDERLY / PWD):**\n\n' +
      '1. **Preemptive Evacuation**: Evacuate early BEFORE roads flood—do not wait for the height of the storm.\n' +
      '2. **Pack essentials**: Maintenance medicines (blood pressure, insulin, asthma inhaler), infant formula/diapers, clean drinking water, and medical records in a waterproof bag.\n' +
      '3. **Pregnant woman in labor or medical emergency**: Call Hinigaran RHU or MDRRMO immediately for priority rescue transport.\n\n' +
      '🏥 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO Rescue**: 0920-918-2838',
    stepsHil:
      '👨‍👩‍👧 **PARA SA NAGABUSONG, BATA, TIGULANG KAG PWD:**\n\n' +
      '1. **Mag-evacuate sang temprano** antes magbaha ang dalan.\n' +
      '2. **Dal-a ang importante nga gamit**: Maintenance nga bulong, gatas/diaper sang bata, matinlo nga tubig, kag medical records sa waterproof nga bag.\n' +
      '3. **Kung nagasakit na ang tiyan sang nagabusong**: Tawgi gilayon ang Hinigaran RHU ukon MDRRMO para sa priority rescue.\n\n' +
      '🏥 **Hinigaran RHU**: 0919-834-5510 | **MDRRMO**: 0920-918-2838',
    ragSummary:
      'VULNERABLE CARE (Pregnant/Infant/Elderly/PWD): Evacuate early. Pack maintenance meds, baby supplies, clean water. For labor or urgent medical transport, call Hinigaran RHU 0919-834-5510 or MDRRMO 0920-918-2838.',
  },
  {
    id: 'water_purification',
    titleEn: 'Safe Drinking Water & Food During Blackouts',
    titleHil: 'Pagtinlo sang Tubig nga Ililimon kag Pagkaon sa Blackout',
    keywords: /(purify|clean water|drinking water|boil water|ililimon|tubig.*imnon|food safety|spoiled|diarrhea)/i,
    stepsEn:
      '💧 **MAKING DRINKING WATER SAFE OFFLINE:**\n\n' +
      '1. **Boiling (Best)**: Filter cloudy water through a clean cloth, then bring to a rolling boil for **1 to 3 minutes**. Let cool in a clean covered container.\n' +
      '2. **Household Bleach (if no fuel to boil)**: Add **2 drops** of plain, unscented liquid chlorine bleach per **1 liter** of clear water, stir, and wait **30 minutes** before drinking.\n' +
      '3. **Food Safety**: Discard perishable food left unrefrigerated for more than 4 hours during a blackout or touched by floodwater.',
    stepsHil:
      '💧 **PAGTINLO SANG TUBIG NGA ILILIMON:**\n\n' +
      '1. **Pabukala (Pinakamaayo)**: Salaa anay sa matinlo nga tela, dayon pabukala sang **1 tubtob 3 ka minuto** kag pabugnawa sa may takop nga suludlan.\n' +
      '2. **Kung wala panggatong**: Magbutang sang **2 ka tulo** sang plain nga bleach (wala baho) sa kada **1 ka litro** nga tubig, halua, kag maghulat sang **30 minutos** antes imnon.\n' +
      '3. **Pagkaon**: Indi pagkaona ang pagkaon nga nalab-ot sang baha ukon naglain na ang baho.',
    ragSummary:
      'WATER PURIFICATION: Filter through clean cloth and boil 1-3 minutes, OR add 2 drops unscented bleach per liter and wait 30 minutes. Discard flood-contaminated food.',
  },
  {
    id: 'blackout_battery_generator',
    titleEn: 'Blackout, Generator Safety & Phone Battery Conservation',
    titleHil: 'Brownout, Generator Safety kag Pagtipig sang Battery',
    keywords: /(blackout|brownout|no electricity|wala kuryente|generator|candle|kandila|battery|low bat)/i,
    stepsEn:
      '🔋 **BLACKOUT, GENERATOR & BATTERY SURVIVAL:**\n\n' +
      '1. **Generator Safety (CRITICAL)**: NEVER run a generator inside your house, garage, or near open windows—carbon monoxide gas is invisible and fatal. Keep it outdoors at least 6 meters away.\n' +
      '2. **Candle Safety**: Place candles on a stable plate/ceramic dish away from curtains and never leave them burning while sleeping.\n' +
      '3. **Save Phone Battery**: Turn on **Airplane Mode** (BuliganAI still works 100% offline!), lower screen brightness, and close unused apps.',
    stepsHil:
      '🔋 **BROWNOUT, GENERATOR KAG PAGTIPIG SANG BATTERY:**\n\n' +
      '1. **Generator Safety**: INDI gid pagpaandaron ang generator sa sulod sang balay ukon malapit sa bintana—makapatay ang aso (carbon monoxide). Ibutang ini sa gwa.\n' +
      '2. **Kandila**: Ibutang sa pinggan palayo sa kurtina kag patya antes magtulog.\n' +
      '3. **Tipig Battery**: I-on ang **Airplane Mode** (gagana gihapon ang BuliganAI offline!) kag panubua ang brightness sang screen.',
    ragSummary:
      'BLACKOUT SAFETY: Never run generators indoors (fatal carbon monoxide). Keep candles safe. Enable Airplane Mode + low brightness to save phone battery—BuliganAI works 100% offline.',
  },
  {
    id: 'missing_person',
    titleEn: 'Missing Family Member / Reconnection',
    titleHil: 'Nadula nga Miyembro sang Pamilya',
    keywords: /(missing|lost.*family|can.?t find|nadula|hindi makita|reunite|separated)/i,
    stepsEn:
      '🔎 **MISSING FAMILY MEMBER PROTOCOL (HINIGARAN):**\n\n' +
      '1. **Prepare key details**: Full name, age, last seen location (Barangay/Purok), clothing worn, and a recent photo.\n' +
      '2. **Check Barangay Evacuation Lists**: Visit or ask the Barangay Evacuation Focal Person—evacuees are logged upon arrival.\n' +
      '3. **Report immediately** to:\n' +
      '   • **PNP Hinigaran Police Station**: 0998-598-7430 / (034) 391-7711\n' +
      '   • **MDRRMO Hinigaran**: 0920-918-2838',
    stepsHil:
      '🔎 **NADULA NGA MIYEMBRO SANG PAMILYA:**\n\n' +
      '1. **Ihanda ang impormasyon**: Kumpleto nga ngalan, edad, ulihi nga nakit-an (Barangay/Purok), suksok nga bayo, kag litrato.\n' +
      '2. **Usisaa ang lista sa Evacuation Center** sa inyo barangay.\n' +
      '3. **I-report gilayon** sa:\n' +
      '   • **PNP Hinigaran**: 0998-598-7430 / (034) 391-7711\n' +
      '   • **MDRRMO Hinigaran**: 0920-918-2838',
    ragSummary:
      'MISSING PERSON: Prepare name, age, last seen barangay, clothes, photo. Check barangay evacuation logs. Report to PNP Hinigaran 0998-598-7430 and MDRRMO 0920-918-2838.',
  },
  {
    id: 'sos_signals',
    titleEn: 'SOS Rescue Signals & Staying Calm',
    titleHil: 'SOS Rescue Signals kag Pagpakalma',
    keywords: /(sos|whistle|pito|signal.*rescue|panic|scared|nahadlok|anxious|calm down)/i,
    stepsEn:
      '🆘 **SOS RESCUE SIGNALS & STAYING CALM:**\n\n' +
      '1. **Universal SOS Signal**: **3 short blasts** on a whistle (or **3 flashlight flashes**), pause, and repeat. Rescuers recognize 3-in-a-row as an emergency distress call.\n' +
      '2. **If feeling panicked**: Breathe in slowly for **4 seconds**, hold for **4 seconds**, breathe out for **4 seconds** (Box Breathing). Focus on one safe step at a time.\n' +
      '3. **Emergency Rescue**: Call **MDRRMO Hinigaran: 0920-918-2838**.',
    stepsHil:
      '🆘 **SOS SENYALES KAG PAGPAKALMA:**\n\n' +
      '1. **SOS Signal**: **3 ka pito** (ukon **3 ka pasiga sang flashlight**), untat kadali, dayon sulita. Kilala ini sang mga rescuer nga pangayo sang bulig.\n' +
      '2. **Kung ginakulbaan**: Ginhawa sing madalom sulod sa **4 segundos**, pugngi sang **4 segundos**, kag pagwaa sang **4 segundos**.\n' +
      '3. **Tawag sang Rescue**: **MDRRMO Hinigaran: 0920-918-2838**.',
    ragSummary:
      'SOS SIGNALS: 3 whistle blasts or 3 flashlight flashes repeated = universal distress signal. Use 4-4-4 breathing to stay calm. MDRRMO 0920-918-2838.',
  },
  {
    id: 'go_bag_checklist',
    titleEn: '72-Hour Emergency Go-Bag Checklist',
    titleHil: '72-Hour Emergency Go-Bag Checklist',
    keywords: /(go-?bag|emergency kit|what to bring|what to pack|ano dal-?on|balon|evacuation bag)/i,
    stepsEn:
      '🎒 **72-HOUR EMERGENCY GO-BAG CHECKLIST:**\n\n' +
      '1. **Water & Food**: 3 days drinking water (1 gallon/person/day) + ready-to-eat canned goods & biscuits.\n' +
      '2. **Light & Communication**: Flashlight, extra batteries, whistle, fully charged power bank, and battery-powered AM/FM radio.\n' +
      '3. **First Aid & Hygiene**: Bandages, antiseptic, maintenance medicines, face masks, soap/alcohol.\n' +
      '4. **Documents & Cash**: Valid IDs, birth certificates, land titles in a **waterproof pouch**, plus small cash.\n' +
      '5. **Clothing**: Extra dry clothes, raincoat/poncho, and sturdy closed shoes.',
    stepsHil:
      '🎒 **72-HOUR EMERGENCY GO-BAG CHECKLIST:**\n\n' +
      '1. **Tubig kag Pagkaon**: Tubig para sa 3 ka adlaw + delata kag biskwit nga handa na kaonon.\n' +
      '2. **Suga kag Komunikasyon**: Flashlight, extra battery, pito (whistle), power bank, kag gamay nga radyo.\n' +
      '3. **First Aid**: Bandage, alcohol, maintenance nga bulong, kag sabon.\n' +
      '4. **Dokumento kag Kwarta**: Mga ID kag importante nga papel sa **waterproof nga pouch**, kag cash.\n' +
      '5. **Bayo**: Extra nga mala nga bayo, kapote, kag sapatos.',
    ragSummary:
      '72-HOUR GO-BAG: 3 days drinking water, ready-to-eat food, flashlight, whistle, power bank, radio, first-aid kit, maintenance meds, waterproof IDs/cash, dry clothes.',
  },
];

export function matchSituationalGuide(query: string): SituationalGuide | null {
  for (const guide of SITUATIONAL_SURVIVAL_GUIDES) {
    if (guide.keywords.test(query)) {
      return guide;
    }
  }
  return null;
}
