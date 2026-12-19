# AutoRent

Automobilių nuomos sistema su vieša svetaine, darbuotojų portalu ir mobiliąja programėle. Visos trys sąsajos naudoja bendrą FastAPI API ir MySQL duomenų bazę.

## Ekrano vaizdai

### Mobilioji programėlė

| Katalogas | Automobilio informacija | Rezervavimo patvirtinimas |
|:---:|:---:|:---:|
| <img src="docs/ekrano_nuotraukos/mobile/01-katalogas.png" alt="Automobilių katalogas" width="230"> | <img src="docs/ekrano_nuotraukos/mobile/03-automobilio-zemelapis.png" alt="Automobilis ir paėmimo vieta žemėlapyje" width="230"> | <img src="docs/ekrano_nuotraukos/mobile/08-patvirtinimas.png" alt="Laikymo laikmatis, rezervacijos duomenys ir kaina" width="230"> |
| Rezervacijos | Rezervacijos eiga | Pagalbos pokalbis |
| <img src="docs/ekrano_nuotraukos/mobile/10-rezervacijos.png" alt="Esamos ir buvusios rezervacijos" width="230"> | <img src="docs/ekrano_nuotraukos/mobile/11-rezervacijos-detale.png" alt="Rezervacijos laiko juosta" width="230"> | <img src="docs/ekrano_nuotraukos/mobile/15-pokalbis.png" alt="Kliento ir darbuotojo susirašinėjimas" width="230"> |

[Visi programėlės vaizdai](docs/ekrano_nuotraukos/mobile/) (Android emuliatorius, demonstraciniai duomenys).

### Svetainė ir darbuotojų portalas

| Viešas katalogas | Kliento rezervacijos |
|---|---|
| ![Svetainės automobilių katalogas](docs/ekrano_nuotraukos/04_automobiliu_katalogas.png) | ![Kliento rezervacijos](docs/ekrano_nuotraukos/09_kliento_rezervacijos.png) |
| Darbuotojų informacinis skydelis | Rezervacijų valdymas |
| ![Darbuotojų informacinis skydelis](docs/ekrano_nuotraukos/15_informacinis_skydelis.png) | ![Rezervacijų valdymas](docs/ekrano_nuotraukos/16_rezervaciju_valdymas.png) |

[Visi svetainės ir portalo vaizdai](docs/ekrano_nuotraukos/).

## Sistemos dalys

| Dalis | Pagrindinės funkcijos |
|---|---|
| **Vieša svetainė** | Paieška, filtrai, žemėlapis, užimtumas, rezervavimas su 10 min. laikymu, papildomomis paslaugomis ir sąlygų priėmimu, kliento paskyra, rezervacijų eiga, atšaukimas, pagalbos pokalbiai, prisijungimas el. paštu ir slaptažodžiu arba per Google (GitHub prisijungimas skirtas tik darbuotojų portalui). |
| **Mobilioji programėlė** | Registracija, katalogas, paėmimo vieta žemėlapyje, užimtumo kalendorius, paslaugos, serverio kaina, laikymas su laikmačiu, patvirtinimas, rezervacijų istorija ir eiga, atšaukimas, profilis ir žinutės. |
| **Darbuotojų portalas** | Automobiliai, klientai, darbuotojai, rezervacijų patvirtinimas ir atšaukimas, pavertimas užsakymu, nuomos būsenos, sąskaitų PDF, pagalbos pokalbiai. |
| **Serveris** | Autentifikacija, vaidmenų teisės, užimtumas, rezervavimo ir atšaukimo taisyklės, kainos skaičiavimas, sąlygų versijos, pakartotinių patvirtinimų atpažinimas. |

Atšaukimo taisyklės: likus bent 48 valandoms – nemokamai; vėliau – per padalinį. Su papildoma paslauga „Lankstus atšaukimas“ klientas gali atšaukti pats iki paėmimo, o paslaugos kaina tampa atšaukimo mokesčiu.

| Sritis | Technologijos |
|---|---|
| Serveris | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, PyMySQL, slowapi |
| Svetainė ir portalas | Next.js 15, React 19, TypeScript, Tailwind CSS, Redux Toolkit / RTK Query |
| Programėlė | Expo SDK 58, React Native, Expo Router, SecureStore |
| Žemėlapiai | Leaflet, MapLibre, OpenFreeMap / OpenStreetMap, Nominatim (per serverį) |
| Patikros | pytest, Vitest, Jest, TypeScript, ESLint, Ruff, GitHub Actions |

## Greitas paleidimas

Reikia Python 3.12, Node.js 22 (nuo 22.13) arba 24 ir MySQL 8/9. Komandos – PowerShell, kiekviena dalis atskirame terminale. Kiekvieną dalį pradėkite iš repozitorijos šaknies.

1. **Duomenų bazė.** Sukurkite tuščią bazę ir įvykdykite [schema.sql](database/schema.sql) (jau apima migracijas 001–007), [seed.sql](database/seed.sql) (demonstraciniai duomenys; išvalo lenteles, o datas pritaiko įkėlimo dienai) ir [triggers.sql](database/triggers.sql) (kiekvieną `CREATE TRIGGER … END` bloką atskirai). Senesnei bazei taikykite tik trūkstamas [migracijas](database/migrations/).
   ```powershell
   mysql -u root -p -e "CREATE DATABASE autorent CHARACTER SET utf8mb4"
   cmd /c "mysql -u root -p --default-character-set=utf8mb4 autorent < database\schema.sql"
   cmd /c "mysql -u root -p --default-character-set=utf8mb4 autorent < database\seed.sql"
   ```
   Po to `triggers.sql` blokus įvykdykite „MySQL Workbench“ programoje. SQL failų neperduokite per `Get-Content … | mysql`: „Windows PowerShell“ 5.1 sugadina lietuviškas raides.
2. **Serveris.**
   ```powershell
   cd backend
   py -3.12 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   Copy-Item .env.example .env   # užpildykite; failas turi būti be lietuviškų raidžių (ASCII)
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
3. **Svetainė ir portalas.**
   ```powershell
   cd frontend
   npm ci
   Copy-Item .env.local.example .env.local
   npm run dev
   ```
4. **Programėlė.**
   ```powershell
   cd mobile
   npm ci
   Copy-Item .env.example .env   # Android emuliatoriui: EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
   npm start
   ```

Serverio API dokumentacija – [localhost:8000/docs](http://localhost:8000/docs), svetainė – [localhost:3000](http://localhost:3000), portalas – [localhost:3000/login](http://localhost:3000/login). Programėlei Expo terminale paspauskite `a` (Android emuliatorius) arba nuskaitykite QR kodą su Expo Go.

Demonstracinės paskyros: administratorius `admin@autorent.lt` / `Admin123!`, klientas `x@x.lt` / `x`.

### Aplinkos kintamieji

| Failas | Ką nustatyti |
|---|---|
| [backend/.env](backend/.env.example) | `DATABASE_URL`; `SECRET_KEY` ir `SESSION_SECRET_KEY` – skirtingi, bent 32 simbolių; `GOOGLE_CLIENT_ID` ir `GOOGLE_CLIENT_SECRET` negali būti tušti (be tikros konfigūracijos neveiks tik Google prisijungimas). GitHub OAuth neprivalomas. |
| [frontend/.env.local](frontend/.env.local.example) | `NEXT_PUBLIC_API_URL` ir `NEXT_PUBLIC_SITE_URL`. Pakeitus reikia naujo `npm run build`. |
| [mobile/.env](mobile/.env.example) | `EXPO_PUBLIC_API_URL`: emuliatoriui `http://10.0.2.2:8000`, telefonui `http://KOMPIUTERIO_IP:8000`, galutinei versijai – tik `https://`. |

Pasirašymo raktą sugeneruoja `py -3.12 -c "import secrets; print(secrets.token_urlsafe(48))"`.

### Dažnos triktys

| Požymis | Sprendimas |
|---|---|
| `mysql` komanda nerasta | Tame pačiame terminale įvykdykite `$env:Path += ";C:\Program Files\MySQL\MySQL Server 9.6\bin"` (nurodykite savo MySQL versiją). |
| Vietoj lietuviškų raidžių duomenyse rodomas `?` | Iš naujo įkelkite `schema.sql` ir `seed.sql` į tuščią bazę per `cmd /c`, kaip nurodyta 1 žingsnyje. |
| `UnicodeDecodeError` paleidžiant serverį | Iš `backend/.env` pašalinkite lietuviškas raides, taip pat ir komentaruose. |
| `Trūksta env kintamojo`, `Field required` arba „per trumpas“ | Užpildykite privalomus `backend/.env` kintamuosius. |
| Programėlė nepasiekia serverio | Patikrinkite `EXPO_PUBLIC_API_URL`; telefonui ugniasienė turi leisti 8000 prievadą. |
| Klaida 1062 taikant 006 migraciją | Migracija jau pritaikyta, kartoti nereikia. |

## Testai

```powershell
# backend (testai nesijungia prie tikros bazės; backend/.env turi būti užpildytas)
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
$env:DATABASE_URL = 'mysql+pymysql://tests-must-not-connect@127.0.0.1:1/none'
.\.venv\Scripts\python.exe -m pytest tests -q
.\.venv\Scripts\ruff.exe check .

# frontend
npm test; npm run lint; npx tsc --noEmit; npm run build

# mobile
npm run typecheck; npm test -- --runInBand
```

Komandas vykdykite atitinkamame kataloge. `DATABASE_URL` pakeitimas galioja tik tam terminalui, todėl serverį paleiskite kitame. MySQL integraciniai testai praleidžiami, kol nenustatytas `AUTORENT_MYSQL_TEST_URL` su tuščia baze, kurios pavadinimas prasideda `autorent_verify_`. GitHub Actions vykdo Ruff patikras.

## Struktūra

```text
backend/    FastAPI serveris, verslo taisyklės ir testai
frontend/   Vieša svetainė ir darbuotojų portalas (Next.js)
mobile/     Mobilioji programėlė (Expo)
database/   Schema, migracijos, demonstraciniai duomenys, trigeriai
docs/       Diagramos ir ekrano vaizdai
```
