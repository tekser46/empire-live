"""Historical towns where castles rise: (name in Turkish usage, longitude, latitude).

Within a region the more important town comes first: where two would stand on top of each
other on the map, geography.py keeps the one listed earlier.
"""

CITIES = [
    # ---- Anatolia and Thrace ----
    ("Söğüt", 30.18, 40.02), ("Bursa", 29.06, 40.18), ("Edirne", 26.55, 41.68), ("Ankara", 32.85, 39.93),
    ("Konya", 32.48, 37.87), ("Kayseri", 35.48, 38.73), ("Sivas", 37.01, 39.75), ("Erzurum", 41.27, 39.9),
    ("Diyarbakır", 40.23, 37.91), ("Trabzon", 39.72, 40.99), ("Sinop", 35.15, 41.9), ("İzmir", 27.14, 38.42),
    ("Antalya", 30.7, 37.0), ("Adana", 35.32, 37.1), ("Van", 43.3, 38.5), ("Malatya", 38.31, 38.35),
    ("Urfa", 38.79, 37.16), ("Antep", 37.38, 37.07), ("Kastamonu", 33.78, 41.38), ("Amasya", 35.83, 40.65),
    ("Kütahya", 29.98, 39.42), ("Manisa", 27.43, 38.61), ("Karaman", 33.22, 37.18), ("Kars", 43.09, 40.6),
    ("Mardin", 40.73, 37.31), ("Erzincan", 39.49, 39.75), ("Balıkesir", 27.89, 39.65), ("İzmit", 29.92, 40.77),
    ("Çanakkale", 26.45, 40.12), ("Eskişehir", 30.6, 39.75), ("Afyonkarahisar", 30.54, 38.76),
    ("Denizli", 29.09, 37.77), ("Muğla", 28.36, 37.21), ("Alanya", 32.0, 36.6), ("Niğde", 34.68, 37.97),
    ("Kırşehir", 34.16, 39.15), ("Çorum", 34.95, 40.55), ("Bolu", 31.61, 40.74), ("Samsun", 36.2, 41.2),
    ("Giresun", 38.39, 40.85), ("Bayburt", 40.23, 40.26), ("Bitlis", 42.11, 38.4), ("Ahlat", 42.48, 38.75),
    ("Harput", 39.26, 38.7), ("Antakya", 36.16, 36.2), ("Maraş", 36.93, 37.58), ("Tokat", 36.55, 40.31),
    ("Yozgat", 34.8, 39.82), ("Aksaray", 34.03, 38.37), ("Isparta", 30.56, 37.76), ("Silifke", 33.93, 36.45),
    ("Uşak", 29.41, 38.68), ("Aydın", 27.84, 37.85), ("Tekirdağ", 27.5, 41.05), ("Kırklareli", 27.22, 41.73),
    ("Hakkâri", 43.74, 37.58), ("Cizre", 42.19, 37.33), ("Artvin", 41.82, 41.18), ("Rize", 40.52, 40.95),
    # ---- the Zagros, northern Mesopotamia ----
    ("Süleymaniye", 45.43, 35.56), ("Kerkük", 44.39, 35.47), ("Duhok", 42.99, 36.87), ("Senendec", 46.99, 35.31),
    ("Kirmanşah", 47.07, 34.31), ("Mahabad", 45.72, 36.76), ("Urmiye", 45.07, 37.55), ("Revanduz", 44.52, 36.61),
    ("Amediye", 43.49, 37.09), ("Halepçe", 45.99, 35.18), ("Hanekin", 45.38, 34.35), ("Sincar", 41.87, 36.32),
    ("Nusaybin", 41.22, 37.08), ("Hoy", 44.95, 38.55), ("Sakız", 46.27, 36.25), ("Zaho", 42.68, 37.14),
    # ---- Iraq ----
    ("Musul", 43.13, 36.34), ("Basra", 47.78, 30.5), ("Kûfe", 44.4, 32.05), ("Samarra", 43.87, 34.2),
    ("Tikrit", 43.69, 34.6), ("Kerbela", 44.02, 32.62), ("Vâsıt", 46.3, 32.18), ("Hille", 44.44, 32.48),
    ("Anbar", 43.3, 33.42), ("Nâsıriye", 46.25, 31.05), ("Amâre", 47.15, 31.84), ("Kût", 45.82, 32.5),
    ("Necef", 44.32, 31.95), ("Bakuba", 44.65, 33.75), ("Ana", 41.98, 34.37), ("Semave", 45.28, 31.31),
    ("Telafer", 42.45, 36.37), ("Hît", 42.83, 33.64),
    # ---- the Iranian world and the Caucasus ----
    ("Tebriz", 46.29, 38.08), ("Rey", 51.44, 35.59), ("Şiraz", 52.53, 29.6), ("Hemedan", 48.52, 34.8),
    ("Kazvin", 50.0, 36.27), ("Yezd", 54.36, 31.9), ("Kirman", 57.07, 30.28), ("Nişabur", 58.8, 36.21),
    ("Erdebil", 48.3, 38.25), ("Reşt", 49.59, 37.2), ("Kâşan", 51.45, 33.98), ("Ahvaz", 48.68, 31.32),
    ("Hürremabad", 48.36, 33.46), ("Gürgan", 54.44, 36.84), ("Meraga", 46.24, 37.39), ("Zencan", 48.48, 36.68),
    ("Kum", 50.88, 34.64), ("Damgan", 54.34, 36.17), ("Şuşter", 48.86, 32.05), ("Buşehr", 51.0, 28.95),
    ("Lar", 54.34, 27.68), ("Hürmüz", 56.3, 27.35), ("Tus", 59.5, 36.47), ("Herat", 62.2, 34.34),
    ("Merv", 62.18, 37.66), ("Tiflis", 44.8, 41.71), ("Revan", 44.51, 40.18), ("Gence", 46.36, 40.68),
    ("Bakü", 49.6, 40.45), ("Derbent", 48.2, 42.06), ("Nahçıvan", 45.41, 39.21), ("Kutaisi", 42.7, 42.27),
    ("Ani", 43.57, 40.5), ("Şamahı", 48.64, 40.63), ("Sultaniye", 48.8, 36.43),
    # ---- the Levant, Egypt and Arabia ----
    ("Halep", 37.16, 36.2), ("Kahire", 31.25, 30.06), ("Akka", 35.1, 32.95), ("Humus", 36.72, 34.73),
    ("Trablus", 35.9, 34.4), ("Rakka", 39.02, 35.95), ("Tedmür", 38.27, 34.56), ("Busra", 36.48, 32.52),
    ("İskenderiye", 30.0, 31.1), ("Gazze", 34.5, 31.45), ("Kerek", 35.7, 31.18), ("Deyrizor", 40.14, 35.34),
    ("Hama", 36.75, 35.13), ("Beyrut", 35.55, 33.89), ("Lazkiye", 35.85, 35.52), ("Akabe", 35.05, 29.55),
    ("Amman", 35.93, 31.95), ("Dimyat", 31.8, 31.35), ("Asyut", 31.18, 27.18), ("Süveyş", 32.45, 29.97),
    ("Kus", 32.85, 25.91), ("Asvan", 32.95, 24.09), ("Tebük", 36.57, 28.38), ("Hail", 41.69, 27.52),
    ("Dûmetülcendel", 39.87, 29.81), ("Riyad", 46.72, 24.69), ("Hufuf", 49.59, 25.38), ("Kuveyt", 47.8, 29.3),
    ("Cidde", 39.3, 21.6), ("Yenbu", 38.2, 24.1), ("Hayber", 39.3, 25.7), ("Katif", 49.9, 26.55),
    ("Lefkoşa", 33.36, 35.17), ("Magosa", 33.9, 35.12), ("Kandiye", 25.13, 35.2),
    # ---- the Balkans and Hungary ----
    ("Filibe", 24.75, 42.15), ("Sofya", 23.32, 42.7), ("Selanik", 22.94, 40.66), ("Belgrad", 20.45, 44.82),
    ("Budin", 19.04, 47.5), ("Bükreş", 26.1, 44.43), ("Atina", 23.73, 38.0), ("Tırnova", 25.62, 43.08),
    ("Varna", 27.85, 43.25), ("Saraybosna", 18.41, 43.86), ("Üsküp", 21.43, 42.0), ("Yanya", 20.85, 39.67),
    ("Mistra", 22.37, 37.07), ("Niş", 21.9, 43.32), ("Zagreb", 15.98, 45.8), ("İşkodra", 19.6, 42.07),
    ("Yaş", 27.59, 47.16), ("Akkerman", 30.3, 46.25), ("Köstence", 28.55, 44.2),
    # ---- Italy and Spain ----
    ("Roma", 12.6, 41.95), ("Venedik", 12.2, 45.55), ("Napoli", 14.35, 40.95), ("Cenova", 8.95, 44.55),
    ("Milano", 9.19, 45.46), ("Floransa", 11.25, 43.77), ("Palermo", 13.4, 37.95), ("Bari", 16.75, 41.0),
    ("Barselona", 2.0, 41.55),
    # ---- France and the Low Countries ----
    ("Lyon", 4.83, 45.76), ("Bordeaux", -0.45, 44.84), ("Toulouse", 1.44, 43.6), ("Nantes", -1.45, 47.22),
    ("Reims", 4.03, 49.25), ("Rouen", 1.1, 49.35), ("Orléans", 1.9, 47.9), ("Marsilya", 5.37, 43.45),
    ("Dijon", 5.04, 47.32), ("Rennes", -1.68, 48.11), ("Limoges", 1.26, 45.83), ("Avignon", 4.81, 43.95),
    ("Caen", -0.37, 49.0), ("Metz", 6.18, 49.12), ("Brugge", 3.3, 51.1), ("Amsterdam", 5.1, 52.3),
    ("Poitiers", 0.34, 46.58), ("Carcassonne", 2.35, 43.21), ("Brest", -4.2, 48.35), ("Amiens", 2.3, 49.89),
    # ---- the British Isles (drawn half a degree north, to widen the Channel) ----
    ("York", -1.08, 54.45), ("Canterbury", 0.9, 51.75), ("Winchester", -1.31, 51.55), ("Bristol", -2.59, 51.95),
    ("Norwich", 1.2, 53.1), ("Lincoln", -0.54, 53.73), ("Chester", -2.89, 53.69), ("Durham", -1.7, 55.25),
    ("Exeter", -3.53, 51.2), ("Edinburgh", -3.19, 56.35), ("Cardiff", -3.3, 52.1), ("Carlisle", -2.93, 55.39),
    ("Dublin", -6.4, 53.85), ("Aberdeen", -2.4, 57.55), ("Inverness", -4.3, 57.9),
    # ---- the Germanies, Bohemia and Austria ----
    ("Köln", 6.96, 50.94), ("Prag", 14.42, 50.08), ("Viyana", 16.37, 48.21), ("Hamburg", 9.99, 53.4),
    ("Frankfurt", 8.68, 50.11), ("Nürnberg", 11.08, 49.45), ("München", 11.58, 48.14), ("Leipzig", 12.37, 51.34),
    ("Bremen", 8.8, 52.95), ("Lübeck", 10.69, 53.7), ("Magdeburg", 11.63, 52.12), ("Dresden", 13.74, 51.05),
    ("Strazburg", 7.75, 48.58), ("Salzburg", 13.04, 47.8), ("Basel", 7.59, 47.56), ("Stettin", 14.55, 53.25),
    ("Graz", 15.44, 47.07), ("Brno", 16.61, 49.2), ("Hannover", 9.73, 52.37), ("Augsburg", 10.9, 48.37),
    # ---- Poland, Lithuania and the Baltic ----
    ("Varşova", 21.01, 52.23), ("Gdansk", 18.65, 54.15), ("Poznan", 16.93, 52.4), ("Wroclaw", 17.04, 51.1),
    ("Lublin", 22.57, 51.25), ("Lvov", 24.03, 49.84), ("Vilnius", 25.28, 54.69), ("Riga", 24.3, 56.85),
    ("Minsk", 27.57, 53.9), ("Brest-Litovsk", 23.7, 52.1), ("Königsberg", 20.6, 54.55), ("Toruń", 18.6, 53.0),
    ("Grodno", 23.83, 53.68), ("Kamaniçe", 26.58, 48.68), ("Polotsk", 28.79, 55.48), ("Sandomierz", 21.75, 50.68),
    ("Kaunas", 23.9, 54.9), ("Tallin", 24.75, 59.2), ("Pinsk", 26.1, 52.1),
    # ---- Scandinavia ----
    ("Kopenhag", 12.1, 55.6), ("Stockholm", 17.6, 59.2), ("Oslo", 10.6, 60.2), ("Uppsala", 17.4, 60.3),
    # ---- Rus and the steppe ----
    ("Kiev", 30.52, 50.45), ("Novgorod", 31.27, 58.4), ("Smolensk", 32.04, 54.78), ("Vladimir", 40.4, 56.13),
    ("Kazan", 49.1, 55.79), ("Tver", 35.9, 56.86), ("Ryazan", 39.74, 54.63), ("Yaroslavl", 39.87, 57.63),
    ("Nijni Novgorod", 44.0, 56.33), ("Pskov", 28.33, 57.82), ("Çernigov", 31.3, 51.5), ("Kursk", 36.19, 51.73),
    ("Tula", 37.62, 54.0), ("Harkov", 36.23, 49.99), ("Poltava", 34.55, 49.59), ("Voronej", 39.2, 51.67),
    ("Tambov", 41.45, 52.72), ("Astrahan", 47.9, 46.4), ("Tsaritsın", 44.4, 48.7), ("Azak", 39.5, 47.3),
    ("Bahçesaray", 33.9, 44.8), ("Kefe", 35.3, 45.1), ("Saratov", 46.03, 51.53), ("Samara", 50.15, 53.2),
    ("Bulgar", 49.06, 54.9), ("Kostroma", 40.93, 57.77), ("Vologda", 39.89, 59.22), ("Orel", 36.07, 52.97),
    ("Vyazma", 34.3, 55.2), ("Murom", 42.05, 55.57), ("Çerkask", 40.2, 47.5), ("Ufa", 55.97, 54.74),
    ("Sarayçık", 51.7, 47.5), ("Penza", 45.0, 53.2), ("Harezm", 60.6, 41.55),
]

# placed before all others, wherever they stand in the list: the towns a viewer expects to find
FIRST = {
    "Söğüt", "Bursa", "Edirne", "Ankara", "Konya", "Kayseri", "Sivas", "Erzurum", "Diyarbakır", "Trabzon",
    "İzmir", "Antalya", "Adana", "Van", "Eskişehir", "Samsun",
    "Kerkük", "Süleymaniye", "Senendec", "Kirmanşah", "Musul", "Basra", "Kûfe", "Samarra", "Kerbela",
    "Tebriz", "Rey", "Şiraz", "Hemedan", "Yezd", "Halep", "Kahire", "Humus", "Beyrut",
    "Lyon", "Orléans", "Marsilya", "Bordeaux", "York", "Canterbury", "Edinburgh", "Dublin",
    "Köln", "Frankfurt", "Hamburg", "Leipzig", "Prag", "Viyana", "Varşova", "Gdansk", "Vilnius", "Lvov",
    "Kiev", "Novgorod", "Smolensk", "Kazan",
}
