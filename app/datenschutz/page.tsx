import Link from 'next/link';

export const metadata = {
  title: 'Datenschutzerklärung – Familien-Touchwall',
  description: 'Informationen zur Verarbeitung personenbezogener Daten in der Familien-Touchwall und Touchwall Pocket.'
};

export default function DatenschutzPage() {
  return (
    <main className="min-h-screen bg-[#12151a] text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto rounded-3xl border border-slate-700/80 bg-[#1c2128] p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 pb-5">
          <div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold border border-emerald-400/30">
              🔒 Datenschutz & DSGVO
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">Datenschutzerklärung</h1>
            <p className="text-xs text-slate-400 font-semibold mt-1">
              Familien-Touchwall & Touchwall Pocket • Stand: Dezember 2026
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-extrabold"
            >
              ← Zur Touchwall
            </Link>
            <Link
              href="/nutzungsbedingungen"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-extrabold"
            >
              Nutzungsbedingungen
            </Link>
          </div>
        </div>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">1. Verantwortlicher</h2>
          <p>
            Verantwortlich für die Datenverarbeitung im Rahmen dieser Webanwendung
            („Familien-Touchwall“ und „Touchwall Pocket“) ist:
          </p>
          <p className="p-3.5 rounded-2xl bg-[#13171c] border border-slate-700/70 text-xs sm:text-sm font-semibold text-slate-200">
            Hans Richter<br />
            79618 Rheinfelden (Baden), Deutschland<br />
            E-Mail: hgr3dsm@googlemail.com
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">2. Zweck der Anwendung & verarbeitete Daten</h2>
          <p>
            Die Anwendung dient der privaten Familienorganisation (Kalender, Aufgaben, Einkaufsliste,
            Speisekammer-/Vorratsverwaltung, Essensplan, Stundenpläne und Notizen). Dabei werden – je nach
            Nutzung – folgende Daten verarbeitet:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Kontodaten:</strong> Benutzername / Familien-ID, gehashtes Passwort (SHA-256),
              optional hinterlegte E-Mail-Adresse für Passwort-Resets sowie ein gehashter
              Notfall-Recovery-Code.
            </li>
            <li>
              <strong>Organisationsdaten:</strong> Selbst angelegte Termine, Familienmitglieder-Namen,
              Aufgaben, Einkaufslisten, Vorrats- und Mülleimer-Einträge, Essenspläne und Stundenpläne.
            </li>
            <li>
              <strong>Technische Sitzungsdaten:</strong> Lokale Browser-Speicherung (<code>localStorage</code>)
              und technisch notwendige Session-Cookies zur Aufrechterhaltung der Anmeldung sowie zum
              Offline-Caching. Es findet kein Werbe-Tracking statt.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">3. Hosting, Datenbank & optionale Dienste</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Hosting & Datenbank:</strong> Die Webanwendung wird über <strong>Vercel</strong>{' '}
              ausgeliefert; die Cloud-Speicherung, Bildablage und Echtzeit-Synchronisation erfolgen über{' '}
              <strong>Supabase</strong>.
            </li>
            <li>
              <strong>Passwort-Reset per E-Mail:</strong> Sofern ein Nutzer freiwillig eine E-Mail-Adresse
              für den Passwort-Reset hinterlegt, erfolgt der Versand des Einmal-Codes über{' '}
              <strong>Resend</strong>.
            </li>
            <li>
              <strong>Optionale Integrationen:</strong> Falls ein Nutzer freiwillig einen Todoist
              API-Token, WebUntis-Zugangsdaten, öffentliche <code>.ics</code>-Kalender-Feeds oder den
              Barcode-/MHD-Scanner nutzt, werden entsprechende Anfragen ausschließlich zur Ausführung
              dieser Funktion an die jeweilige Schnittstelle (z. B. Todoist, WebUntis, OpenFoodFacts
              oder Google Gemini zur Texterkennung von Etiketten/MHD und Rezeptvorschlägen) übermittelt.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">4. Speicherdauer, Auskunft & Löschung</h2>
          <p>
            Deine Daten bleiben gespeichert, solange dein Familienkonto besteht. Lokale Daten im Browser
            kannst du jederzeit über die Browser-Einstellungen oder durch Abmelden löschen.
          </p>
          <p>
            Du kannst dein gesamtes Cloud-Konto jederzeit selbstständig und vollständig direkt in der App
            unter <strong>Konten → Sicherheit → Konto löschen</strong> (nach Bestätigung mit deinem
            Haupt-Passwort und deiner Familien-ID) entfernen. Dabei werden sämtliche kontogebundenen Daten
            (Kontodatensatz, Mitglieder-Logins, Termine, Vorrat &amp; Mülleimer, Listen, Stundenpläne,
            Skill-Board sowie hochgeladene Produktfotos deines Kontos) sofort und unwiderruflich aus
            Supabase gelöscht.
          </p>
          <p>
            Alternativ kannst du die Löschung oder die Wahrnehmung deiner weiteren Rechte auf Auskunft,
            Berichtigung oder Datenübertragbarkeit (Art. 15–20 DSGVO) jederzeit per formloser E-Mail an{' '}
            <strong>hgr3dsm@googlemail.com</strong> verlangen.
          </p>
        </section>
      </div>
    </main>
  );
}
