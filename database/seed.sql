-- ================================================================
-- AutoRent | seed.sql
-- Pradiniai duomenys testavimui ir demonstracijai - simuliuoja ~1 metus veikiančios įmonės duomenis (žr. žemiau eilučių skaičius kiekvienoje lentelėje); prieš vykdant išvalo visas lenteles.
-- ================================================================

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE `Rezervaciju_Laikymai`;

TRUNCATE TABLE `Pokalbio_Pastabos`;
TRUNCATE TABLE `Pokalbio_Zinutes`;
TRUNCATE TABLE `Pokalbiai`;
TRUNCATE TABLE `Lojalumo_Atlygiai`;
TRUNCATE TABLE `Nuolaidos_Kodai`;
TRUNCATE TABLE `Idempotencijos_Raktai`;
TRUNCATE TABLE `Rezervacijos_Paslaugos`;
TRUNCATE TABLE `Rezervavimas`;
TRUNCATE TABLE `Saskaitos`;
TRUNCATE TABLE `Uzsakymai`;
TRUNCATE TABLE `Automobiliai`;
TRUNCATE TABLE `Pristatymo_Vietos`;
TRUNCATE TABLE `Darbuotojai`;
TRUNCATE TABLE `Klientai`;

-- ----------------------------------------------------------------
-- Klientai (IDs 1–11)
-- ----------------------------------------------------------------

-- Jonas Petrauskas prisijungia el. paštu "x@x.lt" ir slaptažodžiu "x", Aistė Kazlauskienė - "Klientas2123!" (bcrypt hash abiem), kad būtų galima iškart išbandyti DU vienalaikius kliento prisijungimus (pvz. live chat demonstracijai dviejuose naršyklės languose); likę klientai neturi prisijungimo (juos sukūrė darbuotojas), kol patys neužsiregistruos arba neprisijungs per Google.
INSERT INTO `Klientai` (`vardas`, `pavarde`, `el_pastas`, `telefono_nr`, `gimimo_data`, `registracijos_data`, `slaptazodis`)
VALUES
('Jonas',    'Petrauskas',     'x@x.lt',                           '+37061234567', '1990-05-12', '2025-10-20 10:30:00', '$2b$12$mCzLlFDSYabGZdubFJ3kp.rC1fMQmzfndEG3Sc3SIqcM0KAus7FFS'),
('Aistė',    'Kazlauskienė',   'aiste.kazlauskiene@example.com',   '+37069876543', '1985-08-24', '2025-10-21 14:45:00', '$2b$12$ub6ccHs9uSGkZKiL2e6sVO9Xoj9dwdjtx/DeGoB.1sKPXCHvmsTTq'),
('Tomas',    'Vaitkus',        'tomas.vaitkus@example.com',        '+37067788990', '1993-11-15', '2025-10-23 08:15:00', NULL),
('Laura',    'Jankauskaitė',   'laura.jankauskaite@example.com',   '+37064567890', '1988-02-10', '2025-10-25 12:00:00', NULL),
('Paulius',  'Jonaitis',       'paulius.jonaitis@example.com',     '+37060123456', '1995-07-30', '2025-10-28 17:30:00', NULL),
('Gabija',   'Pakalniškytė',   'gabija.pakalniskyte@example.com',  '+37061239876', '1992-03-21', '2025-11-02 09:20:00', NULL),
('Mantas',   'Šimkus',         'mantas.simkus@example.com',        '+37068991234', '1987-12-05', '2025-11-10 19:10:00', NULL),
('Dovilė',   'Butkutė',        'dovile.butkute@example.com',       '+37065432109', '1994-06-14', '2025-11-20 15:05:00', NULL),
('Karolis',  'Rutkauskas',     'karolis.rutkauskas@example.com',   '+37069987654', '1990-09-02', '2025-12-05 11:40:00', NULL),
('Rasa',     'Grigaliūnaitė',  'rasa.grigaliunaite@example.com',   '+37061122334', '1986-01-28', '2025-12-15 13:55:00', NULL),
('Edvinas',  'Stankevičius',   'edvinas.stankevicius@example.com', '+37062233445', '1991-04-17', '2025-12-20 10:05:00', NULL);

-- ----------------------------------------------------------------
-- Pristatymo_Vietos (IDs 1–10)
-- ----------------------------------------------------------------

INSERT INTO `Pristatymo_Vietos` (`pavadinimas`, `adresas`, `miestas`)
VALUES
('Vilnius Centras',  'Gedimino pr. 1, Vilnius',          'Vilnius'),
('Kaunas Centras',   'Laisvės al. 10, Kaunas',           'Kaunas'),
('Klaipėda',         'Taikos pr. 20, Klaipėda',          'Klaipėda'),
('Šiauliai',         'Tilžės g. 5, Šiauliai',            'Šiauliai'),
('Panevėžys',        'Respublikos g. 15, Panevėžys',     'Panevėžys'),
('Alytus',           'Naujoji g. 30, Alytus',            'Alytus'),
('Marijampolė',      'Gedimino g. 5, Marijampolė',       'Marijampolė'),
('Utena',            'J. Basanavičiaus g. 3, Utena',     'Utena'),
('Mažeikiai',        'Laisvės g. 25, Mažeikiai',         'Mažeikiai'),
('Telšiai',          'Žemaitijos g. 7, Telšiai',         'Telšiai');

-- ----------------------------------------------------------------
-- Darbuotojai (IDs 1–11) - po 1 demonstracinis slaptažodis KIEKVIENAM realiam vaidmeniui (Admin, Rasa=Vadybininkas, Mindaugas=Mechanikas, Inga=Klientų aptarnavimas), kad būtų galima iš tikro prisijungti ir patikrinti RBAC apribojimus per UI, ne vien skaityti kodą; likę darbuotojai neturi prisijungimo (demo apimties ribojimas - jų nereikia realiam testavimui).
-- ----------------------------------------------------------------

INSERT INTO `Darbuotojai` (
    `vardas`, `pavarde`, `el_pastas`, `telefono_nr`, `pareigos`, `atlyginimas`, `isidarbinimo_data`, `slaptazodis`
) VALUES
('Admin',      'Autorent',      'admin@autorent.lt',                    '+37060000000', 'Administratorius',     2000.00, '2025-10-15', '$2b$12$WIRdlwhLpgdZWWKgSajRveu6jBZAVoDP9p4nB2AuDGi4mmt.uWN.S'),
('Tomas',      'Jonaitis',      'tomas.jonaitis@example.com',           '+37060010001', 'Administratorius',     1800.00, '2022-05-10', NULL),
('Rasa',       'Petrauskaitė',  'rasa.petrauskaite@example.com',        '+37060010002', 'Vadybininkas',         1600.00, '2021-03-15', '$2b$12$ekS4sEskl655ddq8/ngRr.i5YdqkpBXNNa10wK32nWCEfUVuMTKGC'),
('Mindaugas',  'Kazlauskas',    'mindaugas.kazlauskas@example.com',     '+37060010003', 'Mechanikas',           1700.00, '2023-07-20', '$2b$12$sTwrJPqVbsN1g0D.q1Ak3uULfGfeDWiqk3p8TZUxIatpBb6OZh8na'),
('Inga',       'Simonaitytė',   'inga.simonaityte@example.com',         '+37060010004', 'Klientų aptarnavimas', 1500.00, '2020-09-10', '$2b$12$V8bVZEY416QPrtPHDXR4y.aIqiZ2i4AalEJR8f0c49.rxzJhYpvAy'),
('Saulius',    'Jankauskas',    'saulius.jankauskas@example.com',       '+37060010005', 'Vadybininkas',         1650.00, '2019-12-01', NULL),
('Asta',       'Kudirkaitė',    'asta.kudirkaite@example.com',          '+37060010006', 'Administratorius',     1750.00, '2021-06-18', NULL),
('Viktoras',   'Povilaitis',    'viktoras.povilaitis@example.com',      '+37060010007', 'Mechanikas',           1800.00, '2022-11-05', NULL),
('Simas',      'Urbonas',       'simas.urbonas@example.com',            '+37060010008', 'Vadybininkas',         1550.00, '2020-04-25', NULL),
('Raimondas',  'Jasiūnas',      'raimondas.jasiunas@example.com',       '+37060010009', 'Klientų aptarnavimas', 1450.00, '2018-08-30', NULL);

-- ----------------------------------------------------------------
-- Automobiliai (IDs 21–30)
-- technikines_galiojimas — visos datos ateityje
-- ----------------------------------------------------------------

ALTER TABLE `Automobiliai` AUTO_INCREMENT = 21;

INSERT INTO `Automobiliai` (
   `marke`, `modelis`, `metai`, `numeris`, `vin_kodas`,
  `spalva`, `kebulo_tipas`, `pavaru_deze`, `variklio_turis`, `galia_kw`,
  `kuro_tipas`, `rida`, `sedimos_vietos`, `klimato_kontrole`, `navigacija`,
  `kaina_parai`, `automobilio_statusas`, `technikines_galiojimas`, `dabartine_vieta_id`, `pastabos`
) VALUES
('Toyota',        'Corolla',  2018, 'ABC123', 'JTDKB20U20345789', 'Sidabrinė', 'Sedanas',    'automatinė',        1.8,  90, 'hibridas',  85000, 5, TRUE,  TRUE,   40.00, 'laisvas',    '2027-06-15', 1, 'Puikus miesto automobilis'),
('Volkswagen',    'Golf',     2020, 'XYZ456', 'WVZZZ1KZAM124567', 'Juoda',     'Hečbekas',   'mechaninė',         2.0, 110, 'dyzelinas', 45000, 5, TRUE,  TRUE,   50.00, 'isnuomotas', '2026-08-10', 1, NULL),
('BMW',           'X5',       2019, 'BMW789', 'WBABT52000D98765', 'Balta',     'Visureigis', 'automatinė',        3.0, 190, 'dyzelinas', 65000, 5, TRUE,  TRUE,   80.00, 'laisvas',    '2027-12-20', 3, 'Prabangus ir galingas'),
('Mercedes-Benz', 'E-Class',  2021, 'MB500',  'WDD210341A123987', 'Pilka',     'Sedanas',    'automatinė',        2.0, 150, 'benzinas',  35000, 5, TRUE,  TRUE,   90.00, 'isnuomotas', '2027-03-10', 4, NULL),
('Audi',          'A4',       2017, 'AUD567', 'WAUZZZF47HA12654', 'Mėlyna',    'Sedanas',    'mechaninė',         1.8, 125, 'benzinas', 120000, 5, TRUE,  FALSE,  45.00, 'laisvas',    '2026-09-25', 5, 'Ekonomiškas pasirinkimas'),
('Ford',          'Focus',    2016, 'FOR888', 'WF05XXGCC5GG23123','Raudona',   'Hečbekas',   'mechaninė',         1.6,  85, 'benzinas',  98000, 5, FALSE, FALSE,  35.00, 'laisvas',    '2026-12-10', 6, NULL),
('Tesla',         'Model 3',  2022, 'TES999', '5YJ3E1EA7J123321', 'Balta',     'Sedanas',    'automatinė',        0.0, 283, 'elektra',   25000, 5, TRUE,  TRUE,  100.00, 'isnuomotas', '2027-07-05', 7, 'Naujausias modelis su autopilotu'),
('Honda',         'Civic',    2015, 'HON333', 'JHMFC1550F123890', 'Sidabrinė', 'Sedanas',    'mechaninė',         1.5,  88, 'benzinas', 140000, 5, FALSE, FALSE,  30.00, 'servise',    '2026-06-30', 8, 'Reikalingas smulkus remontas'),
('Nissan',        'Qashqai',  2018, 'NIS666', 'SJNFAAJ11U236547', 'Juoda',     'Visureigis', 'pusiau automatinė', 1.6,  96, 'benzinas',  78000, 5, TRUE,  TRUE,   55.00, 'laisvas',    '2026-11-15', 9, NULL),
('Skoda',         'Superb',   2020, 'SKD777', 'TMBJJ9NP2L128765', 'Žalia',     'Sedanas',    'automatinė',        2.0, 140, 'dyzelinas', 41000, 5, TRUE,  TRUE,   60.00, 'laisvas',    '2027-05-30', 10, 'Talpus ir komfortiškas');

-- Papildomas parkas (60 automobiliai, po 6 kiekvienoje vietoje) - demonstruoja realų, turtingą įmonės parką, ne vieną automobilį per padalinį (žr. žemėlapio "nuo X€" žymeklius - kiekviena vieta dabar turi keletą pasiūlymų, ne vieną).
INSERT INTO `Automobiliai` (
   `marke`, `modelis`, `metai`, `numeris`, `vin_kodas`,
  `spalva`, `kebulo_tipas`, `pavaru_deze`, `variklio_turis`, `galia_kw`,
  `kuro_tipas`, `rida`, `sedimos_vietos`, `klimato_kontrole`, `navigacija`,
  `kaina_parai`, `automobilio_statusas`, `technikines_galiojimas`, `dabartine_vieta_id`, `pastabos`
) VALUES
('Toyota', 'Corolla', 2021, 'UDM 696', 'D9PCF43ESF4DHRD2D', 'Sidabrinė', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 44544, 5, TRUE, TRUE, 40.00, 'laisvas', '2026-02-27', 1, NULL),
('Volkswagen', 'Golf', 2016, 'VKU 935', 'MGN0GEDP84X660WSM', 'Sidabrinė', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 39910, 5, TRUE, TRUE, 50.00, 'laisvas', '2026-09-04', 1, NULL),
('BMW', 'X5', 2017, 'KWC 220', '93LYK83CEXYZ86EFU', 'Ruda', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 83708, 5, TRUE, TRUE, 80.00, 'laisvas', '2027-12-15', 1, NULL),
('Mercedes-Benz', 'E-Class', 2017, 'YRK 833', '1ZB6ZLH8DPVJS228F', 'Pilka', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 20904, 5, TRUE, TRUE, 90.00, 'isnuomotas', '2027-11-19', 1, NULL),
('Audi', 'A4', 2023, 'UJZ 525', 'Z1RKFMKRRA8MTVAK3', 'Bordo', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 110288, 5, TRUE, FALSE, 45.00, 'laisvas', '2026-07-28', 1, NULL),
('Ford', 'Focus', 2021, 'XYB 567', '2222G72DNEP5LHYDG', 'Balta', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 88522, 5, FALSE, FALSE, 35.00, 'servise', '2028-09-20', 1, NULL),
('Tesla', 'Model 3', 2018, 'CGW 485', 'KTZ07HH8677WFKGYT', 'Ruda', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 145671, 5, TRUE, TRUE, 100.00, 'laisvas', '2027-10-01', 2, NULL),
('Honda', 'Civic', 2018, 'ZUA 876', 'WFT0LZR9YRNS2RN8Z', 'Balta', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 140353, 5, FALSE, FALSE, 30.00, 'laisvas', '2028-06-05', 2, NULL),
('Nissan', 'Qashqai', 2016, 'MRM 473', 'FRGR7NYP7A7ZFH1N7', 'Pilka', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 78247, 5, TRUE, TRUE, 55.00, 'laisvas', '2026-12-20', 2, NULL),
('Skoda', 'Superb', 2022, 'NCF 274', 'JBK6K7ZKJBAGJ4NPB', 'Mėlyna', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 92167, 5, TRUE, TRUE, 60.00, 'laisvas', '2028-07-15', 2, NULL),
('Toyota', 'Corolla', 2019, 'UPE 162', 'Z639JK9B5MAKMK7HD', 'Raudona', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 81799, 5, TRUE, TRUE, 40.00, 'laisvas', '2028-06-09', 2, NULL),
('Volkswagen', 'Golf', 2024, 'HGJ 143', 'G95BE5X99NU5979ST', 'Bordo', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 144126, 5, TRUE, TRUE, 50.00, 'laisvas', '2026-09-02', 2, NULL),
('BMW', 'X5', 2019, 'LCY 346', '4EPWHK0KTJ6RG28LR', 'Pilka', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 122316, 5, TRUE, TRUE, 80.00, 'laisvas', '2026-07-15', 3, NULL),
('Mercedes-Benz', 'E-Class', 2022, 'LCM 119', 'Y65B1YV9EHRGFTUCM', 'Mėlyna', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 140162, 5, TRUE, TRUE, 90.00, 'laisvas', '2027-04-12', 3, NULL),
('Audi', 'A4', 2018, 'EUT 684', '8XFUDM4EUBFTFRETH', 'Ruda', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 115691, 5, TRUE, FALSE, 45.00, 'isnuomotas', '2028-05-13', 3, NULL),
('Ford', 'Focus', 2016, 'EBT 826', 'SHLTDMNWWPV59MUZB', 'Mėlyna', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 93906, 5, FALSE, FALSE, 35.00, 'remonte', '2027-05-20', 3, NULL),
('Tesla', 'Model 3', 2016, 'TSH 557', 'G4829WPRYNJ2ZDJAE', 'Mėlyna', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 9022, 5, TRUE, TRUE, 100.00, 'laisvas', '2028-09-07', 3, NULL),
('Honda', 'Civic', 2022, 'TYK 713', 'SVC6MLU5AT0YXSCWP', 'Raudona', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 47794, 5, FALSE, FALSE, 30.00, 'laisvas', '2028-07-28', 3, NULL),
('Nissan', 'Qashqai', 2018, 'TXG 354', '9AFTFK2C2BWWRFK1X', 'Ruda', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 5280, 5, TRUE, TRUE, 55.00, 'laisvas', '2026-08-09', 4, NULL),
('Skoda', 'Superb', 2018, 'ZTX 539', '9J9BRFBCJ0G15DBS8', 'Mėlyna', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 79495, 5, TRUE, TRUE, 60.00, 'isnuomotas', '2028-03-02', 4, NULL),
('Toyota', 'Corolla', 2016, 'CYT 167', '7TETSPR681E7VCNEK', 'Raudona', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 124786, 5, TRUE, TRUE, 40.00, 'isnuomotas', '2028-09-18', 4, NULL),
('Volkswagen', 'Golf', 2020, 'BSJ 788', 'GP8VV666HNWF7BV6E', 'Bordo', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 84801, 5, TRUE, TRUE, 50.00, 'laisvas', '2026-01-16', 4, NULL),
('BMW', 'X5', 2023, 'CET 368', '0J9UH0R882BLA852W', 'Pilka', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 75426, 5, TRUE, TRUE, 80.00, 'laisvas', '2026-02-19', 4, NULL),
('Mercedes-Benz', 'E-Class', 2022, 'LLN 222', 'NAVT0E21E04UDUGDV', 'Pilka', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 95167, 5, TRUE, TRUE, 90.00, 'laisvas', '2026-06-01', 4, NULL),
('Audi', 'A4', 2019, 'MPA 931', '2PFD35JV8DJL73YVW', 'Mėlyna', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 74659, 5, TRUE, FALSE, 45.00, 'laisvas', '2027-04-25', 5, NULL),
('Ford', 'Focus', 2020, 'YND 271', 'LEP98R5Y54JNSFMYF', 'Raudona', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 111485, 5, FALSE, FALSE, 35.00, 'laisvas', '2027-08-18', 5, NULL),
('Tesla', 'Model 3', 2019, 'PNP 863', 'P1UYD8U0J9PFUS125', 'Žalia', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 101549, 5, TRUE, TRUE, 100.00, 'laisvas', '2028-04-01', 5, NULL),
('Honda', 'Civic', 2020, 'SVS 100', 'E265SGRKKG6FCAJRC', 'Mėlyna', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 10717, 5, FALSE, FALSE, 30.00, 'laisvas', '2027-12-25', 5, NULL),
('Nissan', 'Qashqai', 2018, 'DDC 407', 'N1TRAAW6UXS7SSB3W', 'Balta', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 71006, 5, TRUE, TRUE, 55.00, 'laisvas', '2027-12-25', 5, NULL),
('Skoda', 'Superb', 2016, 'CJH 783', '40R8CY302NAV9EP8N', 'Mėlyna', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 55886, 5, TRUE, TRUE, 60.00, 'laisvas', '2028-11-14', 5, NULL),
('Toyota', 'Corolla', 2019, 'WSW 291', 'R83DK2DPBK3DDM25X', 'Juoda', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 65505, 5, TRUE, TRUE, 40.00, 'laisvas', '2027-05-04', 6, NULL),
('Volkswagen', 'Golf', 2017, 'RBK 780', '10Y5LGAFUFZ3HP1ZW', 'Žalia', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 48419, 5, TRUE, TRUE, 50.00, 'laisvas', '2026-11-17', 6, NULL),
('BMW', 'X5', 2017, 'RGL 472', '7B3S2C1C6EDTNEY0U', 'Raudona', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 17912, 5, TRUE, TRUE, 80.00, 'isnuomotas', '2026-06-18', 6, NULL),
('Mercedes-Benz', 'E-Class', 2016, 'KAW 924', 'EBRG761T48J8MAWKS', 'Raudona', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 73726, 5, TRUE, TRUE, 90.00, 'isnuomotas', '2028-06-09', 6, NULL),
('Audi', 'A4', 2021, 'GNF 353', '3EC7XL4GETFPG385M', 'Sidabrinė', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 125791, 5, TRUE, FALSE, 45.00, 'laisvas', '2028-02-17', 6, NULL),
('Ford', 'Focus', 2018, 'UYD 898', 'VVUU0TTN5SMSSKVNX', 'Juoda', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 114272, 5, FALSE, FALSE, 35.00, 'laisvas', '2028-04-24', 6, NULL),
('Tesla', 'Model 3', 2022, 'XDX 575', 'CGA7R50CVRHDNNE09', 'Pilka', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 70969, 5, TRUE, TRUE, 100.00, 'remonte', '2028-09-08', 7, NULL),
('Honda', 'Civic', 2023, 'XWZ 734', 'ZPC0YKCPTCPAX30MW', 'Juoda', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 73143, 5, FALSE, FALSE, 30.00, 'isnuomotas', '2028-01-04', 7, NULL),
('Nissan', 'Qashqai', 2019, 'PDN 779', 'KFL2U3VW3DWZ33B0N', 'Žalia', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 13248, 5, TRUE, TRUE, 55.00, 'isnuomotas', '2028-08-03', 7, NULL),
('Skoda', 'Superb', 2022, 'DCN 691', '06LJADK2F09LKZVLL', 'Juoda', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 58390, 5, TRUE, TRUE, 60.00, 'servise', '2027-03-14', 7, NULL),
('Toyota', 'Corolla', 2017, 'BSL 154', '1FLR2N7MPC2L1ZHKS', 'Sidabrinė', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 105593, 5, TRUE, TRUE, 40.00, 'laisvas', '2026-05-05', 7, NULL),
('Volkswagen', 'Golf', 2016, 'WRU 969', 'W3WS410595MBA86S5', 'Šviesiai mėlyna', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 14995, 5, TRUE, TRUE, 50.00, 'laisvas', '2027-02-13', 7, NULL),
('BMW', 'X5', 2023, 'EMP 474', 'F599CCJFX9FD91JBE', 'Šviesiai mėlyna', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 52072, 5, TRUE, TRUE, 80.00, 'isnuomotas', '2027-02-03', 8, NULL),
('Mercedes-Benz', 'E-Class', 2017, 'FYH 167', 'ZTLXU6KT97PT9SX0C', 'Sidabrinė', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 55779, 5, TRUE, TRUE, 90.00, 'laisvas', '2027-05-26', 8, NULL),
('Audi', 'A4', 2018, 'NFJ 217', 'D05GT20T10K0YF5RM', 'Šviesiai mėlyna', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 110766, 5, TRUE, FALSE, 45.00, 'laisvas', '2027-11-11', 8, NULL),
('Ford', 'Focus', 2016, 'VYL 850', 'ACRKV4390DJ8RCBDA', 'Šviesiai mėlyna', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 82695, 5, FALSE, FALSE, 35.00, 'isnuomotas', '2027-05-21', 8, NULL),
('Tesla', 'Model 3', 2021, 'PVK 703', 'JP07LJASK5GEKU2TA', 'Balta', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 84623, 5, TRUE, TRUE, 100.00, 'laisvas', '2027-09-08', 8, NULL),
('Honda', 'Civic', 2024, 'TSH 269', 'ACDB2MSLDGANK3N93', 'Šviesiai mėlyna', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 96837, 5, FALSE, FALSE, 30.00, 'laisvas', '2028-08-20', 8, NULL),
('Nissan', 'Qashqai', 2018, 'SZU 106', '146F5MRGTRCHYTDU4', 'Bordo', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 138320, 5, TRUE, TRUE, 55.00, 'laisvas', '2027-11-02', 9, NULL),
('Skoda', 'Superb', 2020, 'AFJ 341', 'NLXN1YS177AB4RWP2', 'Šviesiai mėlyna', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 82494, 5, TRUE, TRUE, 60.00, 'laisvas', '2026-02-17', 9, NULL),
('Toyota', 'Corolla', 2017, 'WFM 245', 'BBCJCECE0NE1GSPPH', 'Balta', 'Sedanas', 'automatinė', 1.8, 90, 'hibridas', 49969, 5, TRUE, TRUE, 40.00, 'laisvas', '2026-02-04', 9, NULL),
('Volkswagen', 'Golf', 2016, 'SDE 200', 'PVXY4TBZTVD0X97VB', 'Žalia', 'Hečbekas', 'mechaninė', 2.0, 110, 'dyzelinas', 27929, 5, TRUE, TRUE, 50.00, 'isnuomotas', '2028-11-10', 9, NULL),
('BMW', 'X5', 2016, 'ZBU 679', 'PFVL4ANVDAZ8G8M8Z', 'Bordo', 'Visureigis', 'automatinė', 3.0, 190, 'dyzelinas', 119412, 5, TRUE, TRUE, 80.00, 'laisvas', '2026-06-16', 9, NULL),
('Mercedes-Benz', 'E-Class', 2020, 'SFD 751', 'F8GXZG22F4B0PWT49', 'Pilka', 'Sedanas', 'automatinė', 2.0, 150, 'benzinas', 46653, 5, TRUE, TRUE, 90.00, 'laisvas', '2026-12-08', 9, NULL),
('Audi', 'A4', 2022, 'ZWX 134', 'ZXK5XL65TRJY6S9NU', 'Mėlyna', 'Sedanas', 'mechaninė', 1.8, 125, 'benzinas', 66230, 5, TRUE, FALSE, 45.00, 'servise', '2026-09-20', 10, NULL),
('Ford', 'Focus', 2018, 'TMF 341', 'XNTGLGN1KKWW4UNGG', 'Mėlyna', 'Hečbekas', 'mechaninė', 1.6, 85, 'benzinas', 45890, 5, FALSE, FALSE, 35.00, 'remonte', '2028-06-20', 10, NULL),
('Tesla', 'Model 3', 2019, 'PZH 612', 'V6BKT2AS43RRMH64X', 'Mėlyna', 'Sedanas', 'automatinė', 0.0, 283, 'elektra', 106801, 5, TRUE, TRUE, 100.00, 'laisvas', '2026-07-28', 10, NULL),
('Honda', 'Civic', 2017, 'XFJ 969', '476B3MXA18GCTPLNZ', 'Juoda', 'Sedanas', 'mechaninė', 1.5, 88, 'benzinas', 114990, 5, FALSE, FALSE, 30.00, 'laisvas', '2027-12-23', 10, NULL),
('Nissan', 'Qashqai', 2023, 'XMT 451', '36PM29HZDTU12DAE3', 'Žalia', 'Visureigis', 'pusiau automatinė', 1.6, 96, 'benzinas', 146829, 5, TRUE, TRUE, 55.00, 'laisvas', '2027-09-01', 10, NULL),
('Skoda', 'Superb', 2021, 'THN 573', 'PLJEN7RKZ36VJ7ZRU', 'Žalia', 'Sedanas', 'automatinė', 2.0, 140, 'dyzelinas', 74509, 5, TRUE, TRUE, 60.00, 'laisvas', '2027-12-13', 10, NULL);

-- ----------------------------------------------------------------
-- Uzsakymai (119 eil.) — ~12 mėnesių nuomos istorija (2025-11 .. 2026-10), daugiausia 'užbaigta'/'atšaukta' senesniuose mėnesiuose, 'vykdoma' dabar aktyvioms nuomoms, keli artimiausio laikotarpio 'patvirtinta'/'laukiama'.
-- ----------------------------------------------------------------

INSERT INTO `Uzsakymai` (
    `kliento_id`, `automobilio_id`, `darbuotojo_id`, `nuomos_data`,
    `grazinimo_data`, `paemimo_vietos_id`, `grazinimo_vietos_id`,
    `bendra_kaina`, `uzsakymo_busena`, `turi_papildomas_paslaugas`
) VALUES
(2, 23, 9, '2025-11-01', '2025-11-06', 2, 10, 400.00, 'užbaigta', FALSE),
(10, 29, 1, '2025-11-01', '2025-11-04', 9, 4, 165.00, 'užbaigta', FALSE),
(10, 26, 4, '2025-11-10', '2025-11-24', 2, 1, 490.00, 'užbaigta', FALSE),
(2, 26, 2, '2025-11-11', '2025-11-16', 7, 2, 175.00, 'užbaigta', FALSE),
(8, 21, 9, '2025-11-12', '2025-11-22', 2, 7, 400.00, 'užbaigta', TRUE),
(5, 24, 2, '2025-11-12', '2025-11-15', 10, 3, 270.00, 'užbaigta', FALSE),
(10, 28, 5, '2025-11-23', '2025-11-30', 1, 3, 210.00, 'užbaigta', FALSE),
(2, 24, 7, '2025-11-25', '2025-11-30', 5, 8, 450.00, 'atšaukta', FALSE),
(1, 28, 1, '2025-12-01', '2025-12-06', 10, 2, 150.00, 'užbaigta', TRUE),
(4, 29, 6, '2025-12-06', '2025-12-13', 1, 4, 385.00, 'užbaigta', FALSE),
(1, 29, 10, '2025-12-06', '2025-12-13', 6, 8, 385.00, 'atšaukta', TRUE),
(8, 23, 1, '2025-12-11', '2025-12-14', 5, 9, 240.00, 'užbaigta', FALSE),
(3, 25, 4, '2025-12-13', '2025-12-27', 9, 9, 630.00, 'užbaigta', TRUE),
(9, 25, 10, '2025-12-17', '2025-12-20', 4, 3, 135.00, 'atšaukta', FALSE),
(6, 27, 4, '2025-12-19', '2025-12-25', 3, 9, 600.00, 'atšaukta', FALSE),
(1, 29, 2, '2025-12-20', '2025-12-27', 9, 5, 385.00, 'užbaigta', FALSE),
(3, 23, 7, '2025-12-25', '2025-12-27', 10, 2, 160.00, 'atšaukta', FALSE),
(4, 22, 10, '2025-12-26', '2025-12-31', 6, 4, 250.00, 'užbaigta', FALSE),
(2, 29, 1, '2026-01-03', '2026-01-10', 9, 1, 385.00, 'užbaigta', FALSE),
(3, 27, 5, '2026-01-07', '2026-01-14', 8, 4, 700.00, 'užbaigta', FALSE),
(9, 24, 3, '2026-01-08', '2026-01-13', 10, 10, 450.00, 'užbaigta', FALSE),
(1, 22, 7, '2026-01-15', '2026-01-17', 6, 2, 100.00, 'užbaigta', TRUE),
(2, 24, 6, '2026-01-17', '2026-01-24', 1, 10, 630.00, 'užbaigta', FALSE),
(4, 21, 2, '2026-01-19', '2026-01-23', 1, 6, 160.00, 'užbaigta', TRUE),
(4, 29, 5, '2026-01-20', '2026-01-26', 7, 6, 330.00, 'atšaukta', FALSE),
(8, 23, 9, '2026-01-25', '2026-02-01', 3, 5, 560.00, 'užbaigta', FALSE),
(2, 24, 2, '2026-01-26', '2026-02-02', 7, 6, 630.00, 'užbaigta', FALSE),
(10, 24, 2, '2026-01-29', '2026-02-03', 2, 8, 450.00, 'užbaigta', FALSE),
(10, 30, 9, '2026-02-02', '2026-02-12', 6, 5, 600.00, 'užbaigta', TRUE),
(7, 24, 2, '2026-02-03', '2026-02-13', 10, 4, 900.00, 'užbaigta', FALSE),
(2, 30, 2, '2026-02-03', '2026-02-05', 9, 4, 120.00, 'užbaigta', FALSE),
(6, 24, 5, '2026-02-05', '2026-02-10', 3, 8, 450.00, 'atšaukta', FALSE),
(7, 24, 1, '2026-02-06', '2026-02-12', 3, 7, 540.00, 'užbaigta', TRUE),
(9, 30, 1, '2026-02-10', '2026-02-14', 6, 1, 240.00, 'atšaukta', TRUE),
(5, 28, 7, '2026-02-13', '2026-02-18', 9, 8, 150.00, 'atšaukta', TRUE),
(3, 29, 1, '2026-02-16', '2026-02-23', 9, 2, 385.00, 'atšaukta', FALSE),
(3, 27, 5, '2026-02-23', '2026-02-28', 8, 6, 500.00, 'užbaigta', FALSE),
(10, 25, 4, '2026-03-04', '2026-03-11', 6, 4, 315.00, 'užbaigta', FALSE),
(9, 23, 1, '2026-03-04', '2026-03-07', 6, 10, 240.00, 'atšaukta', FALSE),
(3, 25, 8, '2026-03-11', '2026-03-14', 9, 7, 135.00, 'užbaigta', FALSE),
(10, 27, 3, '2026-03-12', '2026-03-19', 4, 3, 700.00, 'atšaukta', FALSE),
(1, 26, 6, '2026-03-14', '2026-03-17', 4, 4, 105.00, 'užbaigta', FALSE),
(5, 29, 2, '2026-03-20', '2026-04-03', 3, 5, 770.00, 'užbaigta', TRUE),
(3, 21, 6, '2026-03-26', '2026-03-29', 7, 4, 120.00, 'atšaukta', TRUE),
(8, 21, 4, '2026-03-26', '2026-03-29', 4, 8, 120.00, 'užbaigta', FALSE),
(7, 24, 6, '2026-03-27', '2026-03-31', 5, 2, 360.00, 'užbaigta', FALSE),
(1, 25, 2, '2026-03-28', '2026-04-02', 7, 5, 225.00, 'užbaigta', TRUE),
(5, 24, 1, '2026-04-04', '2026-04-10', 7, 1, 540.00, 'atšaukta', FALSE),
(8, 22, 7, '2026-04-08', '2026-04-15', 10, 4, 350.00, 'užbaigta', FALSE),
(6, 27, 6, '2026-04-09', '2026-04-11', 7, 10, 200.00, 'užbaigta', FALSE),
(7, 27, 3, '2026-04-10', '2026-04-17', 10, 10, 700.00, 'užbaigta', FALSE),
(6, 29, 1, '2026-04-12', '2026-04-26', 2, 5, 770.00, 'užbaigta', TRUE),
(3, 28, 2, '2026-04-15', '2026-04-29', 5, 9, 420.00, 'užbaigta', FALSE),
(7, 24, 10, '2026-04-18', '2026-04-20', 10, 6, 180.00, 'užbaigta', FALSE),
(5, 24, 4, '2026-04-20', '2026-04-25', 4, 3, 450.00, 'užbaigta', TRUE),
(9, 25, 5, '2026-04-22', '2026-04-25', 7, 6, 135.00, 'užbaigta', FALSE),
(6, 24, 7, '2026-04-26', '2026-05-03', 2, 6, 630.00, 'užbaigta', FALSE),
(5, 24, 8, '2026-05-09', '2026-05-16', 2, 5, 630.00, 'užbaigta', TRUE),
(6, 27, 7, '2026-05-09', '2026-05-15', 3, 8, 600.00, 'užbaigta', FALSE),
(3, 22, 3, '2026-05-11', '2026-05-16', 4, 7, 250.00, 'atšaukta', FALSE),
(9, 27, 9, '2026-05-12', '2026-05-17', 10, 4, 500.00, 'užbaigta', FALSE),
(2, 21, 7, '2026-05-16', '2026-05-22', 4, 3, 240.00, 'užbaigta', FALSE),
(10, 27, 10, '2026-05-20', '2026-05-27', 1, 2, 700.00, 'užbaigta', FALSE),
(6, 30, 8, '2026-05-22', '2026-05-29', 10, 9, 420.00, 'atšaukta', FALSE),
(4, 29, 2, '2026-05-23', '2026-05-30', 8, 3, 385.00, 'užbaigta', FALSE),
(6, 27, 9, '2026-05-23', '2026-05-27', 8, 7, 400.00, 'užbaigta', TRUE),
(1, 30, 10, '2026-05-27', '2026-06-02', 7, 8, 360.00, 'užbaigta', TRUE),
(8, 23, 8, '2026-05-30', '2026-06-06', 5, 4, 560.00, 'užbaigta', FALSE),
(1, 22, 1, '2026-06-02', '2026-06-07', 4, 4, 250.00, 'užbaigta', FALSE),
(3, 28, 7, '2026-06-12', '2026-06-26', 3, 9, 420.00, 'atšaukta', FALSE),
(6, 29, 1, '2026-06-14', '2026-06-28', 7, 8, 770.00, 'užbaigta', TRUE),
(2, 28, 10, '2026-06-20', '2026-06-23', 4, 8, 90.00, 'užbaigta', FALSE),
(10, 25, 2, '2026-06-21', '2026-06-25', 10, 1, 180.00, 'užbaigta', FALSE),
(5, 27, 2, '2026-06-25', '2026-07-01', 8, 1, 600.00, 'užbaigta', FALSE),
(2, 30, 3, '2026-06-25', '2026-06-30', 5, 2, 300.00, 'užbaigta', FALSE),
(7, 25, 6, '2026-06-28', '2026-07-05', 4, 8, 315.00, 'užbaigta', FALSE),
(7, 27, 4, '2026-06-30', '2026-07-05', 2, 10, 500.00, 'užbaigta', FALSE),
(1, 21, 9, '2026-07-01', '2026-07-08', 5, 3, 280.00, 'užbaigta', FALSE),
(3, 29, 4, '2026-07-07', '2026-07-12', 4, 8, 275.00, 'užbaigta', TRUE),
(10, 25, 6, '2026-07-08', '2026-07-14', 8, 9, 270.00, 'užbaigta', FALSE),
(3, 26, 8, '2026-07-11', '2026-07-13', 4, 6, 70.00, 'užbaigta', FALSE),
(9, 25, 1, '2026-07-11', '2026-07-16', 9, 4, 225.00, 'atšaukta', TRUE),
(5, 28, 5, '2026-07-14', '2026-07-21', 5, 4, 210.00, 'užbaigta', TRUE),
(4, 22, 5, '2026-07-19', '2026-07-26', 4, 6, 350.00, 'užbaigta', TRUE),
(7, 28, 10, '2026-07-20', '2026-07-27', 5, 6, 210.00, 'užbaigta', FALSE),
(8, 24, 8, '2026-07-24', '2026-07-30', 8, 1, 540.00, 'užbaigta', TRUE),
(4, 28, 8, '2026-07-27', '2026-07-30', 10, 10, 90.00, 'užbaigta', FALSE),
(5, 30, 2, '2026-08-02', '2026-08-05', 4, 2, 180.00, 'užbaigta', FALSE),
(8, 28, 8, '2026-08-04', '2026-08-06', 6, 3, 60.00, 'užbaigta', FALSE),
(2, 25, 3, '2026-08-04', '2026-08-08', 4, 3, 180.00, 'užbaigta', FALSE),
(8, 30, 5, '2026-08-06', '2026-08-08', 1, 4, 120.00, 'užbaigta', TRUE),
(3, 25, 2, '2026-08-08', '2026-08-22', 1, 3, 630.00, 'užbaigta', FALSE),
(7, 22, 8, '2026-08-09', '2026-08-16', 2, 10, 350.00, 'užbaigta', FALSE),
(10, 25, 10, '2026-08-10', '2026-08-20', 1, 10, 450.00, 'atšaukta', FALSE),
(5, 24, 10, '2026-08-10', '2026-08-17', 4, 7, 630.00, 'užbaigta', TRUE),
(4, 30, 9, '2026-08-14', '2026-08-24', 7, 8, 600.00, 'užbaigta', FALSE),
(10, 22, 1, '2026-08-17', '2026-08-24', 7, 6, 350.00, 'užbaigta', FALSE),
(2, 28, 8, '2026-08-20', '2026-08-30', 5, 7, 300.00, 'atšaukta', FALSE),
(10, 30, 1, '2026-09-03', '2026-09-07', 5, 10, 240.00, 'atšaukta', TRUE),
(8, 28, 1, '2026-09-07', '2026-09-14', 4, 5, 210.00, 'užbaigta', FALSE),
(2, 27, 4, '2026-09-10', '2026-09-17', 2, 8, 700.00, 'užbaigta', FALSE),
(9, 27, 1, '2026-09-11', '2026-09-14', 9, 8, 300.00, 'atšaukta', FALSE),
(6, 27, 6, '2026-09-16', '2026-09-19', 2, 3, 300.00, 'užbaigta', FALSE),
(9, 27, 1, '2026-09-23', '2026-09-30', 8, 2, 700.00, 'užbaigta', FALSE),
(5, 28, 3, '2026-09-25', '2026-09-28', 10, 7, 90.00, 'užbaigta', FALSE),
(2, 28, 1, '2026-09-30', '2026-10-05', 10, 4, 150.00, 'užbaigta', FALSE),
(2, 23, 8, '2026-10-01', '2026-10-04', 5, 6, 240.00, 'užbaigta', FALSE),
(2, 26, 8, '2026-10-05', '2026-10-12', 2, 9, 245.00, 'atšaukta', FALSE),
(7, 28, 7, '2026-10-08', '2026-10-14', 3, 8, 180.00, 'užbaigta', FALSE),
(5, 29, 1, '2026-10-09', '2026-10-15', 5, 5, 330.00, 'užbaigta', FALSE),
(6, 22, 9, '2026-10-13', '2026-10-27', 7, 6, 700.00, 'vykdoma', FALSE),
(5, 29, 7, '2026-10-16', '2026-10-21', 8, 8, 275.00, 'vykdoma', TRUE),
(4, 37, 10, '2026-10-18', '2026-10-21', 9, 3, 300.00, 'vykdoma', FALSE),
(8, 27, 6, '2026-10-18', '2026-10-25', 4, 4, 700.00, 'vykdoma', FALSE),
(3, 28, 8, '2026-10-19', '2026-11-02', 9, 8, 420.00, 'vykdoma', FALSE),
(2, 25, 7, '2026-10-20', '2026-10-24', 2, 2, 180.00, 'patvirtinta', FALSE),
(1, 55, 6, '2026-10-22', '2026-10-25', 1, 5, 135.00, 'laukiama', FALSE),
(4, 27, 9, '2026-10-25', '2026-10-29', 7, 10, 400.00, 'patvirtinta', FALSE),
(9, 23, 2, '2026-10-28', '2026-11-01', 10, 7, 320.00, 'laukiama', FALSE);

-- ----------------------------------------------------------------
-- Rezervacijos pagal 11 klientų užimtumą. Palikti pradiniai ID pokalbių nuorodoms.
INSERT INTO `Rezervavimas` (`rezervacijos_id`, `kliento_id`, `automobilio_id`, `rezervacijos_pradzia`, `rezervacijos_pabaiga`, `busena`) VALUES
(1, 7, 29, '2026-11-22', '2026-11-24', 'patvirtinta'),
(2, 8, 26, '2026-11-03', '2026-11-10', 'patvirtinta'),
(3, 9, 24, '2026-12-24', '2026-12-30', 'patvirtinta'),
(4, 9, 25, '2027-01-06', '2027-01-08', 'patvirtinta'),
(5, 1, 28, '2026-12-17', '2026-12-24', 'atšaukta'),
(6, 8, 28, '2026-12-10', '2026-12-15', 'patvirtinta'),
(7, 3, 22, '2026-10-29', '2026-10-31', 'patvirtinta'),
(9, 10, 29, '2027-01-19', '2027-01-23', 'patvirtinta'),
(10, 7, 22, '2026-11-26', '2026-12-01', 'patvirtinta'),
(11, 9, 24, '2027-01-17', '2027-01-19', 'atšaukta'),
(12, 7, 26, '2026-12-14', '2026-12-19', 'atšaukta'),
(13, 2, 26, '2026-12-17', '2026-12-22', 'patvirtinta'),
(14, 6, 23, '2026-12-13', '2026-12-17', 'patvirtinta'),
(15, 2, 22, '2027-01-15', '2027-01-20', 'patvirtinta'),
(17, 9, 29, '2026-12-30', '2027-01-01', 'patvirtinta'),
(18, 6, 27, '2026-12-01', '2026-12-08', 'patvirtinta'),
(19, 10, 25, '2027-01-20', '2027-01-22', 'atšaukta'),
(20, 4, 23, '2026-12-04', '2026-12-06', 'patvirtinta'),
(21, 1, 26, '2027-01-12', '2027-01-17', 'patvirtinta'),
(22, 5, 30, '2026-12-30', '2027-01-03', 'patvirtinta'),
(24, 3, 30, '2027-01-06', '2027-01-13', 'patvirtinta'),
(25, 4, 23, '2027-01-12', '2027-01-22', 'patvirtinta'),
(26, 1, 26, '2026-11-23', '2026-11-30', 'laukia'),
(27, 10, 27, '2026-10-20', '2026-10-23', 'atšaukta'),
(29, 7, 28, '2027-01-23', '2027-01-29', 'patvirtinta'),
(30, 1, 30, '2026-12-02', '2026-12-05', 'patvirtinta'),
(31, 3, 23, '2027-01-04', '2027-01-06', 'atšaukta'),
(32, 2, 25, '2027-01-24', '2027-01-30', 'patvirtinta'),
(33, 10, 28, '2026-12-15', '2026-12-22', 'patvirtinta'),
(34, 9, 22, '2026-12-12', '2026-12-16', 'patvirtinta'),
(35, 10, 28, '2026-12-03', '2026-12-08', 'patvirtinta'),
(38, 7, 21, '2026-11-18', '2026-11-20', 'patvirtinta'),
(39, 11, 21, '2026-12-01', '2026-12-05', 'patvirtinta'),
(40, 7, 21, '2026-12-07', '2026-12-14', 'patvirtinta'),
(41, 3, 21, '2026-12-15', '2026-12-17', 'patvirtinta'),
(42, 1, 21, '2027-01-01', '2027-01-10', 'patvirtinta'),
(43, 5, 21, '2027-01-12', '2027-01-16', 'patvirtinta'),
(44, 9, 21, '2027-02-02', '2027-02-05', 'patvirtinta'),
(45, 5, 21, '2027-02-08', '2027-02-17', 'patvirtinta'),
(48, 9, 22, '2026-12-17', '2026-12-20', 'patvirtinta'),
(49, 4, 22, '2026-12-22', '2026-12-28', 'patvirtinta'),
(50, 11, 22, '2027-01-01', '2027-01-09', 'patvirtinta'),
(51, 6, 22, '2027-02-03', '2027-02-11', 'patvirtinta'),
(52, 9, 22, '2027-02-13', '2027-02-18', 'patvirtinta'),
(53, 2, 23, '2026-11-03', '2026-11-11', 'patvirtinta'),
(55, 2, 23, '2026-12-01', '2026-12-04', 'patvirtinta'),
(56, 11, 23, '2026-12-19', '2026-12-25', 'patvirtinta'),
(57, 10, 23, '2027-01-01', '2027-01-05', 'patvirtinta'),
(58, 8, 23, '2027-02-03', '2027-02-09', 'patvirtinta'),
(59, 8, 23, '2027-02-13', '2027-02-18', 'patvirtinta'),
(60, 7, 24, '2026-11-01', '2026-11-10', 'patvirtinta'),
(62, 8, 24, '2026-12-03', '2026-12-06', 'patvirtinta'),
(63, 1, 24, '2026-12-09', '2026-12-14', 'patvirtinta'),
(64, 2, 24, '2027-01-03', '2027-01-11', 'patvirtinta'),
(65, 11, 24, '2027-01-14', '2027-01-20', 'patvirtinta'),
(66, 10, 24, '2027-02-03', '2027-02-10', 'patvirtinta'),
(67, 3, 24, '2027-02-12', '2027-02-16', 'patvirtinta'),
(68, 3, 25, '2026-11-01', '2026-11-04', 'patvirtinta'),
(70, 3, 25, '2026-12-01', '2026-12-10', 'patvirtinta'),
(71, 2, 25, '2026-12-12', '2026-12-16', 'patvirtinta'),
(72, 1, 25, '2026-12-20', '2026-12-22', 'patvirtinta'),
(73, 6, 25, '2027-01-10', '2027-01-15', 'patvirtinta'),
(74, 5, 25, '2027-01-19', '2027-01-21', 'patvirtinta'),
(75, 1, 25, '2027-02-01', '2027-02-04', 'patvirtinta'),
(76, 2, 25, '2027-02-07', '2027-02-10', 'patvirtinta'),
(77, 2, 25, '2027-02-12', '2027-02-18', 'patvirtinta'),
(78, 5, 26, '2026-12-01', '2026-12-10', 'patvirtinta'),
(79, 1, 26, '2027-01-19', '2027-01-25', 'patvirtinta'),
(80, 11, 26, '2027-01-28', '2027-01-30', 'patvirtinta'),
(81, 3, 26, '2027-02-02', '2027-02-10', 'patvirtinta'),
(82, 10, 26, '2027-02-13', '2027-02-17', 'patvirtinta'),
(86, 2, 27, '2026-12-08', '2026-12-11', 'patvirtinta'),
(87, 4, 27, '2026-12-13', '2026-12-17', 'patvirtinta'),
(88, 7, 27, '2026-12-21', '2026-12-23', 'patvirtinta'),
(89, 4, 27, '2027-01-02', '2027-01-07', 'patvirtinta'),
(90, 7, 27, '2027-01-11', '2027-01-19', 'patvirtinta'),
(91, 2, 27, '2027-02-02', '2027-02-06', 'patvirtinta'),
(92, 1, 27, '2027-02-07', '2027-02-14', 'patvirtinta'),
(93, 3, 28, '2026-11-04', '2026-11-08', 'patvirtinta'),
(94, 1, 28, '2026-11-09', '2026-11-16', 'patvirtinta'),
(96, 9, 28, '2027-01-30', '2027-02-01', 'patvirtinta'),
(97, 5, 28, '2027-01-03', '2027-01-10', 'patvirtinta'),
(98, 4, 28, '2027-02-02', '2027-02-06', 'patvirtinta'),
(99, 4, 28, '2027-02-09', '2027-02-15', 'patvirtinta'),
(100, 8, 28, '2027-02-18', '2027-02-20', 'patvirtinta'),
(101, 6, 29, '2026-11-01', '2026-11-05', 'patvirtinta'),
(102, 10, 29, '2026-11-09', '2026-11-13', 'patvirtinta'),
(103, 9, 29, '2026-12-03', '2026-12-12', 'patvirtinta'),
(104, 5, 29, '2026-12-13', '2026-12-17', 'patvirtinta'),
(105, 4, 29, '2027-01-24', '2027-01-27', 'patvirtinta'),
(106, 1, 29, '2027-01-28', '2027-02-01', 'patvirtinta'),
(107, 6, 29, '2027-01-03', '2027-01-07', 'patvirtinta'),
(108, 5, 29, '2027-02-01', '2027-02-04', 'patvirtinta'),
(109, 7, 29, '2027-02-08', '2027-02-17', 'patvirtinta'),
(110, 1, 30, '2026-11-03', '2026-11-06', 'patvirtinta'),
(111, 4, 30, '2026-12-07', '2026-12-10', 'patvirtinta'),
(112, 11, 30, '2026-12-13', '2026-12-18', 'patvirtinta'),
(113, 3, 30, '2027-01-14', '2027-01-18', 'patvirtinta'),
(114, 7, 30, '2027-02-03', '2027-02-07', 'patvirtinta'),
(115, 11, 30, '2027-02-09', '2027-02-18', 'patvirtinta'),
(118, 7, 31, '2026-12-02', '2026-12-07', 'patvirtinta'),
(120, 7, 31, '2027-01-02', '2027-01-07', 'patvirtinta'),
(121, 8, 31, '2027-01-08', '2027-01-16', 'patvirtinta'),
(122, 11, 31, '2027-02-03', '2027-02-08', 'patvirtinta'),
(123, 8, 31, '2027-02-09', '2027-02-12', 'patvirtinta'),
(124, 1, 31, '2027-02-15', '2027-02-19', 'patvirtinta'),
(125, 3, 31, '2027-02-22', '2027-02-24', 'patvirtinta'),
(126, 11, 32, '2026-11-01', '2026-11-09', 'patvirtinta'),
(128, 4, 32, '2026-11-18', '2026-11-20', 'patvirtinta'),
(132, 9, 32, '2027-01-14', '2027-01-19', 'patvirtinta'),
(134, 9, 32, '2027-02-09', '2027-02-13', 'patvirtinta'),
(135, 7, 32, '2027-02-17', '2027-02-21', 'patvirtinta'),
(136, 4, 33, '2026-11-03', '2026-11-07', 'patvirtinta'),
(137, 3, 33, '2026-11-08', '2026-11-13', 'patvirtinta'),
(139, 2, 33, '2026-11-21', '2026-11-23', 'laukia'),
(143, 10, 33, '2027-01-11', '2027-01-17', 'patvirtinta'),
(146, 3, 33, '2027-02-16', '2027-02-19', 'patvirtinta'),
(151, 8, 34, '2027-01-03', '2027-01-08', 'patvirtinta'),
(153, 6, 34, '2027-01-18', '2027-01-22', 'patvirtinta'),
(155, 6, 34, '2027-02-11', '2027-02-16', 'patvirtinta'),
(156, 2, 34, '2027-02-20', '2027-02-23', 'patvirtinta'),
(158, 10, 35, '2026-11-13', '2026-11-16', 'patvirtinta'),
(159, 10, 35, '2026-11-19', '2026-11-24', 'laukia'),
(161, 3, 35, '2026-12-12', '2026-12-15', 'patvirtinta'),
(162, 3, 35, '2026-12-19', '2026-12-24', 'patvirtinta'),
(164, 9, 35, '2027-01-10', '2027-01-13', 'patvirtinta'),
(165, 8, 35, '2027-01-17', '2027-01-21', 'patvirtinta'),
(168, 4, 35, '2027-02-17', '2027-02-19', 'patvirtinta'),
(179, 10, 37, '2026-11-02', '2026-11-09', 'patvirtinta'),
(182, 10, 37, '2026-12-09', '2026-12-14', 'patvirtinta'),
(183, 5, 37, '2026-12-18', '2026-12-26', 'patvirtinta'),
(186, 3, 37, '2027-01-18', '2027-01-22', 'patvirtinta'),
(189, 5, 37, '2027-02-17', '2027-02-19', 'patvirtinta'),
(190, 5, 38, '2026-11-02', '2026-11-09', 'patvirtinta'),
(191, 7, 38, '2026-11-10', '2026-11-17', 'patvirtinta'),
(193, 7, 38, '2026-12-15', '2026-12-21', 'patvirtinta'),
(196, 2, 38, '2027-01-20', '2027-01-23', 'patvirtinta'),
(199, 9, 39, '2026-11-01', '2026-11-10', 'patvirtinta'),
(200, 2, 39, '2026-11-12', '2026-11-17', 'patvirtinta'),
(201, 4, 39, '2026-12-01', '2026-12-04', 'patvirtinta'),
(203, 1, 39, '2026-12-17', '2026-12-19', 'patvirtinta'),
(204, 3, 39, '2027-01-02', '2027-01-06', 'patvirtinta'),
(205, 4, 39, '2027-01-07', '2027-01-12', 'patvirtinta'),
(206, 5, 39, '2027-01-16', '2027-01-19', 'patvirtinta'),
(207, 7, 39, '2027-01-20', '2027-01-22', 'patvirtinta'),
(211, 4, 40, '2026-11-08', '2026-11-15', 'patvirtinta'),
(215, 6, 40, '2026-12-18', '2026-12-23', 'patvirtinta'),
(218, 9, 40, '2027-01-19', '2027-01-22', 'patvirtinta'),
(222, 11, 41, '2026-11-09', '2026-11-16', 'patvirtinta'),
(227, 11, 41, '2027-01-20', '2027-01-24', 'patvirtinta'),
(235, 4, 42, '2026-12-19', '2026-12-22', 'patvirtinta'),
(237, 11, 42, '2027-01-10', '2027-01-13', 'patvirtinta'),
(242, 9, 43, '2026-11-10', '2026-11-16', 'patvirtinta'),
(244, 8, 43, '2026-12-15', '2026-12-20', 'patvirtinta'),
(245, 1, 43, '2026-12-23', '2026-12-25', 'patvirtinta'),
(248, 5, 43, '2027-01-21', '2027-01-25', 'patvirtinta'),
(252, 8, 44, '2026-11-11', '2026-11-14', 'patvirtinta'),
(264, 5, 45, '2026-11-18', '2026-11-21', 'patvirtinta'),
(269, 2, 45, '2027-01-12', '2027-01-15', 'patvirtinta'),
(273, 1, 45, '2027-02-19', '2027-02-22', 'patvirtinta'),
(288, 9, 47, '2027-01-03', '2027-01-06', 'patvirtinta'),
(294, 1, 48, '2026-11-06', '2026-11-09', 'patvirtinta'),
(313, 11, 49, '2027-02-19', '2027-02-23', 'patvirtinta'),
(316, 9, 50, '2026-11-18', '2026-11-21', 'patvirtinta'),
(318, 11, 50, '2026-12-06', '2026-12-11', 'patvirtinta'),
(324, 6, 50, '2027-02-18', '2027-02-22', 'patvirtinta'),
(333, 3, 51, '2027-01-22', '2027-01-24', 'patvirtinta'),
(336, 3, 51, '2027-02-19', '2027-02-21', 'patvirtinta'),
(342, 3, 52, '2026-12-17', '2026-12-19', 'patvirtinta'),
(370, 4, 54, '2027-02-15', '2027-02-17', 'patvirtinta'),
(384, 8, 56, '2026-12-20', '2026-12-22', 'patvirtinta'),
(390, 4, 56, '2027-02-20', '2027-02-23', 'patvirtinta'),
(407, 6, 58, '2026-12-27', '2026-12-29', 'patvirtinta'),
(413, 6, 59, '2026-11-07', '2026-11-10', 'patvirtinta'),
(416, 4, 59, '2026-12-10', '2026-12-13', 'patvirtinta'),
(425, 6, 60, '2026-12-08', '2026-12-11', 'patvirtinta'),
(438, 7, 61, '2027-01-08', '2027-01-11', 'patvirtinta'),
(440, 4, 61, '2027-01-22', '2027-01-24', 'patvirtinta'),
(447, 9, 62, '2026-12-21', '2026-12-23', 'patvirtinta'),
(449, 10, 62, '2027-01-07', '2027-01-11', 'patvirtinta'),
(456, 5, 63, '2026-11-21', '2026-11-24', 'patvirtinta'),
(483, 10, 65, '2027-02-17', '2027-02-20', 'patvirtinta'),
(489, 8, 66, '2026-12-22', '2026-12-25', 'patvirtinta'),
(508, 8, 68, '2026-11-22', '2026-11-25', 'patvirtinta'),
(515, 9, 68, '2027-02-18', '2027-02-23', 'patvirtinta'),
(519, 5, 69, '2026-12-10', '2026-12-13', 'patvirtinta'),
(557, 6, 72, '2027-01-07', '2027-01-10', 'patvirtinta'),
(568, 1, 73, '2027-01-17', '2027-01-19', 'patvirtinta'),
(573, 11, 74, '2026-11-19', '2026-11-21', 'patvirtinta'),
(578, 6, 74, '2027-01-24', '2027-01-26', 'patvirtinta'),
(593, 5, 75, '2027-02-20', '2027-02-23', 'patvirtinta'),
(613, 3, 78, '2026-11-13', '2026-11-16', 'patvirtinta'),
(614, 4, 78, '2026-11-20', '2026-11-22', 'laukia'),
(633, 1, 80, '2026-12-14', '2026-12-17', 'patvirtinta'),
(641, 5, 81, '2026-11-10', '2026-11-13', 'patvirtinta'),
(650, 10, 81, '2027-02-20', '2027-02-22', 'patvirtinta'),
(653, 7, 82, '2026-11-20', '2026-11-22', 'laukia'),
(667, 10, 83, '2027-01-17', '2027-01-19', 'patvirtinta'),
(679, 10, 84, '2027-02-10', '2027-02-13', 'patvirtinta'),
(732, 4, 89, '2027-02-06', '2027-02-09', 'patvirtinta'),
(744, 7, 64, '2027-02-21', '2027-02-23', 'patvirtinta'),
(746, 8, 47, '2027-01-23', '2027-01-25', 'patvirtinta'),
(747, 10, 59, '2026-12-28', '2026-12-30', 'patvirtinta'),
(750, 4, 78, '2027-01-28', '2027-01-30', 'patvirtinta'),
(751, 7, 23, '2027-02-24', '2027-02-25', 'patvirtinta'),
(752, 2, 24, '2027-02-18', '2027-02-19', 'patvirtinta'),
(753, 8, 27, '2027-02-27', '2027-02-28', 'patvirtinta'),
(754, 1, 38, '2027-02-27', '2027-02-28', 'patvirtinta'),
(755, 2, 47, '2027-02-23', '2027-02-24', 'patvirtinta'),
(756, 3, 54, '2027-02-21', '2027-02-22', 'patvirtinta'),
(757, 11, 66, '2027-02-18', '2027-02-19', 'patvirtinta'),
(759, 2, 77, '2027-02-24', '2027-02-25', 'patvirtinta'),
(760, 6, 89, '2027-02-22', '2027-02-23', 'patvirtinta');

-- ----------------------------------------------------------------
-- Saskaitos (94 eil.) — sąskaita kuriama tik 'patvirtinta'/'vykdoma'/'užbaigta' užsakymams (ne 'laukiama'/'atšaukta').
-- ----------------------------------------------------------------

INSERT INTO `Saskaitos` (`uzsakymo_id`, `suma`, `saskaitos_data`) VALUES
(1, 400.00, '2025-11-01 11:45:00'),
(2, 165.00, '2025-11-01 17:15:00'),
(3, 490.00, '2025-11-10 11:45:00'),
(4, 175.00, '2025-11-11 18:30:00'),
(5, 400.00, '2025-11-12 15:30:00'),
(6, 270.00, '2025-11-12 18:00:00'),
(7, 210.00, '2025-11-23 15:30:00'),
(9, 150.00, '2025-12-01 18:15:00'),
(10, 385.00, '2025-12-06 09:45:00'),
(12, 240.00, '2025-12-11 13:30:00'),
(13, 630.00, '2025-12-13 18:45:00'),
(16, 385.00, '2025-12-20 12:45:00'),
(18, 250.00, '2025-12-26 12:15:00'),
(19, 385.00, '2026-01-03 14:45:00'),
(20, 700.00, '2026-01-07 09:15:00'),
(21, 450.00, '2026-01-08 14:30:00'),
(22, 100.00, '2026-01-15 17:30:00'),
(23, 630.00, '2026-01-17 12:00:00'),
(24, 160.00, '2026-01-19 18:45:00'),
(26, 560.00, '2026-01-25 12:00:00'),
(27, 630.00, '2026-01-26 17:00:00'),
(28, 450.00, '2026-01-29 17:45:00'),
(29, 600.00, '2026-02-02 12:15:00'),
(30, 900.00, '2026-02-03 17:30:00'),
(31, 120.00, '2026-02-03 11:15:00'),
(33, 540.00, '2026-02-06 17:30:00'),
(37, 500.00, '2026-02-23 18:15:00'),
(38, 315.00, '2026-03-04 18:00:00'),
(40, 135.00, '2026-03-11 18:00:00'),
(42, 105.00, '2026-03-14 12:45:00'),
(43, 770.00, '2026-03-20 08:30:00'),
(45, 120.00, '2026-03-26 10:00:00'),
(46, 360.00, '2026-03-27 12:30:00'),
(47, 225.00, '2026-03-28 14:15:00'),
(49, 350.00, '2026-04-08 11:15:00'),
(50, 200.00, '2026-04-09 16:30:00'),
(51, 700.00, '2026-04-10 16:30:00'),
(52, 770.00, '2026-04-12 10:30:00'),
(53, 420.00, '2026-04-15 15:30:00'),
(54, 180.00, '2026-04-18 13:00:00'),
(55, 450.00, '2026-04-20 15:00:00'),
(56, 135.00, '2026-04-22 10:15:00'),
(57, 630.00, '2026-04-26 18:45:00'),
(58, 630.00, '2026-05-09 16:30:00'),
(59, 600.00, '2026-05-09 09:45:00'),
(61, 500.00, '2026-05-12 08:30:00'),
(62, 240.00, '2026-05-16 16:00:00'),
(63, 700.00, '2026-05-20 15:30:00'),
(65, 385.00, '2026-05-23 18:30:00'),
(66, 400.00, '2026-05-23 17:45:00'),
(67, 360.00, '2026-05-27 18:30:00'),
(68, 560.00, '2026-05-30 09:15:00'),
(69, 250.00, '2026-06-02 15:00:00'),
(71, 770.00, '2026-06-14 17:30:00'),
(72, 90.00, '2026-06-20 17:15:00'),
(73, 180.00, '2026-06-21 18:00:00'),
(74, 600.00, '2026-06-25 18:45:00'),
(75, 300.00, '2026-06-25 12:45:00'),
(76, 315.00, '2026-06-28 09:15:00'),
(77, 500.00, '2026-06-30 08:00:00'),
(78, 280.00, '2026-07-01 12:45:00'),
(79, 275.00, '2026-07-07 09:00:00'),
(80, 270.00, '2026-07-08 11:15:00'),
(81, 70.00, '2026-07-11 14:45:00'),
(83, 210.00, '2026-07-14 13:45:00'),
(84, 350.00, '2026-07-19 17:15:00'),
(85, 210.00, '2026-07-20 14:00:00'),
(86, 540.00, '2026-07-24 15:45:00'),
(87, 90.00, '2026-07-27 12:00:00'),
(88, 180.00, '2026-08-02 13:15:00'),
(89, 60.00, '2026-08-04 15:45:00'),
(90, 180.00, '2026-08-04 11:30:00'),
(91, 120.00, '2026-08-06 09:30:00'),
(92, 630.00, '2026-08-08 16:30:00'),
(93, 350.00, '2026-08-09 08:45:00'),
(95, 630.00, '2026-08-10 12:15:00'),
(96, 600.00, '2026-08-14 09:45:00'),
(97, 350.00, '2026-08-17 09:15:00'),
(100, 210.00, '2026-09-07 18:00:00'),
(101, 700.00, '2026-09-10 08:30:00'),
(103, 300.00, '2026-09-16 11:15:00'),
(104, 700.00, '2026-09-23 17:15:00'),
(105, 90.00, '2026-09-25 09:15:00'),
(106, 150.00, '2026-09-30 17:15:00'),
(107, 240.00, '2026-10-01 11:30:00'),
(109, 180.00, '2026-10-08 10:00:00'),
(110, 330.00, '2026-10-09 12:15:00'),
(111, 700.00, '2026-10-13 10:30:00'),
(112, 275.00, '2026-10-16 10:00:00'),
(113, 300.00, '2026-10-18 18:00:00'),
(114, 700.00, '2026-10-18 10:00:00'),
(115, 420.00, '2026-10-19 13:15:00'),
(116, 180.00, '2026-10-20 17:30:00'),
(118, 400.00, '2026-10-25 08:15:00');

-- ----------------------------------------------------------------
-- Pokalbiai / Pokalbio_Zinutes / Pokalbio_Pastabos — pirmieji 6 pokalbiai rankomis parašyti taip, kad apimtų VISAS 4 busenas ir visas 6 kategorijas (žr. backend app/services/support_service.py busenų taisykles), likę 12 sugeneruoti, kad modulis atrodytų kaip metus veikiančios aptarnavimo eilės.
-- ----------------------------------------------------------------

INSERT INTO `Pokalbiai` (
    `kliento_id`, `darbuotojo_id`, `tema`, `kategorija`, `busena`, `rezervacijos_id`,
    `sprendimo_santrauka`, `kliento_paskutinis_matytas`, `darbuotojo_paskutinis_matytas`,
    `sukurimo_data`, `atnaujinimo_data`
) VALUES
(1, 5,    'Klausimas dėl rezervacijos pratęsimo',       'rezervacija',           'isspresta',        5,
    'Rezervacija pratęsta telefonu 2 dienoms, klientas informuotas apie 80€ papildomą mokestį.', 4, 4,
    '2026-05-21 09:00:00', '2026-05-21 09:40:00'),
(2, 9,    'Noriu pakeisti atsiėmimo vietą',              'atsiemimas_grazinimas','laukiama_kliento', 13,
    NULL, 1, 2,
    '2026-10-19 11:15:00', '2026-10-19 11:50:00'),
(3, NULL, 'Neveikia kondicionierius automobilyje',       'automobilis',           'atvira',           7,
    NULL, 1, NULL,
    '2026-10-20 16:30:00', '2026-10-20 16:30:00'),
(5, 1,    'Klausimas dėl sąskaitos sumos',                'saskaita',              'sprendziama',      22,
    NULL, 2, 2,
    '2026-10-20 10:00:00', '2026-10-20 10:30:00'),
(7, 10,   'Kaip pakeisti telefono numerį paskyroje?',    'paskyra',               'isspresta',        NULL,
    'Klientas pats pasikeitė telefono numerį paskyros profilio skiltyje.', 3, 3,
    '2026-06-10 16:00:00', '2026-06-10 16:20:00'),
(1, NULL, 'Ar taikomi nuolaidų kodai nuolatiniams klientams?', 'kita',             'atvira',           NULL,
    NULL, 1, NULL,
    '2026-10-20 18:10:00', '2026-10-20 18:10:00'),
(2, 9, 'Pamirstas slaptazodis', 'paskyra', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (pamirstas slaptazodis).', 2, 2, '2026-01-01 13:00:00', '2026-01-01 15:00:00'),
(10, 10, 'Bendras klausimas apie nuomos sąlygas', 'kita', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (bendras klausimas apie nuomos sąlygas).', 2, 2, '2026-02-04 15:00:00', '2026-02-05 10:00:00'),
(6, 9, 'Ar galima pakeisti rezervacijos datą?', 'rezervacija', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (ar galima pakeisti rezervacijos datą?).', 3, 3, '2026-02-21 09:00:00', '2026-02-22 17:00:00'),
(2, 9, 'Pamirstas slaptazodis', 'paskyra', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (pamirstas slaptazodis).', 2, 2, '2026-03-23 16:00:00', '2026-03-24 02:00:00'),
(7, 2, 'Sąskaita įmonės vardu', 'saskaita', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (sąskaita įmonės vardu).', 2, 2, '2026-04-12 09:00:00', '2026-04-12 17:00:00'),
(3, 5, 'Klausimas apie automobilio komplektaciją', 'automobilis', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (klausimas apie automobilio komplektaciją).', 2, 2, '2026-04-19 13:00:00', '2026-04-19 17:00:00'),
(2, 2, 'Klausimas apie automobilio komplektaciją', 'automobilis', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (klausimas apie automobilio komplektaciją).', 2, 2, '2026-04-27 10:00:00', '2026-04-28 09:00:00'),
(4, 9, 'Pamirstas slaptazodis', 'paskyra', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (pamirstas slaptazodis).', 2, 2, '2026-05-10 08:00:00', '2026-05-11 04:00:00'),
(4, 3, 'Ar galima pakeisti rezervacijos datą?', 'rezervacija', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (ar galima pakeisti rezervacijos datą?).', 3, 3, '2026-07-02 12:00:00', '2026-07-03 07:00:00'),
(10, 3, 'Vėlavimas atsiimant automobilį', 'atsiemimas_grazinimas', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (vėlavimas atsiimant automobilį).', 2, 2, '2026-07-05 10:00:00', '2026-07-05 13:00:00'),
(1, 7, 'Vėlavimas atsiimant automobilį', 'atsiemimas_grazinimas', 'isspresta', NULL, 'Klausimas išspręstas pokalbio metu (vėlavimas atsiimant automobilį).', 2, 2, '2026-08-17 14:00:00', '2026-08-17 20:00:00'),
(7, NULL, 'Ar galima pakeisti rezervacijos datą?', 'rezervacija', 'atvira', NULL, NULL, 1, NULL, '2026-10-19 15:00:00', '2026-10-19 15:00:00');

INSERT INTO `Pokalbio_Zinutes` (
    `pokalbio_id`, `autoriaus_tipas`, `kliento_id`, `darbuotojo_id`, `tekstas`, `sukurimo_data`
) VALUES
(1, 'klientas',    1,    NULL, 'Sveiki, galėčiau prašyti pratęsti rezervaciją dar 2 dienomis?',                    '2026-05-21 09:00:00'),
(1, 'darbuotojas', NULL, 5,    'Sveiki, taip, galime pratęsti. Papildomos 2 dienos kainuotų 80€. Ar patvirtinate?', '2026-05-21 09:20:00'),
(1, 'klientas',    1,    NULL, 'Taip, prašau patvirtinti.',                                                        '2026-05-21 09:35:00'),
(1, 'darbuotojas', NULL, 5,    'Patvirtinta, rezervacija atnaujinta. Iki pasimatymo!',                             '2026-05-21 09:40:00'),
(2, 'klientas',    2,    NULL, 'Ar galima automobilį atsiimti Kaune, o grąžinti Vilniuje?',                        '2026-10-19 11:15:00'),
(2, 'darbuotojas', NULL, 9,    'Automobilis grąžinamas tame pačiame padalinyje. Galime pasiūlyti automobilį Vilniuje. Ar tiktų?',           '2026-10-19 11:50:00'),
(3, 'klientas',    3,    NULL, 'Sveiki, automobilyje neveikia kondicionierius, ar galite patikrinti?',             '2026-10-20 16:30:00'),
(4, 'klientas',    5,    NULL, 'Sąskaitoje suma 200€, bet man buvo žadėta 180€ su nuolaida. Kodėl skirtumas?',     '2026-10-20 10:00:00'),
(4, 'darbuotojas', NULL, 1,    'Patikrinsiu su buhalterija ir atsakysiu artimiausiu metu.',                        '2026-10-20 10:30:00'),
(5, 'klientas',    7,    NULL, 'Sveiki, kaip galėčiau pasikeisti telefono numerį paskyroje?',                     '2026-06-10 16:00:00'),
(5, 'darbuotojas', NULL, 10,   'Sveiki, tai galite padaryti patys - paskyros puslapyje, skiltyje "Profilis".',     '2026-06-10 16:10:00'),
(5, 'klientas',    7,    NULL, 'Ačiū, radau, pavyko!',                                                             '2026-06-10 16:20:00'),
(6, 'klientas',    1,    NULL, 'Ar turite nuolaidų kodų nuolatiniams klientams?',                                  '2026-10-20 18:10:00'),
(7, 'klientas', 2, NULL, 'Nepavyksta prisijungti, ar galite atstatyti slaptažodį?', '2026-01-01 13:00:00'),
(7, 'darbuotojas', NULL, 9, 'Prisijungimo atstatymas galimas per nuorodą Pamiršau slaptažodį prisijungimo lange.', '2026-01-01 15:00:00'),
(8, 'klientas', 10, NULL, 'Koks minimalus vairuotojo amžius nuomai?', '2026-02-04 15:00:00'),
(8, 'darbuotojas', NULL, 10, 'Vairuotojas turi būti sulaukęs 18 metų ir turėti galiojantį vairuotojo pažymėjimą.', '2026-02-05 10:00:00'),
(9, 'klientas', 6, NULL, 'Sveiki, norėčiau pakeisti rezervacijos datą savaitei vėliau, ar įmanoma?', '2026-02-21 09:00:00'),
(9, 'darbuotojas', NULL, 9, 'Sveiki, taip, galime perkelti datą be papildomo mokesčio, jei automobilis laisvas.', '2026-02-22 04:00:00'),
(9, 'klientas', 6, NULL, 'Puiku, dėkoju!', '2026-02-22 17:00:00'),
(10, 'klientas', 2, NULL, 'Nepavyksta prisijungti, ar galite atstatyti slaptažodį?', '2026-03-23 16:00:00'),
(10, 'darbuotojas', NULL, 9, 'Prisijungimo atstatymas galimas per nuorodą Pamiršau slaptažodį prisijungimo lange.', '2026-03-24 02:00:00'),
(11, 'klientas', 7, NULL, 'Ar galite išrašyti sąskaitą įmonės vardu, ne asmeniui?', '2026-04-12 09:00:00'),
(11, 'darbuotojas', NULL, 2, 'Taip, atsiųskite įmonės rekvizitus ir perrašysime sąskaitą.', '2026-04-12 17:00:00'),
(12, 'klientas', 3, NULL, 'Ar automobilyje yra navigacija?', '2026-04-19 13:00:00'),
(12, 'darbuotojas', NULL, 5, 'Komplektacija nurodyta kiekvieno automobilio puslapyje.', '2026-04-19 17:00:00'),
(13, 'klientas', 2, NULL, 'Ar automobilyje yra navigacija?', '2026-04-27 10:00:00'),
(13, 'darbuotojas', NULL, 2, 'Komplektacija nurodyta kiekvieno automobilio puslapyje.', '2026-04-28 09:00:00'),
(14, 'klientas', 4, NULL, 'Nepavyksta prisijungti, ar galite atstatyti slaptažodį?', '2026-05-10 08:00:00'),
(14, 'darbuotojas', NULL, 9, 'Prisijungimo atstatymas galimas per nuorodą Pamiršau slaptažodį prisijungimo lange.', '2026-05-11 04:00:00'),
(15, 'klientas', 4, NULL, 'Sveiki, norėčiau pakeisti rezervacijos datą savaitei vėliau, ar įmanoma?', '2026-07-02 12:00:00'),
(15, 'darbuotojas', NULL, 3, 'Sveiki, taip, galime perkelti datą be papildomo mokesčio, jei automobilis laisvas.', '2026-07-02 21:00:00'),
(15, 'klientas', 4, NULL, 'Puiku, dėkoju!', '2026-07-03 07:00:00'),
(16, 'klientas', 10, NULL, 'Atvyksiu pusvalandžiu vėliau nei sutarta, ar tai problema?', '2026-07-05 10:00:00'),
(16, 'darbuotojas', NULL, 3, 'Ne, pusvalandžio vėlavimas visiškai priimtinas, lauksime.', '2026-07-05 13:00:00'),
(17, 'klientas', 1, NULL, 'Atvyksiu pusvalandžiu vėliau nei sutarta, ar tai problema?', '2026-08-17 14:00:00'),
(17, 'darbuotojas', NULL, 7, 'Ne, pusvalandžio vėlavimas visiškai priimtinas, lauksime.', '2026-08-17 20:00:00'),
(18, 'klientas', 7, NULL, 'Sveiki, norėčiau pakeisti rezervacijos datą savaitei vėliau, ar įmanoma?', '2026-10-19 15:00:00');

-- Vidinė pastaba prie 4-ojo pokalbio (sąskaitos ginčas) - matoma TIK darbuotojams.
INSERT INTO `Pokalbio_Pastabos` (`pokalbio_id`, `darbuotojo_id`, `tekstas`, `sukurimo_data`) VALUES
(4, 1, 'Patikrinau - nuolaidos kodas nebuvo pritaikytas sistemoje per klaidą, reikia rankiniu būdu perskaičiuoti sąskaitą.', '2026-10-20 10:35:00');

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------
-- Datos pastumiamos iki įkėlimo dienos, kad demonstracija bet kada atrodytų kaip šiandien veikianti įmonė.
-- Aukščiau įrašytų duomenų „šiandien“: 2026-10-21 (užsakymai, sąskaitos, pokalbiai, automobiliai) ir 2026-11-18 (rezervacijos).
-- ----------------------------------------------------------------

SET @senas_saugus_rezimas = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;
SET @dienos = DATEDIFF(CURDATE(), '2026-10-21');
SET @rezervaciju_dienos = DATEDIFF(CURDATE(), '2026-11-18');

UPDATE `Klientai` SET `registracijos_data` = `registracijos_data` + INTERVAL @dienos DAY;
UPDATE `Automobiliai` SET `technikines_galiojimas` = `technikines_galiojimas` + INTERVAL @dienos DAY;
UPDATE `Uzsakymai` SET
  `nuomos_data` = `nuomos_data` + INTERVAL @dienos DAY,
  `grazinimo_data` = `grazinimo_data` + INTERVAL @dienos DAY;
-- Būsimo užsakymo sąskaita išrašyta iš anksto, todėl jos data – ne vėlesnė nei dabar.
UPDATE `Saskaitos` SET `saskaitos_data` = LEAST(`saskaitos_data` + INTERVAL @dienos DAY, NOW());
UPDATE `Pokalbiai` SET
  `sukurimo_data` = `sukurimo_data` + INTERVAL @dienos DAY,
  `atnaujinimo_data` = `atnaujinimo_data` + INTERVAL @dienos DAY;
UPDATE `Pokalbio_Zinutes` SET `sukurimo_data` = `sukurimo_data` + INTERVAL @dienos DAY;
UPDATE `Pokalbio_Pastabos` SET `sukurimo_data` = `sukurimo_data` + INTERVAL @dienos DAY;
UPDATE `Rezervavimas` SET
  `rezervacijos_pradzia` = `rezervacijos_pradzia` + INTERVAL @rezervaciju_dienos DAY,
  `rezervacijos_pabaiga` = `rezervacijos_pabaiga` + INTERVAL @rezervaciju_dienos DAY;

-- Nelieka praeityje pamirštų rezervacijų: nepatvirtintų laiku ir prasidėjusių, bet neišduotų.
DELETE FROM `Rezervavimas`
WHERE `rezervacijos_pradzia` < CURDATE()
  AND (`busena` = 'laukia' OR (`busena` = 'patvirtinta' AND `rezervacijos_pabaiga` >= CURDATE()))
  AND `rezervacijos_id` NOT IN (SELECT `rezervacijos_id` FROM `Pokalbiai` WHERE `rezervacijos_id` IS NOT NULL);

-- Darbuotojo patvirtinimo laukia tik artimiausios savaitės rezervacijos, tolimesnės jau patvirtintos.
UPDATE `Rezervavimas` SET `busena` = 'patvirtinta'
WHERE `busena` = 'laukia' AND `rezervacijos_pradzia` > CURDATE() + INTERVAL 7 DAY;

-- Rezervacija nepersidengia su to paties automobilio aktyvia nuoma.
DELETE r FROM `Rezervavimas` r
JOIN `Uzsakymai` u ON u.`automobilio_id` = r.`automobilio_id`
  AND u.`uzsakymo_busena` IN ('laukiama', 'patvirtinta', 'vykdoma')
  AND u.`nuomos_data` < r.`rezervacijos_pabaiga` AND r.`rezervacijos_pradzia` < u.`grazinimo_data`
WHERE r.`busena` <> 'atšaukta'
  AND r.`rezervacijos_id` NOT IN (SELECT `rezervacijos_id` FROM `Pokalbiai` WHERE `rezervacijos_id` IS NOT NULL);

-- Prasidėjęs patvirtintas užsakymas jau išduotas klientui.
UPDATE `Uzsakymai` SET `uzsakymo_busena` = 'vykdoma'
WHERE `uzsakymo_busena` = 'patvirtinta' AND `nuomos_data` < CURDATE() AND `grazinimo_data` >= CURDATE();

-- Išnuomoti rodomi tik tie automobiliai, kuriuos šiuo metu turi klientas.
UPDATE `Automobiliai` SET `automobilio_statusas` = 'laisvas' WHERE `automobilio_statusas` = 'isnuomotas';
UPDATE `Automobiliai` SET `automobilio_statusas` = 'isnuomotas'
WHERE `automobilio_id` IN (SELECT `automobilio_id` FROM `Uzsakymai` WHERE `uzsakymo_busena` = 'vykdoma');

SET SQL_SAFE_UPDATES = @senas_saugus_rezimas;
