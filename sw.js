/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "aa5157a07ca0";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-darsana/lib-fundamentalsofvedantaphilosophyswamipratyagatmanandabangalore99999-text", "rare-darsana/lib-isherwood-christopher-ed-vedanta-for-the-western-world-marcel-rodd-text", "rare-darsana/lib-bim-eighteenth-century-asiatic-researches-or-asiatic-society-of-be-text", "rare-darsana/lib-eight-lectures-on-yoga-aleister-crowley-2004-sovereign-sanctuary-p-text", "rare-darsana/lib-katherine-tingley-and-her-raja-yoga-system-of-education-text", "rare-darsana/lib-christopher-isherwood-vedanta-for-the-western-world-3-text", "rare-darsana/lib-swami-ap-mukerji-the-doctrine-and-practice-of-yoga-text", "rare-darsana/lib-philosophical-essays-by-surendranath-dasgupta-text", "rare-darsana/lib-ksu-brnri-4218-lightofschoolofs0000agov-text", "rare-darsana/lib-thelifeandteachingsofsrimadhvacharyar-text", "rare-darsana/lib-vedantasara-by-sadananda-nikhilananda-text", "rare-darsana/lib-rbanms-1602-yogavasishthamah0000viha-text", "rare-darsana/lib-addressesattheparliamentofreligions-text", "rare-darsana/lib-laghuyogavasishtaenglishtranslation-text", "rare-darsana/lib-rajayogaandpatanjalisyogaaphorisms-text", "rare-darsana/lib-rkas-2429-threegreatachary0000unse-text", "rare-darsana/lib-rkas-653-yogamimansavolum0000unse-text", "rare-darsana/lib-anindianmonkhislifeandadventures-text", "rare-darsana/lib-mlbd-vedantasutras00vol-34-bada-text", "rare-darsana/lib-swami-sivananda-bhagavad-gita-1-text", "rare-darsana/lib-self-mastery-swami-paramananda-text", "rare-darsana/lib-karmayogaswamivivekanandabook-text", "rare-darsana/lib-patanjali-for-western-readers-text", "rare-darsana/lib-jnanayogaswamivivekanandabook-text", "rare-darsana/lib-india-history-resource-110525-text", "rare-darsana/lib-india-history-resource-110387-text", "rare-darsana/lib-sree-krishna-the-lord-of-love-text", "rare-darsana/lib-indianphilosophy0000radh-e2b0-text", "rare-darsana/lib-india-history-resource-41114-text", "rare-darsana/lib-india-history-resource-77177-text", "rare-darsana/lib-india-history-resource-88861-text", "rare-darsana/lib-ult-yogasutraofpatan0000mani-text", "rare-darsana/lib-india-history-resource-74144-text", "rare-darsana/lib-india-history-resource-87036-text", "rare-darsana/lib-india-history-resource-89770-text", "rare-darsana/lib-india-history-resource-89603-text", "rare-darsana/lib-india-history-resource-89604-text", "rare-darsana/lib-india-history-resource-90109-text", "rare-darsana/lib-india-history-resource-90244-text", "rare-darsana/lib-india-history-resource-90247-text", "rare-darsana/lib-gss-srivedantadesika0000knar-text", "rare-darsana/lib-auchityalamkarao00peterich-text", "rare-darsana/lib-expositionofveda00haugrich-text", "rare-darsana/lib-buildingofkosmos00besarich-text", "rare-darsana/lib-compendiumofraja00bombiala-text", "rare-darsana/lib-dialoguesonhindu00baneiala-text", "rare-darsana/lib-anenglishtransla00vaacuoft-text", "rare-darsana/lib-acompendiumofthe00asacuoft-text", "rare-darsana/lib-brahmaknowledgeo00barnrich-text", "rare-darsana/lib-brahmanastudyint02grisuoft-text", "rare-darsana/lib-teachingsofvedan00sukhrich-text", "rare-darsana/lib-thebhagavadgitah00xxxxuoft-text", "rare-darsana/lib-thekarmamaimaacm00keituoft-text", "rare-darsana/lib-thesamkhyasystem00keituoft-text", "rare-darsana/lib-thescienceandphi00viveuoft-text", "rare-darsana/lib-thevaiasesikasut00kanauoft-text", "rare-darsana/lib-vaishnaviterefor00rajarich-text", "rare-darsana/lib-ve00dantaphilosophabherich-text", "rare-darsana/lib-indianlogicatomi00keituoft-text", "rare-darsana/lib-introductiontoyo00besarich-text", "rare-darsana/lib-yogasystemofpata00wooduoft-text", "rare-darsana/lib-outlinesofindian00srinrich-text", "rare-darsana/lib-raajayogabeingle00viveuoft-text", "rare-darsana/lib-renaissanceindia00andruoft-text", "rare-darsana/lib-vedantaphilosoph00abherich-text", "rare-darsana/lib-dialoguesonhindu00banerich-text", "rare-darsana/lib-hinduphilosophyo01rangiala-text", "rare-darsana/lib-indian-philosophy-volume-2-text", "rare-darsana/lib-missionofourmast00madrrich-text", "rare-darsana/lib-mlbd-vedantasutras0048bada-text", "rare-darsana/lib-threelecturesont00meuluoft-text", "rare-darsana/lib-yogaortransforma00flagrich-text", "rare-darsana/lib-hinduphilosophyb00daviuoft-text", "rare-darsana/lib-hindurealismbein00chatiala-text", "rare-darsana/lib-bhagavadgita0000unse-g1d6-text", "rare-darsana/lib-hinduphilosophy00boseuoft-text", "rare-darsana/lib-schoolsofvedanta033449mbp-text", "rare-darsana/lib-yogaaphorismspa00conngoog-text", "rare-darsana/lib-amanualbudhismi02hardgoog-text", "rare-darsana/lib-essentialsofeast0000shas-text", "rare-darsana/lib-00709451-82702-emory-edu-text", "rare-darsana/lib-brahmadarsanamor00anan-1-text", "rare-darsana/lib-amanualofhindu00jacouoft-text", "rare-darsana/lib-completeworksofs0000abhe-text", "rare-darsana/lib-in-ernet-dli-2015-107848-text", "rare-darsana/lib-in-ernet-dli-2015-132749-text", "rare-darsana/lib-in-ernet-dli-2015-180533-text", "rare-darsana/lib-in-ernet-dli-2015-533777-text", "rare-darsana/lib-hathayogaoryogip0000will-text", "rare-darsana/lib-in-ernet-dli-2015-175463-text", "rare-darsana/lib-in-ernet-dli-2015-189336-text", "rare-darsana/lib-in-ernet-dli-2015-209386-text", "rare-darsana/lib-in-ernet-dli-2015-217437-text", "rare-darsana/lib-seriesoflessonsi0000yogi-text", "rare-darsana/lib-in-ernet-dli-2015-180567-text", "rare-darsana/lib-in-ernet-dli-2015-188129-text", "rare-darsana/lib-in-ernet-dli-2015-461557-text", "rare-darsana/lib-in-ernet-dli-2015-195684-text", "rare-darsana/lib-in-ernet-dli-2015-195766-text", "rare-darsana/lib-in-ernet-dli-2015-208142-text", "rare-darsana/lib-ve00dntaphilosopabherich-text", "rare-darsana/lib-in-ernet-dli-2015-460629-text", "rare-darsana/lib-scienceofbreathp0000pras-text", "rare-darsana/lib-lecturesonvedant0000unse-text", "rare-darsana/lib-sixsystemofindia0000rifg-text", "rare-darsana/lib-yogasystemofpata0017jame-text", "rare-darsana/lib-threelecturesonv00mlrich-text", "rare-darsana/lib-buddhisminitscon0000moni-text", "rare-darsana/lib-in-ernet-dli-2015-105465-text", "rare-darsana/lib-in-ernet-dli-2015-180584-text", "rare-darsana/lib-in-ernet-dli-2015-228272-text", "rare-darsana/lib-in-ernet-dli-2015-233655-text", "rare-darsana/lib-indianwisdomore00wilgoog-text", "rare-darsana/lib-manualofbuddhism0000hard-text", "rare-darsana/lib-scienceofbreathc0000rama-text", "rare-darsana/lib-snkyaaphorisms00kapiuoft-text", "rare-darsana/lib-swamiparamananda0001deva-text", "rare-darsana/lib-swamiparamananda0002deva-text", "rare-darsana/lib-theosophyorpsych00mluoft-text", "rare-darsana/lib-vedantaphilosopy0000swam-text", "rare-darsana/lib-vedntaphilosop00abherich-text", "rare-darsana/lib-yogavasishthamah0002unse-text", "rare-darsana/lib-in-ernet-dli-2015-130982-text", "rare-darsana/lib-in-ernet-dli-2015-131028-text", "rare-darsana/lib-in-ernet-dli-2015-148945-text", "rare-darsana/lib-in-ernet-dli-2015-150677-text", "rare-darsana/lib-in-ernet-dli-2015-168717-text", "rare-darsana/lib-in-ernet-dli-2015-180621-text", "rare-darsana/lib-in-ernet-dli-2015-188682-text", "rare-darsana/lib-in-ernet-dli-2015-189081-text", "rare-darsana/lib-in-ernet-dli-2015-43510-text", "rare-darsana/lib-in-ernet-dli-2015-20715-text", "rare-darsana/lib-in-ernet-dli-2015-21756-text", "rare-darsana/lib-in-ernet-dli-2015-23548-text", "rare-darsana/lib-in-ernet-dli-2015-24934-text", "rare-darsana/lib-in-ernet-dli-2015-32746-text", "rare-darsana/lib-in-ernet-dli-2015-33151-text", "rare-darsana/lib-in-ernet-dli-2015-40668-text", "rare-darsana/lib-in-ernet-dli-2015-43849-text", "rare-darsana/lib-in-ernet-dli-2015-46737-text", "rare-darsana/lib-in-ernet-dli-2015-54010-text", "rare-darsana/lib-in-ernet-dli-2015-71848-text", "rare-darsana/lib-in-ernet-dli-2015-93216-text", "rare-darsana/lib-in-ernet-dli-2015-95629-text", "rare-darsana/lib-in-ernet-dli-2015-22640-text", "rare-darsana/lib-in-ernet-dli-2015-24391-text", "rare-darsana/lib-in-ernet-dli-2015-96535-text", "rare-darsana/lib-in-ernet-dli-2015-24914-text", "rare-darsana/lib-in-ernet-dli-2015-40622-text", "rare-darsana/lib-in-ernet-dli-2015-43493-text", "rare-darsana/lib-in-ernet-dli-2015-48889-text", "rare-darsana/lib-in-ernet-dli-2015-55380-text", "rare-darsana/lib-in-ernet-dli-2015-99268-text", "rare-darsana/lib-in-ernet-dli-2015-20917-text", "rare-darsana/lib-in-ernet-dli-2015-22559-text", "rare-darsana/lib-in-ernet-dli-2015-22563-text", "rare-darsana/lib-in-ernet-dli-2015-40631-text", "rare-darsana/lib-in-ernet-dli-2015-45311-text", "rare-darsana/lib-in-ernet-dli-2015-53030-text", "rare-darsana/lib-in-ernet-dli-2015-55416-text", "rare-darsana/lib-in-ernet-dli-2015-92893-text", "rare-darsana/lib-jha-purvamimamsa-201412-text", "rare-darsana/lib-yogaphilosophyou421carr-text", "rare-darsana/lib-yogasystempataj00vcgoog-text", "rare-darsana/lib-in-ernet-dli-2015-22595-text", "rare-darsana/lib-in-ernet-dli-2015-24933-text", "rare-darsana/lib-in-ernet-dli-2015-40621-text", "rare-darsana/lib-in-ernet-dli-2015-40625-text", "rare-darsana/lib-addressonvedanta00vive-text", "rare-darsana/lib-expositionofveda00haug-text", "rare-darsana/lib-mysticalbuddhism00moni-text", "rare-darsana/lib-outlineofvedanta00deus-text", "rare-darsana/lib-philosopabhevedntarich-text", "rare-darsana/lib-vedantaphilosoph00rama-text", "rare-darsana/lib-sciencepracticeo00para-text", "rare-darsana/lib-vedntaphilosophy00abhe-text", "rare-darsana/lib-victoriainstitut00vict-text", "rare-darsana/lib-yogaaphorismsofp00pata-text", "rare-darsana/lib-advancedcoursein00yogi-text", "rare-darsana/lib-the-chaitanya-movement-text", "rare-darsana/lib-astrologyitsconn00venk-text", "rare-darsana/lib-doctrinepractice00muke-text", "rare-darsana/lib-democratichindui00kris-text", "rare-darsana/lib-elementsofmetaph00deus-text", "rare-darsana/lib-hinduaspects00mullrich-text", "rare-darsana/lib-hinduphilosophyp00rama-text", "rare-darsana/lib-hathayogaoryogip00rama-text", "rare-darsana/lib-hinduaryantheory00raja-text", "rare-darsana/lib-secondexposureof00wils-text", "rare-darsana/lib-storyoforientalp00beck-text", "rare-darsana/lib-threelecturesonv00mull-text", "rare-darsana/lib-karmamimamsa00keitrich-text", "rare-darsana/lib-kusumanjaliorhin00uday-text", "rare-darsana/lib-religiousaspects00mull-text", "rare-darsana/lib-indianphilosophy02hnan-text", "rare-darsana/lib-inwoodsofgodreal01rama-text", "rare-darsana/lib-mimamsasutra00jaimuoft-text", "rare-darsana/lib-sankhyaaphorisms00kapi-text", "rare-darsana/lib-vedntaphilosopabherich-text", "rare-darsana/lib-yogaortransforma00flag-text", "rare-darsana/lib-yogasutrasofpata00pata-text", "rare-darsana/lib-christianitycont00ball-text", "rare-darsana/lib-emersonvedanta0000para-text", "rare-darsana/lib-hindurealism00chatuoft-text", "rare-darsana/lib-christianitycont00bal-text", "rare-darsana/lib-gospelofsrirama00rama-text", "rare-darsana/lib-in-ernet-dli-2015-936-text", "rare-darsana/lib-pli-kerala-rare-12090-text", "rare-darsana/lib-pli-kerala-rare-28327-text", "rare-darsana/lib-vedantasara00sadauoft-text", "rare-darsana/lib-hinduyogasystem00lanm-text", "rare-darsana/lib-vedntaphilosop00abhe-text", "rare-darsana/lib-vedntaphilosophy00ab-text", "rare-darsana/lib-vedntaphilosoph00abh-text", "rare-darsana/lib-fromupanishads00john-text", "rare-darsana/lib-upanishads01paraiala-text", "rare-darsana/lib-vedntaphilosop01vive-text", "rare-darsana/lib-vedntasutrastr01bdar-text", "rare-darsana/lib-eightlectures00vive-text", "rare-darsana/lib-vedntaphilosop00abh-text", "rare-darsana/lib-bub-gb-0r4vaaaayaaj-text", "rare-darsana/lib-gnaniyoga00ramagoog-text", "rare-darsana/lib-yogaintro00besarich-text", "rare-darsana/lib-yogamimansa0002srim-text", "rare-darsana/lib-bub-gb-6slpqdg2w2ac-text", "rare-darsana/lib-gautamasnyayasutras-text", "rare-darsana/lib-bub-gb-4c5tsfe4bf4c-text", "rare-darsana/lib-vedntaphilos00abhe-text", "rare-darsana/lib-sivagnanabothameng-text", "rare-darsana/lib-dli-ministry-18846-text", "rare-darsana/lib-dli-ministry-22317-text", "rare-darsana/lib-dli-ministry-22846-text", "rare-darsana/lib-dli-ministry-01545-text", "rare-darsana/lib-dli-ministry-22845-text", "rare-darsana/lib-dli-ministry-18904-text", "rare-darsana/lib-rambles-in-vedanta-text", "rare-darsana/lib-the-yoga-upanisads-text", "rare-darsana/lib-dli-ministry-14977-text", "rare-darsana/lib-dli-ministry-16299-text", "rare-darsana/lib-dli-ministry-26735-text", "rare-darsana/lib-dli-ministry-27420-text", "rare-darsana/lib-hatyayoga0000yogi-text", "rare-darsana/lib-howtobeyogi00abhe-text", "rare-darsana/lib-selfmastery00para-text", "rare-darsana/lib-vedntaphil00abhe-text", "rare-darsana/lib-cu31924022895985-text", "rare-darsana/lib-cu31924022985422-text", "rare-darsana/lib-cu31924029075063-text", "rare-darsana/lib-cu31924075773436-text", "rare-darsana/lib-bwb-t2-fmq-301-4-text", "rare-darsana/lib-cu31924022895894-text", "rare-darsana/lib-cu31924022895993-text", "rare-darsana/lib-cu31924023202264-text", "rare-darsana/lib-cu31924022896090-text", "rare-darsana/lib-cu31924097525954-text", "rare-darsana/lib-cu31924022985398-text", "rare-darsana/lib-cu31924022985406-text", "rare-darsana/lib-dli-ernet-236485-text", "rare-darsana/lib-dli-ernet-236371-text", "rare-darsana/lib-dli-ernet-236944-text", "rare-darsana/lib-dli-ernet-236483-text", "rare-darsana/lib-dli-ernet-236525-text", "rare-darsana/lib-cu31924022991818-text", "rare-darsana/lib-cu31924022997955-text", "rare-darsana/lib-cu31924029058613-text", "rare-darsana/lib-ia41548411-0141-text", "rare-darsana/lib-ia41548406-0131-text", "rare-darsana/lib-aphorismsofyoga-text", "rare-darsana/lib-dli-ernet-13878-text", "rare-darsana/lib-dli-ernet-30641-text", "rare-darsana/lib-dli-ernet-52025-text", "rare-darsana/lib-dli-ernet-30463-text", "rare-darsana/lib-jstor-25581768-text", "rare-darsana/lib-jstor-27897183-text", "rare-darsana/lib-dli-ernet-5705-text", "rare-darsana/lib-bwb-p8-bls-444-text", "rare-darsana/lib-jstor-2376777-text", "rare-darsana/lib-jstor-1507563-text", "rare-darsana/lib-vedntap00abhe-text", "rare-darsana/lib-mn40086ucmf-5-text", "rare-darsana/lib-dli-ernet-580-text", "rare-darsana/lib-dli-csl-6162-text", "rare-darsana/lib-dli-csl-6397-text", "rare-darsana/lib-dli-csl-4696-text", "rare-darsana/lib-dli-csl-5164-text", "rare-darsana/lib-dli-csl-6281-text", "rare-darsana/lib-dli-csl-6070-text", "rare-darsana/lib-jstor-592528-text", "rare-darsana/lib-dli-csl-3525-text", "rare-darsana/lib-dli-csl-7130-text", "rare-darsana/lib-yoga0000jfcf-text", "rare-darsana/lib-dli-csl-4671-text", "rare-darsana/lib-dli-csl-6244-text", "rare-darsana/lib-cihm-84332-text", "rare-darsana/lib-ic-2652244-text", "rare-darsana/lib-ic-2685543-text", "rare-darsana/lib-ic-2651899-text", "rare-darsana/lib-b21782477-text", "rare-darsana/lib-b2899579x-text", "rare-darsana/lib-b24886208-text", "rare-darsana/lib-ic-240701-text", "rare-darsana/lib-ic-241187-text", "rare-darsana/lib-ic-242495-text", "rare-darsana/lib-ic-243375-text", "rare-darsana/lib-ic-240231-text", "rare-darsana/lib-ic-240733-text", "rare-darsana/lib-ic-241113-text", "rare-darsana/lib-ic-241151-text", "rare-darsana/lib-ic-241268-text", "rare-darsana/lib-ic-241274-text", "rare-darsana/lib-ic-243023-text", "rare-darsana/lib-ic-243085-text", "rare-darsana/lib-ic-240267-text", "rare-darsana/lib-ic-240321-text", "rare-darsana/lib-ic-240636-text", "rare-darsana/lib-ic-240812-text", "rare-darsana/lib-ic-241197-text", "rare-darsana/lib-ic-241256-text", "rare-darsana/lib-ic-241352-text", "rare-darsana/lib-ic-241934-text", "rare-darsana/lib-ic-242003-text", "rare-darsana/lib-ic-242370-text", "rare-darsana/lib-ic-242494-text", "rare-darsana/lib-ic-243634-text", "rare-darsana/lib-ic-243685-text", "rare-darsana/lib-ic-244421-text", "rare-darsana/lib-b24886282-text", "rare-darsana/lib-b28106635-text", "rare-darsana/lib-ic-240466-text", "rare-darsana/lib-ic-241012-text", "rare-darsana/lib-ic-241124-text", "rare-darsana/lib-ic-241165-text", "rare-darsana/lib-ic-241525-text", "rare-darsana/lib-ic-243083-text", "rare-darsana/lib-ic-243612-text", "rare-darsana/lib-ic-243865-text", "rare-darsana/lib-ic-244163-text", "rare-darsana/lib-wg141-text", "rare-darsana/lib-wg215-text", "rare-darsana/lib-wg739-text", "rare-darsana/lib-wg208-text", "rare-darsana/lib-wg914-text", "rare-darsana/lib-wg917-text", "rare-darsana/lib-wg920-text", "rare-darsana/lib-wg925-text", "rare-darsana/lib-wg936-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
