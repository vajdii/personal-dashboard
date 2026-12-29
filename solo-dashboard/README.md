# Personal Dashboard

En privat planeringsdashboard med React, Vite och Supabase.

## Funktioner i första versionen
- Svart, bred dashboard med toppnavigation.
- Dagens checklista och skoluppgifter.
- Veckokalender måndag–söndag.
- Registrering av styrke- och konditionspass med datum, tid, distans och anteckningar.
- Molnlagring i Supabase och inloggning med e-post/lösenord.
- Row Level Security så att användaren bara kan läsa och ändra sina egna rader.

## Kom igång

1. Installera Node.js (LTS).
2. Skapa ett projekt på https://supabase.com/.
3. Öppna Supabase SQL Editor och kör hela `supabase/schema.sql`.
4. Skapa ditt konto under Supabase Authentication > Users. För ett enda privat konto: stäng av publik registrering efter att kontot skapats.
5. Kopiera `.env.example` till `.env` och fyll i:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (publishable/anon key; aldrig service_role)
6. Installera och starta:

   ```bash
   npm install
   npm run dev
   ```

7. Öppna den lokala adress som Vite visar.

## Viktigt om omfattningen
Det här är en första fungerande grund, inte den färdiga slutprodukten. Träningsregistreringen sparar passöversikt. Nästa utvecklingssteg är detaljerade styrkeset/övningar, konditionsintervaller, jämförelse med föregående vecka, historiska diagram och redigering av befintliga poster.
