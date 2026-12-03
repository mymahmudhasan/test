import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/ui-bits";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: () => ({ meta: [{ title: "Privacy Policy — AuraTrad.Ai" }] }),
});

function Privacy() {
  return (
    <>
      <PageHero eyebrow="Legal" title={<>Privacy <span className="gradient-text">Policy</span></>} subtitle="How we collect, use, protect and share your personal information. Last updated: 27 May 2025." />
      <Section>
        <div className="max-w-3xl mx-auto text-muted-foreground space-y-8 text-sm leading-relaxed">

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">1. Data Controller</h3>
            <p>AuraTrade AI LLC ("Company", "we", "us", "our"), a Delaware corporation (Entity No. 7284916), is the data controller responsible for your personal data. Our Data Protection Officer (DPO) can be contacted at <strong className="text-foreground">dpo@auratrad.ai</strong> or at The Gherkin, 30 St Mary Axe, Level 28, London EC3A 8BF, United Kingdom.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">2. Data We Collect</h3>
            <p>We collect only the personal data necessary to operate your account and comply with legal obligations:</p>
            <ul className="list-disc pl-5 mt-2 space-y-2">
              <li><strong className="text-foreground">Account Data:</strong> Email address, username, password hash, account creation date and IP address.</li>
              <li><strong className="text-foreground">KYC Documents:</strong> Government-issued photo identification, proof of address, and biometric data (facial verification) where required by AML regulations or when your account exceeds defined thresholds.</li>
              <li><strong className="text-foreground">Financial Data:</strong> Cryptocurrency wallet addresses, transaction history, deposit and withdrawal records. We do not collect or store bank account or credit card details.</li>
              <li><strong className="text-foreground">Technical Data:</strong> IP address, browser type, device identifiers, operating system, access logs, and session data collected automatically.</li>
              <li><strong className="text-foreground">Communications:</strong> Support tickets, live chat transcripts, and email correspondence with our team.</li>
              <li><strong className="text-foreground">Referral Data:</strong> Referral codes used and affiliate relationships for commission tracking.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">3. Legal Bases for Processing (GDPR)</h3>
            <p>For users in the European Economic Area and United Kingdom, we process your data under the following legal bases:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">Contract performance:</strong> To provide Platform services and process transactions.</li>
              <li><strong className="text-foreground">Legal obligation:</strong> To comply with AML, KYC, FATF, FinCEN, and applicable financial regulations.</li>
              <li><strong className="text-foreground">Legitimate interests:</strong> For fraud prevention, security monitoring, and Platform improvement.</li>
              <li><strong className="text-foreground">Consent:</strong> For marketing communications (where you have opted in).</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">4. KYC & AML Data Processing</h3>
            <p>As required by FinCEN (US) regulations, FATF recommendations, and applicable national AML laws, we process KYC data for the following purposes:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Identity verification and customer due diligence (CDD/EDD).</li>
              <li>Screening against OFAC, EU, UN, and HMT sanctions lists.</li>
              <li>Suspicious activity monitoring and reporting to Financial Intelligence Units (FIUs).</li>
              <li>Politically Exposed Person (PEP) screening.</li>
            </ul>
            <p className="mt-3">KYC and AML records are retained for a minimum of <strong className="text-foreground">5 years</strong> from the end of the business relationship or last transaction, as required by FATF Recommendation 11 and applicable national legislation. This retention is mandatory and cannot be waived by data deletion requests.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">5. Data Security</h3>
            <p>We implement industry-leading security measures to protect your personal data:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">Encryption at rest:</strong> AES-256 encryption for all sensitive data stored in our databases.</li>
              <li><strong className="text-foreground">Encryption in transit:</strong> TLS 1.3 for all data transmitted between your browser and our servers.</li>
              <li><strong className="text-foreground">Access controls:</strong> Role-based access control (RBAC) with multi-factor authentication required for all staff accessing personal data.</li>
              <li><strong className="text-foreground">Infrastructure security:</strong> Hosted on ISO 27001-certified cloud infrastructure with 24/7 intrusion detection and SIEM monitoring.</li>
              <li><strong className="text-foreground">Third-party audits:</strong> Annual penetration testing by Hacken and CertiK with published results.</li>
              <li><strong className="text-foreground">Breach notification:</strong> We will notify affected users and relevant supervisory authorities within 72 hours of discovering a personal data breach, in accordance with GDPR Article 33.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">6. Data Sharing & Third Parties</h3>
            <p>We do not sell your personal data. We may share data with:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">KYC providers:</strong> Identity verification platforms (e.g., Sumsub, Onfido) subject to data processing agreements.</li>
              <li><strong className="text-foreground">Cloud infrastructure:</strong> AWS and Cloudflare under EU Standard Contractual Clauses (SCCs) and Data Privacy Framework certification.</li>
              <li><strong className="text-foreground">Legal authorities:</strong> Law enforcement agencies, financial intelligence units, and regulators where required by applicable law or court order.</li>
              <li><strong className="text-foreground">Professional advisors:</strong> Legal counsel and auditors under professional confidentiality obligations.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">7. International Data Transfers</h3>
            <p>Your data may be transferred to and processed in countries outside your jurisdiction. Where we transfer personal data from the EEA or UK, we rely on EU Standard Contractual Clauses (SCCs), UK IDTA, or the EU-US Data Privacy Framework as appropriate transfer mechanisms. A copy of our transfer impact assessments is available on request.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">8. Cookies & Tracking</h3>
            <p>We use minimal, strictly necessary cookies for:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">Authentication:</strong> Session tokens to keep you securely logged in.</li>
              <li><strong className="text-foreground">Security:</strong> CSRF tokens and fraud prevention signals.</li>
              <li><strong className="text-foreground">Analytics:</strong> Anonymised usage analytics via privacy-respecting tools (no Google Analytics). No cross-site tracking or advertising cookies are used.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">9. Your Rights</h3>
            <p>Subject to applicable law and mandatory retention obligations (including AML record-keeping), you have the following rights:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">Access:</strong> Request a copy of all personal data we hold about you.</li>
              <li><strong className="text-foreground">Rectification:</strong> Request correction of inaccurate or incomplete data.</li>
              <li><strong className="text-foreground">Erasure:</strong> Request deletion of your personal data where no legal obligation requires retention.</li>
              <li><strong className="text-foreground">Portability:</strong> Receive your data in a structured, machine-readable format.</li>
              <li><strong className="text-foreground">Objection:</strong> Object to processing based on legitimate interests.</li>
              <li><strong className="text-foreground">Withdraw consent:</strong> Withdraw consent for marketing at any time.</li>
            </ul>
            <p className="mt-3">To exercise your rights, contact <strong className="text-foreground">dpo@auratrad.ai</strong>. We will respond within 30 days. You also have the right to lodge a complaint with your national data protection authority (e.g., ICO in the UK, CNIL in France, or relevant US state privacy authority).</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">10. Data Retention</h3>
            <p>We retain personal data only for as long as necessary:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Account data: For the duration of your account plus 2 years after closure.</li>
              <li>KYC/AML records: Minimum 5 years as required by financial regulation.</li>
              <li>Transaction logs: 7 years for tax and audit compliance.</li>
              <li>Support communications: 3 years from the date of the interaction.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">11. Changes to This Policy</h3>
            <p>We may update this Privacy Policy periodically. Material changes will be notified to you by email or a prominent notice on the Platform at least 30 days before taking effect. Continued use of the Platform after the effective date constitutes acceptance of the revised policy.</p>
          </div>

        </div>
      </Section>
    </>
  );
}
