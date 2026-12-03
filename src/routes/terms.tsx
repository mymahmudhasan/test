import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/ui-bits";

export const Route = createFileRoute("/terms")({
  component: Terms,
  head: () => ({ meta: [{ title: "Terms & Conditions — AuraTrad.Ai" }] }),
});

function Terms() {
  return (
    <>
      <PageHero eyebrow="Legal" title={<>Terms & <span className="gradient-text">Conditions</span></>} subtitle="Please read these terms carefully before using AuraTrad.Ai. Last updated: 27 May 2025." />
      <Section>
        <div className="max-w-3xl mx-auto text-muted-foreground space-y-8 text-sm leading-relaxed">

          <div className="p-5 rounded-xl border border-destructive/30 bg-destructive/5">
            <p className="text-foreground font-semibold mb-2">⚠️ Important Risk Warning</p>
            <p>Cryptocurrency investments carry a high degree of risk, including the possible loss of your entire principal. AuraTrade AI LLC does <strong className="text-foreground">not</strong> guarantee any returns, profits, or capital preservation. Past performance of any strategy or feature is not indicative of future results. You should only invest what you can afford to lose entirely.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">1. Agreement to Terms</h3>
            <p>By accessing or using AuraTrad.Ai (the "Platform"), you agree to be bound by these Terms and Conditions ("Terms"), our Privacy Policy, and all applicable laws and regulations. AuraTrade AI LLC ("Company", "we", "us") is a Delaware-registered entity (Entity No. 7284916) operating as a non-custodial software and API infrastructure provider. If you do not agree to these Terms, you must immediately cease using the Platform.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">2. Eligibility & Jurisdiction</h3>
            <p>You must be at least 18 years of age (or the age of legal majority in your jurisdiction) to use the Platform. By registering, you represent and warrant that:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>You are legally permitted to access and use cryptocurrency-related services in your jurisdiction.</li>
              <li>You are not a resident of, or subject to the laws of, any jurisdiction where such services are prohibited, including but not limited to the United States (for certain features), North Korea, Iran, Syria, Cuba, or jurisdictions under OFAC sanctions.</li>
              <li>You are not acting on behalf of any sanctioned entity or person as defined by OFAC, FATF, or applicable national authorities.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">3. Non-Custodial Software Provider</h3>
            <p>AuraTrade AI LLC is strictly a <strong className="text-foreground">non-custodial software provider</strong>. This means:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>We do not hold, control, or have access to your private keys or cryptocurrency assets.</li>
              <li>All deposits and withdrawals are processed through your own verified Binance account.</li>
              <li>We do not provide financial, investment, legal, or tax advice of any kind.</li>
              <li>Our AI trading tools are software automation products, not managed investment services.</li>
              <li>You are solely responsible for all investment decisions made using our Platform.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">4. KYC & AML Policy</h3>
            <p>To comply with global anti-money laundering (AML) regulations and FinCEN requirements, we implement the following Know Your Customer (KYC) and AML procedures:</p>
            <ul className="list-disc pl-5 mt-2 space-y-2">
              <li><strong className="text-foreground">Identity Verification:</strong> Users may be required to submit government-issued photo ID, proof of address, and facial verification for accounts exceeding defined transaction thresholds.</li>
              <li><strong className="text-foreground">Source of Funds:</strong> For large deposits or withdrawals, we may request documentation evidencing the legitimate source of funds.</li>
              <li><strong className="text-foreground">Transaction Monitoring:</strong> All transactions are screened against OFAC, EU, and UN sanctions lists. Suspicious activity is reported to relevant financial intelligence units (FIUs) in accordance with applicable law.</li>
              <li><strong className="text-foreground">Enhanced Due Diligence:</strong> Politically Exposed Persons (PEPs) and high-risk users are subject to enhanced due diligence procedures.</li>
              <li><strong className="text-foreground">Record Retention:</strong> We retain KYC records and transaction data for a minimum of 5 years from the date of the business relationship or last transaction, as required by FATF Recommendation 11.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">5. Software Licensing Agreement</h3>
            <p>The Platform, including all AI trading algorithms, data models, user interfaces, and API integrations, is proprietary software owned exclusively by AuraTrade AI LLC. Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable licence to access and use the Platform solely for your personal, non-commercial use. You may not:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Copy, modify, distribute, sell, or sub-license any part of the Platform.</li>
              <li>Reverse-engineer, decompile, or extract source code from any component of the Platform.</li>
              <li>Use automated tools, bots, or scrapers to access the Platform beyond our official API.</li>
              <li>Use the Platform to develop competing products or services.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">6. API Security & Acceptable Use</h3>
            <p>API keys issued for use with the Platform must be kept strictly confidential. You agree to:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Enable withdrawal restrictions on any Binance API key connected to the Platform (we never request withdrawal permissions).</li>
              <li>Immediately notify us of any suspected unauthorised access to your account or API credentials.</li>
              <li>Not share API keys with third parties or use API credentials from other services on our Platform without authorisation.</li>
              <li>Accept responsibility for all activity conducted via your API credentials.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">7. Withdrawals & Transaction Processing</h3>
            <p>Withdrawal requests are processed within 1–7 business days depending on network conditions and compliance review requirements. Withdrawals above $10,000 (or equivalent) are subject to enhanced compliance review. All withdrawals are returned to the original deposit address. We reserve the right to delay or decline withdrawals where we have reasonable grounds to suspect fraud, money laundering, or breach of these Terms.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">8. Risk Disclosures</h3>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong className="text-foreground">Market Risk:</strong> Cryptocurrency markets are highly volatile. Values can fall to zero.</li>
              <li><strong className="text-foreground">Technology Risk:</strong> Software bugs, exchange outages, or network congestion may affect performance.</li>
              <li><strong className="text-foreground">Regulatory Risk:</strong> Changes in applicable law may restrict or prohibit your access to the Platform.</li>
              <li><strong className="text-foreground">Counterparty Risk:</strong> We are dependent on third-party services including Binance and blockchain networks beyond our control.</li>
              <li><strong className="text-foreground">No Guarantee:</strong> No representation is made that any user will achieve profits. All projected returns are illustrative only.</li>
            </ul>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">9. Limitation of Liability</h3>
            <p>To the maximum extent permitted by applicable law, AuraTrade AI LLC, its directors, officers, employees, agents and licensors shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, business, or goodwill, arising from your use of the Platform. Our total aggregate liability to you shall not exceed the fees paid by you to us in the 12 months preceding the claim.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">10. Governing Law & Dispute Resolution</h3>
            <p>These Terms are governed by and construed in accordance with the laws of the State of Delaware, USA, without regard to conflict of law principles. Any disputes shall be resolved by binding arbitration administered by the American Arbitration Association (AAA) under its Commercial Arbitration Rules. Class action waiver: you agree to resolve disputes individually and waive any right to participate in a class action.</p>
          </div>

          <div>
            <h3 className="text-foreground font-semibold text-base mb-3">11. Contact</h3>
            <p>Legal notices and compliance enquiries should be directed to: <strong className="text-foreground">legal@auratrad.ai</strong> or in writing to AuraTrade AI LLC, The Gherkin, 30 St Mary Axe, Level 28, London EC3A 8BF, United Kingdom.</p>
          </div>

        </div>
      </Section>
    </>
  );
}
