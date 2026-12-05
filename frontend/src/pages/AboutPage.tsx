import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="eyebrow">About</p>
      <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">About Youth Fraud Shield</h1>

      <div className="mt-8 space-y-8 text-text">
        <section>
          <h2 className="text-xl font-semibold text-white">What it is</h2>
          <p className="mt-3 text-muted">
            Youth Fraud Shield helps students, fresh graduates and first-time job seekers check job and internship offers for warning signs before they lose money or personal information. It is a hackathon prototype focused only on fake job and internship offers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-white">How a check works</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
            <li>A rule engine looks for known red flags, such as recruitment fees, pressure tactics and requests for OTPs.</li>
            <li>Sender emails and links are compared with a small reference list for look-alike spellings and free email use.</li>
            <li>An optional AI review explains the wording. It can add a warning only when it quotes text from the offer.</li>
            <li>The verdict is SCAM, RISKY or SAFE-LOOKING, and every reason is shown.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-white">What it does not do</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
            <li>It does not verify that a company is real. Company registration and domain age are reported as "Not verified".</li>
            <li>It does not open the websites you enter.</li>
            <li>It does not detect AI-generated voices.</li>
            <li>SAFE-LOOKING means no known red flags were detected. It does not guarantee an offer is genuine.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-white">Privacy</h2>
          <p className="mt-3 text-muted">
            Offers are analysed for your request and are not stored permanently. Screenshots are read in memory and then discarded. Do not send OTPs, passwords, bank PINs or Aadhaar or PAN scans. We will never ask for them.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-white">Try it</h2>
          <p className="mt-3 text-muted">
            Start with the <Link className="text-brand hover:underline" to="/check">offer checker</Link>, practise with the <Link className="text-brand hover:underline" to="/quiz">Spot the Fake Offer quiz</Link>, or see how the <Link className="text-brand hover:underline" to="/whatsapp">WhatsApp bot</Link> replies in demo mode.
          </p>
        </section>
      </div>
    </div>
  );
}
