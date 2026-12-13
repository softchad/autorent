-- 007: sąskaita išsaugo viską, kas joje išspausdinama, todėl vėliau pakeistas užsakymas jos nebekeičia.

-- Iš kurios rezervacijos sukurtas užsakymas (NULL – užsakymas be rezervacijos arba sukurtas prieš šį pakeitimą).
-- Reikalinga, kad sąskaitoje papildomos paslaugos būtų išvardytos atskirai.
ALTER TABLE `Uzsakymai`
  ADD COLUMN `rezervacijos_id` INTEGER NULL,
  ADD CONSTRAINT `fk_uzsakymai_rezervacija` FOREIGN KEY (`rezervacijos_id`)
    REFERENCES `Rezervavimas` (`rezervacijos_id`) ON DELETE SET NULL;

-- Pardavėjas, automobilis, laikotarpis, eilutės ir priimtos sąlygos išrašymo momentu.
-- NULL – sąskaita išrašyta prieš šį pakeitimą; jos turinys sudaromas iš dabartinio užsakymo.
ALTER TABLE `Saskaitos`
  ADD COLUMN `duomenys` JSON NULL;
