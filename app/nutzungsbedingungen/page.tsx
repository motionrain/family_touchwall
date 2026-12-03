import Link from 'next/link';

export const metadata = {
  title: 'Nutzungsbedingungen – Familien-Touchwall',
  description: 'Nutzungsbedingungen für die Webanwendungen Familien-Touchwall und Touchwall Pocket.'
};

export default function NutzungsbedingungenPage() {
  return (
    <main className="min-h-screen bg-[#12151a] text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto rounded-3xl border border-slate-700/80 bg-[#1c2128] p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 pb-5">
          <div>
            <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-extrabold border border-sky-400/30">
              📄 Rechtliches
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">Nutzungsbedingungen</h1>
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
              href="/datenschutz"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-extrabold"
            >
              Datenschutz
            </Link>
          </div>
        </div>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">1. Geltungsbereich & Anbieter</h2>
          <p>
            Diese Nutzungsbedingungen regeln die Nutzung der kostenlosen Webanwendungen
            „Familien-Touchwall“ und „Touchwall Pocket“, bereitgestellt von:
          </p>
          <p className="p-3.5 rounded-2xl bg-[#13171c] border border-slate-700/70 text-xs sm:text-sm font-semibold text-slate-200">
            Hans Richter<br />
            79618 Rheinfelden (Baden), Deutschland<br />
            E-Mail: hgr3dsm@googlemail.com
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">2. Leistungsumfang & Verfügbarkeit</h2>
          <p>
            Die Anwendung dient der privaten Familien- und Alltagsorganisation (Kalender, Aufgaben,
            Einkaufslisten, Vorratsverwaltung, Essensplan, Notizen und Stundenpläne) und wird kostenlos
            im aktuellen Entwicklungsstand („as is“) bereitgestellt. Ein Anspruch auf ununterbrochene
            Verfügbarkeit, Fehlerfreiheit oder dauerhafte Beibehaltung einzelner Funktionen besteht nicht.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">3. Konto, Zugangsdaten & faire Nutzung</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Eigenes Familienkonto:</strong> Jede Familie kann frei ein eigenes Konto erstellen.
              Zugangsdaten, Passwörter, Eltern-PINs und Notfall-Recovery-Codes sind sicher aufzubewahren
              und vor unbefugtem Zugriff Dritter zu schützen.
            </li>
            <li>
              <strong>Zulässige Nutzung:</strong> Es dürfen keine rechtswidrigen Inhalte gespeichert oder
              über die Anwendung verbreitet werden. Automatisierte Massenanfragen, Missbrauch von
              KI-Schnittstellen (MHD-/Rezept-Erkennung), Umgehung von Sicherheitsgrenzen oder
              Störungen des Betriebs sind untersagt.
            </li>
            <li>
              <strong>Externe Schnittstellen:</strong> Die Einbindung von Todoist, WebUntis oder
              <code>.ics</code>-Kalendern erfolgt freiwillig und unterliegt den Bedingungen des jeweiligen
              Drittanbieters.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">4. Haftung & Hinweise zu Scanner-/KI-Funktionen</h2>
          <p>
            Automatisch erkannte Mindesthaltbarkeitsdaten (MHD), Allergen-/Glutenfrei-Hinweise,
            Produktinformationen und KI-generierte Rezeptvorschläge sind unverbindliche Hilfestellungen
            und müssen vor dem Verzehr stets eigenständig anhand der Originalverpackung geprüft werden.
          </p>
          <p>
            Für Schäden aus der unentgeltlichen Nutzung haftet der Anbieter nur bei Vorsatz und grober
            Fahrlässigkeit; die gesetzliche Haftung bei Verletzung von Leben, Körper oder Gesundheit bleibt
            unberührt.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-lg font-black text-white">5. Urheberrecht & Kontolöschung</h2>
          <p>
            Design, Quellcode und Struktur der Anwendung unterliegen dem deutschen Urheberrecht. Eine
            kommerzielle Weiterverbreitung oder Vervielfältigung ohne vorherige Zustimmung ist untersagt.
            Nutzer können ihr Konto jederzeit selbstständig unter{' '}
            <strong>Konten → Sicherheit → Konto löschen</strong> (mit Haupt-Passwort und Familien-ID)
            vollständig und unwiderruflich entfernen oder die Löschung per E-Mail an{' '}
            <strong>hgr3dsm@googlemail.com</strong> verlangen; bei Missbrauch behält sich der Betreiber
            die Sperrung betroffener Konten vor.
          </p>
        </section>
      </div>
    </main>
  );
}
