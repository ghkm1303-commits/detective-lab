import json
import sys

PATH = sys.argv[1] if len(sys.argv) > 1 else "data/parasites.json"


def bi(en, fr):
    return {"en": en, "fr": fr}


def merge(base, **kw):
    out = dict(base)
    out.update(kw)
    return out


# ================================================================
#  BASES COMMUNES
# ================================================================
PROTO = {"kingdom": bi("Protista (protozoa)", "Protista (protozoaires)")}
SARCO = merge(PROTO, phylum="Sarcomastigophora")
APICO = merge(PROTO, phylum="Apicomplexa")
COCCI = merge(APICO, **{"class": "Coccidea", "order": "Eucoccidiorida"})
KINETO = merge(SARCO, **{"class": "Kinetoplastea (Zoomastigophora)", "order": "Trypanosomatida", "family": "Trypanosomatidae"})
AMOEBA = merge(SARCO, **{"class": "Rhizopodea (Lobosea)", "order": "Amoebida"})
FLAGEL = merge(SARCO, **{"class": "Zoomastigophora (Mastigophora = flagellés)"})

ANIMAL = {"kingdom": "Animalia"}
PLATY = merge(ANIMAL, phylum=bi("Platyhelminthes (flatworms)", "Platyhelminthes (Plathelminthes → vers plats)"))
CESTODA = merge(PLATY, **{"class": bi("Cestoda (tapeworms)", "Cestoda (vers rubanés)"), "subclass": "Eucestoda"})
TREMA = merge(
    PLATY,
    **{
        "class": bi("Trematoda (related to flukes)", "Trematoda (apparentés aux douves)"),
        "subclass": bi(
            "Digenea (**complex cycle with a mollusc as intermediate host**)",
            "Digenea (**parasites à cycle complexe avec HI mollusque**)",
        ),
    },
)
NEMA = merge(ANIMAL, phylum=bi("Nematoda (roundworms)", "Nematoda (Némathelminthes → vers ronds)"))
FILARIA = merge(NEMA, **{"class": "Chromadorea", "order": "Spirurida", "superfamily": "Filarioidea", "family": "Onchocercidae"})
ARTHRO = merge(ANIMAL, phylum=bi("Arthropoda", "Arthropoda (arthropodes)"))
ARACH = merge(ARTHRO, **{"class": bi("Arachnida (mites and ticks)", "Arachnida (acariens et tiques)"), "subclass": "Acari"})
INSECT = merge(ARTHRO, **{"class": bi("Insecta", "Insecta (insectes)")})
DIPT = merge(INSECT, order="Diptera")
FLEA = merge(INSECT, order=bi("Siphonaptera (fleas)", "Siphonaptera (puces)"))
LOUSE = merge(INSECT, order=bi("Phthiraptera (Anoplura = lice)", "Phthiraptera (Anoploures = poux)"))

FUNGI = {"kingdom": bi("Fungi", "Fungi (champignons)")}
ASCO = merge(FUNGI, phylum="Ascomycota")

SCHISTO = merge(
    TREMA,
    order=bi(
        "Diplostomida _(formerly Strigeidida, per molecular revisions)_",
        "Diplostomida _(anciennement Strigeidida, selon révisions moléculaires)_",
    ),
    superfamily="Schistosomatoidea",
    family="Schistosomatidae",
    genus="Schistosoma",
    species=["S. haematobium", "S. mansoni", "S. japonicum", "S. mekongi", "S. intercalatum", "S. guineensis"],
)

ENTAMOEBA_SP = ["E. histolytica", "E. dispar", "E. moshkovskii", "E. coli", "E. hartmanni", "E. polecki", "E. gingivalis"]
TRICHO_SP = ["T. vaginalis", "T. tenax", "T. intestinalis"]
PLASMO = merge(APICO, **{"class": "Aconoidasida (Haemosporea)", "order": "Haemosporida", "family": "Plasmodiidae", "genus": "Plasmodium",
                         "species": ["P. falciparum", "P. vivax", "P. ovale", "P. malariae", "P. knowlesi"]})
LEISH_SP = ["L. donovani", "L. infantum", "L. major", "L. tropica", "L. killicki", "L. aethiopica", "L. braziliensis"]
TAENIA = merge(CESTODA, order="Cyclophyllidea", family="Taeniidae", genus="Taenia")
ECHINO = merge(CESTODA, order="Cyclophyllidea", family="Taeniidae", genus="Echinococcus",
               species=["E. granulosus", "E. multilocularis", "E. vogeli", "E. oligarthra"])
HYMENO = merge(CESTODA, order="Cyclophyllidea", family="Hymenolepididae", genus="Hymenolepis", species=["H. nana", "H. diminuta"])
FASCIOLA = merge(TREMA, order="Echinostomida", superfamily="Echinostomatoidea", family="Fasciolidae", genus="Fasciola",
                 species=["F. hepatica", "F. gigantica"])
OPISTH = merge(TREMA, order="Opisthorchiida", superfamily="Opisthorchioidea", family="Opisthorchiidae")
ENCHROM = merge(NEMA, **{"class": "Enoplea", "order": "Trichocephalida"})
ASCARID = merge(NEMA, **{"class": "Chromadorea", "order": "Ascaridida"})
HOOK = merge(NEMA, **{"class": "Chromadorea", "order": "Strongylida", "superfamily": "Ancylostomatoidea", "family": "Ancylostomatidae"})
HOOK_SP = ["A. duodenale", "N. americanus"]
ONYGEN = merge(ASCO, **{"class": "Eurotiomycetes", "order": "Onygenales"})
CRYPTOC = merge(FUNGI, phylum=bi("Deuteromycotina (Basidiomycota for the sexual form)", "Deuteromycotina (Basidiomycota pour la forme sexuée)"),
                **{"class": "Blastomycetes", "order": "Cryptococcales", "family": "Cryptococcaceae"})


# ================================================================
#  CLASSIFICATIONS PAR ORGANISME (clé = id dans parasites.json)
# ================================================================
CLASSIFICATIONS = {
    # ---------- Amibes ----------
    "entamoeba-histolytica": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-coli": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-dispar": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-moshkovskii": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-hartmanni": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-polecki": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "entamoeba-gingivalis": merge(AMOEBA, family="Entamoebidae", genus="Entamoeba", species=ENTAMOEBA_SP),
    "endolimax-nana": merge(AMOEBA, family="Endamoebidae", genus="Endolimax", species=["E. nana"]),
    "pseudolimax-butschlii": merge(AMOEBA, family="Endamoebidae", genus="Pseudolimax (Iodamoeba)", species=["P. butschlii (I. bütschlii)"]),
    "naegleria-fowleri": merge(PROTO, phylum="Percolozoa", **{"class": "Heterolobosea", "order": "Schizopyrenida", "family": "Vahlkampfiidae"},
                               genus="Naegleria", species=["N. fowleri"]),
    "acanthamoeba-spp": merge(PROTO, phylum="Amoebozoa", **{"class": "Discosea (Lobosea)", "order": "Centramoebida", "family": "Acanthamoebidae"},
                              genus="Acanthamoeba", species=["A. castellanii", "A. polyphaga", "A. culbertsoni"]),
    "balamuthia-mandrillaris": merge(PROTO, phylum="Amoebozoa", **{"class": "Lobosea", "order": "Leptomyxida", "family": "Balamuthiidae"},
                                     genus="Balamuthia", species=["B. mandrillaris"]),
    # ---------- Flagellés / Ciliés ----------
    "giardia-intestinalis": merge(FLAGEL, order="Diplomonadida", family="Hexamitidae", genus="Giardia", species=["G. intestinalis (duodenalis, lamblia)"]),
    "trichomonas-vaginalis": merge(FLAGEL, order="Trichomonadida", family="Trichomonadidae", genus="Trichomonas", species=TRICHO_SP),
    "trichomonas-intestinalis": merge(FLAGEL, order="Trichomonadida", family="Trichomonadidae", genus="Trichomonas", species=TRICHO_SP),
    "trichomonas-tenax": merge(FLAGEL, order="Trichomonadida", family="Trichomonadidae", genus="Trichomonas", species=TRICHO_SP),
    "dientamoeba-fragilis": merge(FLAGEL, order="Trichomonadida", family="Dientamoebidae", genus="Dientamoeba", species=["D. fragilis"]),
    "enteromonas-hominis": merge(FLAGEL, order="Diplomonadida", family="Enteromonadidae", genus="Enteromonas", species=["E. hominis"]),
    "chilomastix-mesnili": merge(FLAGEL, order="Retortamonadida", family="Retortamonadidae", genus="Chilomastix", species=["C. mesnili"]),
    "retortamonas-intestinalis": merge(FLAGEL, order="Retortamonadida", family="Retortamonadidae", genus="Retortamonas", species=["R. intestinalis"]),
    "balantidium-coli": merge(PROTO, phylum="Ciliophora", **{"class": "Litostomatea", "order": "Vestibuliferida", "family": "Balantidiidae"},
                              genus="Balantidium", species=["B. coli"]),
    # ---------- Coccidies / opportunistes ----------
    "cryptosporidium-spp": merge(COCCI, order=bi("Eucoccidiorida _(reclassified: Cryptogregarinae, closer to gregarines)_",
                                                 "Eucoccidiorida _(reclassé : Cryptogregarinae, plus proche des grégarines)_"),
                                 family="Cryptosporidiidae", genus="Cryptosporidium", species=["C. parvum", "C. hominis"]),
    "cystoisospora-belli": merge(COCCI, family="Sarcocystidae", genus="Cystoisospora", species=["C. belli (Isospora belli)"]),
    "cyclospora-cayetanensis": merge(COCCI, family="Eimeriidae", genus="Cyclospora", species=["C. cayetanensis"]),
    "sarcocystis-spp": merge(COCCI, family="Sarcocystidae", genus="Sarcocystis", species=["S. hominis", "S. suihominis"]),
    "toxoplasma-gondii": merge(COCCI, family="Sarcocystidae", genus="Toxoplasma", species=["T. gondii"]),
    "blastocystis-hominis": merge(PROTO, phylum="Stramenopiles (Heterokonta)", **{"class": "Blastocystea", "order": "Blastocystida", "family": "Blastocystidae"},
                                  genus="Blastocystis", species=["B. hominis (sous-types ST1 à ST4)"]),
    # ---------- Hémoflagellés ----------
    "trypanosoma-brucei": merge(KINETO, genus="Trypanosoma", species=["T. brucei gambiense", "T. brucei rhodesiense", "T. cruzi"]),
    "trypanosoma-cruzi": merge(KINETO, genus="Trypanosoma", species=["T. brucei gambiense", "T. brucei rhodesiense", "T. cruzi"]),
    "leishmania-donovani-infantum": merge(KINETO, genus="Leishmania", species=LEISH_SP),
    "leishmania-major": merge(KINETO, genus="Leishmania", species=LEISH_SP),
    "leishmania-tropica-killicki": merge(KINETO, genus="Leishmania", species=LEISH_SP),
    "leishmania-aethiopica": merge(KINETO, genus="Leishmania", species=LEISH_SP),
    "leishmania-braziliensis": merge(KINETO, genus="Leishmania (Viannia)", species=LEISH_SP),
    # ---------- Plasmodium ----------
    "plasmodium-falciparum": PLASMO,
    "plasmodium-vivax": PLASMO,
    "plasmodium-ovale": PLASMO,
    "plasmodium-malariae": PLASMO,
    "plasmodium-knowlesi": PLASMO,
    # ---------- Cestodes ----------
    "taenia-saginata": merge(TAENIA, species=["T. saginata", "T. solium"]),
    "taenia-solium": merge(TAENIA, species=["T. saginata", "T. solium"]),
    "cysticercus-cellulosae": merge(TAENIA, species=["T. solium (larve : Cysticercus cellulosae)"]),
    "taenia-multiceps-coenurus": merge(TAENIA, species=["T. multiceps (larve : Coenurus cerebralis)"]),
    "hymenolepis-nana": HYMENO,
    "hymenolepis-diminuta": HYMENO,
    "diphyllobothrium-latum": merge(CESTODA, order="Diphyllobothriidea _(anciennement Pseudophyllidea)_", family="Diphyllobothriidae",
                                    genus="Dibothriocephalus (Diphyllobothrium)", species=["D. latus"]),
    "sparganum": merge(CESTODA, order="Diphyllobothriidea _(anciennement Pseudophyllidea)_", family="Diphyllobothriidae",
                       genus="Spirometra", species=["S. mansoni (larve : sparganum)"]),
    "dipylidium-caninum": merge(CESTODA, order="Cyclophyllidea", family="Dipylidiidae", genus="Dipylidium", species=["D. caninum"]),
    "echinococcus-granulosus": ECHINO,
    "echinococcus-multilocularis": ECHINO,
    "echinococcus-neotropical": ECHINO,
    # ---------- Trématodes ----------
    "schistosoma-mansoni": SCHISTO,
    "schistosoma-haematobium": SCHISTO,
    "schistosoma-japonicum": SCHISTO,
    "schistosoma-mekongi": SCHISTO,
    "schistosoma-intercalatum": SCHISTO,
    "schistosoma-guineensis": SCHISTO,
    "fasciola-hepatica": FASCIOLA,
    "fasciola-gigantica": FASCIOLA,
    "fasciolopsis-buski": merge(TREMA, order="Echinostomida", superfamily="Echinostomatoidea", family="Fasciolidae", genus="Fasciolopsis", species=["F. buski"]),
    "opisthorchis-spp": merge(OPISTH, genus="Opisthorchis", species=["O. viverrini", "O. felineus"]),
    "clonorchis-sinensis": merge(OPISTH, genus="Clonorchis", species=["C. sinensis"]),
    "heterophyes-heterophyes": merge(TREMA, order="Opisthorchiida", family="Heterophyidae", genus="Heterophyes", species=["H. heterophyes"]),
    "paragonimus-westermani": merge(TREMA, order="Plagiorchiida", family="Troglotrematidae", genus="Paragonimus",
                                    species=["P. westermani", "P. africanus", "P. mexicanus", "P. kellicotti"]),
    "dicrocoelium-dendriticum": merge(TREMA, order="Plagiorchiida", family="Dicrocoeliidae", genus="Dicrocoelium", species=["D. dendriticum"]),
    # ---------- Nématodes ----------
    "enterobius-vermicularis": merge(ASCARID, family="Oxyuridae", genus="Enterobius", species=["E. vermicularis"]),
    "trichuris-trichiura": merge(ENCHROM, family="Trichuridae", genus="Trichuris", species=["T. trichiura"]),
    "ascaris-lumbricoides": merge(ASCARID, family="Ascarididae", genus="Ascaris", species=["A. lumbricoides"]),
    "toxocara-spp": merge(ASCARID, family="Toxocaridae", genus="Toxocara", species=["T. canis", "T. cati"]),
    "trichinella-spiralis": merge(ENCHROM, family="Trichinellidae", genus="Trichinella",
                                  species=["T. spiralis", "T. britovi", "T. nelsoni", "T. pseudospiralis", "T. murrelli", "T. nativa"]),
    "dracunculus-medinensis": merge(NEMA, **{"class": "Chromadorea", "order": "Camallanida", "family": "Dracunculidae"}, genus="Dracunculus", species=["D. medinensis"]),
    "ancylostoma-duodenale": merge(HOOK, genus="Ancylostoma", species=HOOK_SP),
    "necator-americanus": merge(HOOK, genus="Necator", species=HOOK_SP),
    "strongyloides-stercoralis": merge(NEMA, **{"class": "Chromadorea", "order": "Rhabditida", "family": "Strongyloididae"},
                                       genus="Strongyloides", species=["S. stercoralis", "S. fuelleborni"]),
    "wuchereria-bancrofti": merge(FILARIA, genus="Wuchereria", species=["W. bancrofti"]),
    "brugia-malayi": merge(FILARIA, genus="Brugia", species=["B. malayi", "B. timori"]),
    "brugia-timori": merge(FILARIA, genus="Brugia", species=["B. malayi", "B. timori"]),
    "loa-loa": merge(FILARIA, genus="Loa", species=["L. loa"]),
    "onchocerca-volvulus": merge(FILARIA, genus="Onchocerca", species=["O. volvulus"]),
    "mansonella-spp": merge(FILARIA, genus="Mansonella", species=["M. perstans", "M. ozzardi", "M. streptocerca"]),
    # ---------- Acariens / tiques ----------
    "sarcoptes-scabiei": merge(ARACH, order="Astigmata", family="Sarcoptidae", genus="Sarcoptes", species=["S. scabiei var. hominis"]),
    "demodex-spp": merge(ARACH, order="Prostigmata", family="Demodicidae", genus="Demodex", species=["D. folliculorum", "D. brevis"]),
    "ixodidae": merge(ARACH, order="Ixodida", family="Ixodidae", genus="Ixodes, Rhipicephalus", species=["I. ricinus", "R. sanguineus"]),
    "argasidae": merge(ARACH, order="Ixodida", family="Argasidae", genus="Argas, Ornithodoros", species=["O. moubata", "O. erraticus"]),
    # ---------- Diptères ----------
    "anopheles-spp": merge(DIPT, suborder=None, family="Culicidae", genus="Anopheles", species=["A. gambiae", "A. funestus", "A. labranchiae"]),
    "culex-spp": merge(DIPT, family="Culicidae", genus="Culex", species=["C. pipiens", "C. quinquefasciatus"]),
    "aedes-spp": merge(DIPT, family="Culicidae", genus="Aedes", species=["A. aegypti", "A. albopictus"]),
    "phlebotomus-spp": merge(DIPT, family="Psychodidae", genus="Phlebotomus", species=["P. papatasi", "P. perniciosus", "P. longicuspis"]),
    "simulium-spp": merge(DIPT, family="Simuliidae", genus="Simulium", species=["S. damnosum"]),
    "chrysops-spp": merge(DIPT, family="Tabanidae", genus="Chrysops", species=["C. silacea", "C. dimidiata"]),
    "glossina-spp": merge(DIPT, family="Glossinidae", genus="Glossina", species=["G. palpalis", "G. morsitans"]),
    "lucilia-calliphora": merge(DIPT, family="Calliphoridae", genus="Lucilia, Calliphora", species=["L. sericata", "C. vicina"]),
    "dermatobia-hominis": merge(DIPT, family="Oestridae", genus="Dermatobia", species=["D. hominis"]),
    "cordylobia-anthropophaga": merge(DIPT, family="Calliphoridae", genus="Cordylobia", species=["C. anthropophaga"]),
    "hypoderma-bovis": merge(DIPT, family="Oestridae", genus="Hypoderma", species=["H. bovis", "H. lineatum"]),
    "oestrus-ovis": merge(DIPT, family="Oestridae", genus="Oestrus", species=["O. ovis"]),
    # ---------- Puces ----------
    "xenopsylla-cheopis": merge(FLEA, family="Pulicidae", genus="Xenopsylla", species=["X. cheopis"]),
    "pulex-irritans": merge(FLEA, family="Pulicidae", genus="Pulex", species=["P. irritans"]),
    "ctenocephalides-canis": merge(FLEA, family="Pulicidae", genus="Ctenocephalides", species=["C. canis", "C. felis"]),
    "tunga-penetrans": merge(FLEA, family="Tungidae", genus="Tunga", species=["T. penetrans"]),
    # ---------- Punaises ----------
    "cimex-spp": merge(INSECT, order="Hemiptera", family="Cimicidae", genus="Cimex", species=["C. lectularius", "C. hemipterus"]),
    "triatoma-rhodnius": merge(INSECT, order="Hemiptera", family="Reduviidae (sous-famille Triatominae)", genus="Triatoma, Rhodnius, Panstrongylus",
                               species=["T. infestans", "R. prolixus", "P. megistus"]),
    # ---------- Poux ----------
    "pediculus-capitis": merge(LOUSE, family="Pediculidae", genus="Pediculus", species=["P. humanus capitis", "P. humanus corporis"]),
    "pediculus-corporis": merge(LOUSE, family="Pediculidae", genus="Pediculus", species=["P. humanus capitis", "P. humanus corporis"]),
    "phthirius-pubis": merge(LOUSE, family="Pthiridae", genus="Phthirius", species=["P. pubis (P. inguinalis)"]),
    # ---------- Mycologie ----------
    "candida-spp": merge(CRYPTOC, genus="Candida", species=["C. albicans", "C. glabrata", "C. tropicalis", "C. parapsilosis", "C. krusei", "C. kefyr", "C. auris"]),
    "cryptococcus-neoformans": merge(CRYPTOC, genus="Cryptococcus", species=["C. neoformans", "C. gattii"]),
    "malassezia-spp": merge(FUNGI, phylum="Basidiomycota", **{"class": "Malasseziomycetes", "order": "Malasseziales", "family": "Malasseziaceae"},
                            genus="Malassezia", species=["M. furfur", "M. globosa", "M. restricta", "M. sympodialis"]),
    "pneumocystis-jirovecii": merge(FUNGI, phylum="Ascomycota (Taphrinomycotina)", **{"class": "Pneumocystidomycetes", "order": "Pneumocystidales", "family": "Pneumocystidaceae"},
                                    genus="Pneumocystis", species=["P. jirovecii"]),
    "microsporidia-spp": merge(FUNGI, phylum="Microsporidiomycota", order="Microsporidia",
                               genus="Enterocytozoon, Encephalitozoon",
                               species=["Enterocytozoon bieneusi", "Encephalitozoon intestinalis", "E. hellem", "E. cuniculi"]),
    "dermatophytes": merge(ASCO, **{"class": "Eurotiomycetes", "order": "Onygenales", "family": "Arthrodermataceae"},
                           genus="Trichophyton, Microsporum, Epidermophyton",
                           species=["T. rubrum", "T. interdigitale", "T. mentagrophytes", "T. violaceum", "T. tonsurans", "T. schoenleinii",
                                    "T. soudanense", "T. verrucosum", "M. canis", "M. audouinii", "E. floccosum", "Nannizzia gypsea"]),
    "aspergillus-spp": merge(ASCO, **{"class": "Eurotiomycetes", "order": "Eurotiales", "family": "Aspergillaceae"},
                             genus="Aspergillus", species=["A. fumigatus", "A. flavus", "A. niger", "A. terreus", "A. nidulans"]),
    "mucorales": merge(FUNGI, phylum="Mucoromycota", **{"class": "Mucoromycetes", "order": "Mucorales", "family": "Mucoraceae, Lichtheimiaceae, Saksenaeaceae"},
                       genus="Rhizopus, Mucor, Rhizomucor, Lichtheimia, Saksenaea",
                       species=["R. arrhizus (oryzae)", "M. racemosus", "L. corymbifera"]),
    "fusarium-spp": merge(ASCO, **{"class": "Sordariomycetes", "order": "Hypocreales", "family": "Nectriaceae"},
                          genus="Fusarium", species=["F. solani", "F. oxysporum", "F. verticillioides", "F. moniliforme"]),
    "madurella-mycetomatis": merge(ASCO, **{"class": "Sordariomycetes", "order": "Sordariales"},
                                   genus="Madurella", species=["M. mycetomatis", "M. grisea", "Leptosphaeria senegalensis", "Scedosporium apiospermum"]),
    "actinomadura-madurae": {
        "kingdom": bi("Bacteria", "Bacteria (bactéries)"),
        "phylum": "Actinobacteria (Actinomycetota)",
        "class": "Actinomycetia",
        "order": "Streptosporangiales",
        "family": "Thermomonosporaceae",
        "genus": "Actinomadura",
        "species": ["A. madurae", "A. pelletieri", "Nocardia brasiliensis", "Streptomyces somaliensis"],
    },
    "sporothrix-schenckii": merge(ASCO, **{"class": "Sordariomycetes", "order": "Microascales _(Ophiostomatales selon la classification récente)_", "family": "Ophiostomataceae"},
                                  genus="Sporothrix", species=["S. schenckii", "S. brasiliensis", "S. globosa", "S. luriei", "S. mexicana", "S. albicans", "S. inflata"]),
    "histoplasma-capsulatum-capsulatum": merge(ONYGEN, family="Ajellomycetaceae", genus="Histoplasma",
                                               species=["H. capsulatum var. capsulatum", "H. capsulatum var. duboisii"]),
    "histoplasma-capsulatum-duboisii": merge(ONYGEN, family="Ajellomycetaceae", genus="Histoplasma",
                                             species=["H. capsulatum var. capsulatum", "H. capsulatum var. duboisii"]),
    "blastomyces-dermatitidis": merge(ONYGEN, family="Ajellomycetaceae", genus="Blastomyces", species=["B. dermatitidis"]),
    "paracoccidioides-brasiliensis": merge(ONYGEN, family="Ajellomycetaceae", genus="Paracoccidioides", species=["P. brasiliensis"]),
    "coccidioides-spp": merge(ONYGEN, family="Onygenaceae", genus="Coccidioides", species=["C. immitis", "C. posadasii"]),
    "talaromyces-marneffei": merge(ASCO, **{"class": "Eurotiomycetes", "order": "Eurotiales", "family": "Trichocomaceae"},
                                   genus="Talaromyces", species=["T. marneffei (anciennement Penicillium marneffei)"]),
}

# Fiches sans taxon propre (vue d'ensemble) : aucune classification ajoutée
SKIPPED = {"mycology-introduction"}


def clean(classification):
    """Retire les niveaux vides (None) et copie en profondeur."""
    return json.loads(json.dumps({k: v for k, v in classification.items() if v is not None}))


def main():
    with open(PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    organisms = data["organisms"]
    ids = [o["id"] for o in organisms]
    assert len(ids) == len(set(ids)), "IDs dupliqués dans le fichier source"

    by_id = {o["id"]: o for o in organisms}

    unknown = [i for i in CLASSIFICATIONS if i not in by_id]
    if unknown:
        print("IDs du script introuvables dans le JSON :", unknown)
        sys.exit(1)

    for oid, classification in CLASSIFICATIONS.items():
        by_id[oid]["classification"] = clean(classification)

    not_covered = [i for i in ids if i not in CLASSIFICATIONS and i not in SKIPPED]
    if not_covered:
        print("Organismes SANS classification (à ajouter dans le script) :", not_covered)

    assert len([o["id"] for o in organisms]) == len(set(o["id"] for o in organisms)), "IDs dupliqués après modification"

    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"OK : {len(CLASSIFICATIONS)} organismes classés sur {len(organisms)} (ignorés : {len(SKIPPED)}).")


if __name__ == "__main__":
    main()