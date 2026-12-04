-- Darbuotojo įrašyta atšaukimo priežastis matoma tik darbuotojų portale.
ALTER TABLE `Rezervavimas`
  ADD COLUMN `atsaukimo_priezastis` VARCHAR(500) NULL;
