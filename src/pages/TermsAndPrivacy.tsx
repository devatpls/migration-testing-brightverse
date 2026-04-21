import { Layout } from '@/components/layout/Layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Shield, Swords, CreditCard } from 'lucide-react';

const SectionHeading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="font-display text-lg text-foreground">{children}</h2>
);

const SubHeading = ({ children }: { children: React.ReactNode }) => (
  <h3 className="font-display text-base text-foreground">{children}</h3>
);

const Prose = ({ children }: { children: React.ReactNode }) => (
  <div className="prose prose-invert max-w-none space-y-6 text-muted-foreground text-sm leading-relaxed">
    {children}
  </div>
);

export default function TermsAndPrivacy() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
          Legal
        </h1>
        <p className="text-muted-foreground text-sm mb-8">
          Please read our policies carefully before using BrightVerse.
        </p>

        <Tabs defaultValue="terms" className="w-full">
          <TabsList className="w-full grid grid-cols-2 md:grid-cols-4 bg-muted/50 border border-border/30 mb-8 h-auto">
            <TabsTrigger value="terms" className="gap-1.5 text-xs md:text-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2">
              <FileText className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Terms & Conditions</span>
              <span className="md:hidden">Terms</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="gap-1.5 text-xs md:text-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2">
              <Shield className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Privacy Policy</span>
              <span className="md:hidden">Privacy</span>
            </TabsTrigger>
            <TabsTrigger value="fairplay" className="gap-1.5 text-xs md:text-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2">
              <Swords className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Fair Play Policy</span>
              <span className="md:hidden">Fair Play</span>
            </TabsTrigger>
            <TabsTrigger value="refund" className="gap-1.5 text-xs md:text-sm data-[state=active]:bg-primary/20 data-[state=active]:text-primary py-2">
              <CreditCard className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Refund & Payment</span>
              <span className="md:hidden">Refund</span>
            </TabsTrigger>
          </TabsList>

          {/* ===== TERMS & CONDITIONS ===== */}
          <TabsContent value="terms">
            <Prose>
              <p className="text-xs text-muted-foreground/70">Effective Date: March 2026</p>
              <p>
                Welcome to BrightVerse ("BrightVerse", "Platform", "we", "our", or "us"), operated by Bright Verse FZ L.L.C, a company registered in the United Arab Emirates. These Terms & Conditions ("Terms") govern your access to and use of brightverse.gg and all services provided by BrightVerse website and related applications.
              </p>
              <p>
                By creating an account or using the Platform, you agree to be legally bound by these Terms. If you do not agree with these Terms, you must not use the Platform.
              </p>
              <p>The collection and use of personal data on the Platform is governed by the BrightVerse Privacy Policy.</p>

              <section className="space-y-3">
                <SectionHeading>1. Platform Description</SectionHeading>
                <p>BrightVerse is an esports platform that enables users to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Participate in competitive tournaments.</li>
                  <li>Track player rankings and statistics.</li>
                  <li>Earn platform rewards such as BrightPoints.</li>
                  <li>Engage with the gaming community.</li>
                  <li>Purchase or redeem gaming-related products and services.</li>
                </ul>
                <p>BrightVerse may modify, suspend, or discontinue any aspect of the Platform at its discretion.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>2. Eligibility</SectionHeading>
                <p>To use BrightVerse you must:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Be at least 16 years old, or the legal minimum age in your jurisdiction.</li>
                  <li>Have the legal capacity to enter into binding agreements.</li>
                  <li>Provide accurate account information.</li>
                </ul>
                <p>Users under 18 may require parental or guardian consent. BrightVerse reserves the right to verify user eligibility at any time.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>3. Account Registration</SectionHeading>
                <p>Users must create an account to participate in tournaments or access certain features. You agree to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Provide accurate and complete information.</li>
                  <li>Maintain the security of your account credentials.</li>
                  <li>Accept responsibility for all activity under your account.</li>
                </ul>
                <p>Account sharing or impersonation is strictly prohibited. BrightVerse may suspend or terminate accounts suspected of misuse or fraudulent activity.</p>
                <p>Users are responsible for maintaining the confidentiality of their login credentials. BrightVerse shall not be liable for losses resulting from unauthorized access due to user negligence.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>4. Tournament Participation</SectionHeading>
                <p>BrightVerse organizes esports tournaments for various video games. Tournament participation is subject to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Specific tournament rules.</li>
                  <li>Entry fee requirements.</li>
                  <li>Match reporting procedures.</li>
                  <li>Anti-cheating policies.</li>
                </ul>
                <p>Tournament rules will be published for each event and form part of these Terms. BrightVerse reserves the right to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Modify tournament formats.</li>
                  <li>Adjust prize pools.</li>
                  <li>Reschedule events.</li>
                  <li>Cancel tournaments due to technical or operational reasons.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>5. Entry Fees & Payments</SectionHeading>
                <p>Certain tournaments may require entry fees. Payments may be processed via third-party providers including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Stripe.</li>
                  <li>Other authorized payment processors.</li>
                </ul>
                <p>By submitting payment you agree that:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Entry fees are non-refundable once a tournament begins.</li>
                  <li>Refunds may only be issued if the tournament is cancelled or materially changed.</li>
                  <li>Chargebacks without valid justification may result in account suspension.</li>
                </ul>
                <p>BrightVerse does not store full credit card details.</p>
                <p>BrightVerse is not responsible for payment processing failures, delays, or errors caused by third-party payment providers.</p>
                <p>BrightVerse reserves the right to suspend withdrawals, prizes, or accounts if fraudulent activity, payment abuse, or suspicious transactions are detected.</p>
                <p>All payments are final except where refunds are explicitly permitted under these Terms.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>6. Prizes and Payouts</SectionHeading>
                <p>Tournament prizes may include:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Cash rewards.</li>
                  <li>Platform credits.</li>
                  <li>BrightPoints (BP).</li>
                  <li>Merchandise or partner rewards.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>7. BrightPoints Loyalty System</SectionHeading>
                <p>BrightVerse operates a loyalty system known as BrightPoints (BP). BrightPoints may be earned through:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Tournament participation.</li>
                  <li>Match victories.</li>
                  <li>Community engagement.</li>
                  <li>Promotional campaigns.</li>
                </ul>
                <p>Important:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>During Phase 1 MVP, BrightPoints have no monetary value.</li>
                  <li>They may be used for tournament entries or platform features.</li>
                  <li>Future platform phases may introduce conversion mechanisms.</li>
                </ul>
                <p>BrightVerse may modify or discontinue the loyalty program at any time.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>8. Fair Play & Anti-Cheating</SectionHeading>
                <p>Players must compete fairly and comply with all tournament rules. Prohibited activities include:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Use of cheats, hacks, or unauthorized software.</li>
                  <li>Exploiting game bugs.</li>
                  <li>Match fixing or collusion.</li>
                  <li>Account boosting or sharing.</li>
                  <li>Smurfing or manipulating ranking systems.</li>
                </ul>
                <p>Violations may result in:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Match forfeiture.</li>
                  <li>Tournament disqualification.</li>
                  <li>Account suspension or permanent bans.</li>
                  <li>Prize revocation.</li>
                </ul>
                <p>BrightVerse decisions regarding competitive integrity are final.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>9. User Conduct</SectionHeading>
                <p>Users must not:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Harass or threaten other players.</li>
                  <li>Use abusive or discriminatory language.</li>
                  <li>Upload illegal or offensive content.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>10. Intellectual Property</SectionHeading>
                <p>All content on the Platform including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Logos.</li>
                  <li>Design.</li>
                  <li>Software.</li>
                  <li>Graphics.</li>
                  <li>Branding.</li>
                </ul>
                <p>is owned by BrightVerse / Bright Verse FZ L.L.C. Users may not copy, distribute, or exploit platform materials without written permission.</p>
                <p>All digital assets on the platform including rankings, profiles, virtual rewards, BrightPoints, and player statistics remain the property of BrightVerse and may be modified or removed at the platform's discretion.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>11. Third-Party Services</SectionHeading>
                <p>BrightVerse may integrate services from third parties including payment providers, tournament tools, or analytics platforms. The use of such services may be subject to additional third-party terms. BrightVerse is not responsible for third-party service failures.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>12. Platform Availability</SectionHeading>
                <p>BrightVerse does not guarantee uninterrupted operation of the Platform. The Platform may experience downtime due to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Maintenance.</li>
                  <li>Server issues.</li>
                  <li>Third-party outages.</li>
                </ul>
                <p>BrightVerse shall not be liable for losses resulting from service interruptions.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>13. Limitation of Liability</SectionHeading>
                <p>To the maximum extent permitted by law, BrightVerse shall not be liable for:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Loss of earnings or tournament winnings.</li>
                  <li>Disputes arising between players during tournaments.</li>
                  <li>Technical errors during gameplay.</li>
                  <li>Indirect or consequential damages.</li>
                </ul>
                <p>Use of the Platform is at the user's own risk.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>14. Account Suspension & Termination</SectionHeading>
                <p>BrightVerse may suspend or terminate accounts for:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Violations of these Terms.</li>
                  <li>Fraud or payment abuse.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>15. Governing Law</SectionHeading>
                <p>These Terms are governed by the laws of the United Arab Emirates. Any disputes shall be subject to the jurisdiction of the courts of Dubai.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>16. Dispute Resolution</SectionHeading>
                <p>In the event of any dispute arising from the use of the BrightVerse platform, the parties agree to first attempt to resolve the matter through good-faith negotiations.</p>
                <p>If the dispute cannot be resolved informally, it shall be submitted to arbitration in Dubai in accordance with the rules of the Dubai International Arbitration Centre (DIAC).</p>
                <p>The arbitration decision shall be final and binding on both parties.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>17. Changes to Terms</SectionHeading>
                <p>BrightVerse may update these Terms at any time. Updated Terms will be posted on the Platform with a revised effective date. Continued use of the Platform constitutes acceptance of the updated Terms.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>18. Contact</SectionHeading>
                <p>For questions regarding these Terms:</p>
                <p>Email: <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">support@brightverse.gg</a></p>
                <p>Company:<br />Bright Verse FZ L.L.C<br />Dubai, UAE</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>19. Tournament Prize Disclaimer</SectionHeading>
                <p>BrightVerse may advertise prize pools for tournaments hosted on the platform.</p>
                <p>By participating in tournaments, users acknowledge that:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Prize pools may be partially or fully funded by entry fees, sponsorships, or promotional campaigns.</li>
                  <li>Prize payouts are subject to tournament completion and rule compliance.</li>
                  <li>BrightVerse reserves the right to adjust prize distribution in the event of unforeseen circumstances, including technical failures, fraud investigations, or rule violations.</li>
                </ul>
                <p>If a tournament is cancelled or materially disrupted, BrightVerse may:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Reschedule the event.</li>
                  <li>Adjust prize allocations.</li>
                  <li>Refund entry fees where applicable.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>20. Player Identity Verification</SectionHeading>
                <p>BrightVerse may require identity verification before allowing users to receive prizes or withdraw rewards. Verification may include:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Government-issued identification.</li>
                  <li>Confirmation of player identity.</li>
                  <li>Verification of payment account ownership.</li>
                </ul>
                <p>BrightVerse reserves the right to delay or deny prize payouts if identity verification cannot be completed. Users who fail to complete verification within a reasonable timeframe may forfeit prize eligibility.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>21. Sponsorship & Promotional Rights</SectionHeading>
                <p>By participating in tournaments hosted on BrightVerse, users grant BrightVerse the right to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Display their username, ranking, and tournament results.</li>
                  <li>Use gameplay footage or screenshots from matches.</li>
                  <li>Feature tournament highlights for promotional purposes.</li>
                </ul>
                <p>This may include use on:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>The BrightVerse platform.</li>
                  <li>Social media channels.</li>
                  <li>Marketing campaigns.</li>
                  <li>Sponsorship presentations.</li>
                </ul>
                <p>No additional compensation will be owed for such use unless otherwise agreed in writing.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>22. Force Majeure</SectionHeading>
                <p>BrightVerse shall not be liable for failure or delay in performing its obligations due to events beyond its reasonable control. These events may include but are not limited to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Internet outages.</li>
                  <li>Server failures.</li>
                  <li>Cybersecurity incidents.</li>
                  <li>Government restrictions.</li>
                  <li>Natural disasters.</li>
                  <li>Act of war (declared or undeclared), invasion, armed conflict, or blockades.</li>
                  <li>Third-party service disruptions.</li>
                </ul>
                <p>In such circumstances, BrightVerse may suspend or reschedule tournaments without liability.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>23. Platform Beta Disclaimer (Important for MVP)</SectionHeading>
                <p>BrightVerse may operate certain features in beta or early access stages. Users acknowledge that:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Platform features may change without notice.</li>
                  <li>Bugs or technical issues may occur.</li>
                  <li>Certain features may be temporarily unavailable.</li>
                </ul>
                <p>Participation in beta services is at the user's own risk. BrightVerse is not responsible for losses caused by beta-stage technical issues.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>24. Virtual Currency & BrightPoints Policy</SectionHeading>
                <p>BrightVerse may operate a virtual loyalty and reward system known as BrightPoints ("BP"). BrightPoints are platform-based digital reward units that may be earned through participation in tournaments, platform engagement, promotions, or other activities defined by BrightVerse.</p>

                <SubHeading>24.1 Nature of BrightPoints</SubHeading>
                <p>BrightPoints are not real currency and do not represent legal tender. BrightPoints:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Have no intrinsic monetary value.</li>
                  <li>Are not bank deposits or financial instruments.</li>
                  <li>Cannot be exchanged for cash except where explicitly allowed by the platform.</li>
                  <li>Are provided solely as part of the BrightVerse platform ecosystem.</li>
                </ul>
                <p>BrightPoints are a revocable license granted by BrightVerse, not property owned by the user.</p>

                <SubHeading>24.2 Phase 1 MVP Status</SubHeading>
                <p>During BrightVerse Phase 1 MVP, BrightPoints:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Are used only for platform engagement and tournament entries.</li>
                  <li>Do not have a monetary redemption value.</li>
                  <li>Cannot be transferred, withdrawn, or sold.</li>
                </ul>
                <p>BrightVerse reserves the right to modify the BrightPoints system at any time.</p>

                <SubHeading>24.3 Future Conversion Mechanisms</SubHeading>
                <p>In future platform phases, BrightVerse may introduce optional conversion mechanisms such as:</p>
                <p>Example conversion model: 100 BrightPoints = 1 AED</p>
                <p>If such systems are introduced:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Conversion may be subject to minimum thresholds.</li>
                  <li>Withdrawal options may require identity verification (KYC).</li>
                  <li>BrightVerse may apply processing limits or fees.</li>
                </ul>
                <p>BrightVerse reserves full discretion to modify or discontinue conversion mechanisms.</p>

                <SubHeading>24.5 Prohibited Activities</SubHeading>
                <p>Users may not:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Buy or sell BrightPoints outside the platform.</li>
                  <li>Transfer BrightPoints between accounts without authorization.</li>
                  <li>Manipulate the system to generate BrightPoints fraudulently.</li>
                  <li>Use automated scripts or exploits to accumulate rewards.</li>
                </ul>
                <p>Violations may result in:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Removal of BrightPoints.</li>
                  <li>Account suspension.</li>
                  <li>Permanent platform bans.</li>
                </ul>

                <SubHeading>24.6 Program Modifications</SubHeading>
                <p>BrightVerse may modify, suspend, or terminate the BrightPoints program at any time. Changes may include:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Reward structures.</li>
                  <li>Conversion rates.</li>
                  <li>Redemption methods.</li>
                  <li>Expiration policies.</li>
                </ul>
                <p>Users acknowledge that BrightPoints programs may evolve as the platform develops.</p>

                <SubHeading>24.7 Account Termination</SubHeading>
                <p>If a user account is suspended or terminated:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Any unused BrightPoints may be forfeited.</li>
                  <li>BrightVerse has no obligation to compensate users for lost BrightPoints.</li>
                </ul>

                <SubHeading>24.8 Fraud & Abuse Monitoring</SubHeading>
                <p>BrightVerse reserves the right to monitor BrightPoints activity to detect abuse or fraud. Accounts suspected of manipulation may be investigated and penalized.</p>
              </section>
            </Prose>
          </TabsContent>

          {/* ===== PRIVACY POLICY ===== */}
          <TabsContent value="privacy">
            <Prose>
              <p className="text-xs text-muted-foreground/70">Effective Date: March 2026</p>
              <p>
                BrightVerse is operated by Bright Verse FZ L.L.C, a company registered in the United Arab Emirates. This Privacy Policy explains how Bright Verse FZ L.L.C collects, uses, stores, and protects personal information when users access brightverse.gg, create accounts, participate in tournaments, or interact with the BrightVerse platform and related services.
              </p>

              <section className="space-y-3">
                <SectionHeading>1. Information We Collect</SectionHeading>
                <p>We may collect the following types of data.</p>
                <SubHeading>Account Information:</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Username.</li>
                  <li>Email address.</li>
                  <li>Country or region.</li>
                  <li>Date of birth (if required).</li>
                </ul>
                <SubHeading>Platform Activity Data:</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Tournament participation.</li>
                  <li>Match results.</li>
                  <li>Player rankings.</li>
                  <li>XP and BrightPoints.</li>
                </ul>
                <SubHeading>Payment Information:</SubHeading>
                <p>Payments are processed through third-party providers such as Stripe. BrightVerse does not store full payment card details.</p>
                <SubHeading>Technical Data:</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>IP address.</li>
                  <li>Device information.</li>
                  <li>Browser type.</li>
                  <li>Platform usage logs.</li>
                </ul>
                <p>Additional information may also be collected when necessary to operate the platform, including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Customer support communications or inquiries submitted to BrightVerse.</li>
                  <li>Identity verification information when required for prize payouts or account verification.</li>
                  <li>Tournament participation data such as match results, rankings, statistics, and gameplay activity.</li>
                  <li>Public profile information including usernames, avatars, and tournament achievements.</li>
                  <li>Anti-fraud and security monitoring information used to detect suspicious activity, abuse, or cheating.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>2. How We Use Your Information</SectionHeading>
                <p>We use collected data to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Operate the BrightVerse platform.</li>
                  <li>Manage tournaments and rankings.</li>
                  <li>Process payments and rewards.</li>
                  <li>Prevent fraud and cheating.</li>
                  <li>Improve platform performance.</li>
                  <li>Communicate updates and announcements.</li>
                </ul>
                <p>Additional purposes for processing information may include:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Verifying user eligibility and preventing unauthorized access.</li>
                  <li>Administering tournaments, rankings, leaderboards, and BrightPoints rewards.</li>
                  <li>Detecting cheating, fraud, payment abuse, or violations of platform rules.</li>
                  <li>Maintaining audit trails, player activity history, and platform security logs.</li>
                  <li>Complying with legal obligations and regulatory requirements.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>3. Legal Basis for Processing</SectionHeading>
                <p>BrightVerse processes personal information where necessary to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Provide and operate the BrightVerse platform and related services.</li>
                  <li>Perform obligations associated with user accounts, tournament participation, and platform functionality.</li>
                  <li>Detect and prevent fraud, cheating, abuse, or security threats.</li>
                  <li>Comply with applicable legal obligations.</li>
                  <li>Support legitimate business interests such as improving platform services and protecting system integrity.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>4. Data Sharing</SectionHeading>
                <p>BrightVerse does not sell personal data. Information may be shared with:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Payment providers such as Stripe.</li>
                  <li>Fraud detection services.</li>
                  <li>Platform infrastructure providers.</li>
                  <li>Legal authorities if required by law.</li>
                </ul>
                <p>Service providers may include cloud hosting providers, payment processors, analytics services, identity verification services, fraud-prevention tools, customer support systems, and infrastructure providers that assist in operating the platform.</p>
                <p>These third-party providers are required to handle personal information in accordance with applicable privacy and security standards.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>5. Data Security</SectionHeading>
                <p>BrightVerse implements industry-standard security practices including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Encrypted connections (HTTPS).</li>
                  <li>Access control systems.</li>
                  <li>Secure server infrastructure.</li>
                </ul>
                <p>While BrightVerse implements industry-standard security practices, no online platform can guarantee absolute security. Users should protect their account credentials.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>6. Cookies</SectionHeading>
                <p>Cookies and similar technologies may be used for purposes such as:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Maintaining secure user login sessions.</li>
                  <li>Remembering user preferences and settings.</li>
                  <li>Improving website functionality and performance.</li>
                  <li>Analyzing platform usage and user behavior.</li>
                  <li>Supporting platform security and fraud prevention.</li>
                </ul>
                <p>Users may control cookie settings through their browser.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>7. Data Retention</SectionHeading>
                <p>BrightVerse retains user data as long as necessary to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Operate the platform.</li>
                  <li>Maintain player history and rankings.</li>
                  <li>Comply with legal obligations.</li>
                </ul>
                <p>Users may request deletion of their accounts subject to applicable legal requirements.</p>
                <p>Certain information may be retained after account closure where reasonably necessary for fraud prevention, dispute resolution, accounting purposes, enforcement of platform rules, or compliance with legal obligations.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>8. User Rights</SectionHeading>
                <p>Users may request to:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Access personal data.</li>
                  <li>Correct inaccurate information.</li>
                  <li>Delete their account.</li>
                </ul>
                <p>Requests to access, correct, or delete personal data may require verification of user identity. In some cases, BrightVerse may retain certain information where required for legal compliance, fraud prevention, tournament integrity, payment records, or dispute resolution.</p>
                <p>Requests can be sent to: <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">support@brightverse.gg</a></p>
              </section>

              <section className="space-y-3">
                <SectionHeading>9. Children's Privacy</SectionHeading>
                <p>BrightVerse is not intended for users under the age of 16. The platform does not knowingly collect personal information from individuals below this age threshold without appropriate parental or guardian consent where required.</p>
                <p>If such information is discovered it will be deleted.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>10. International Data Processing</SectionHeading>
                <p>BrightVerse may use service providers and infrastructure located in different jurisdictions. As a result, personal information may be processed or stored in countries outside the user's place of residence.</p>
                <p>BrightVerse takes reasonable measures to ensure that such processing is performed in accordance with applicable privacy and security standards.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>11. Changes to Privacy Policy</SectionHeading>
                <p>BrightVerse may update this Privacy Policy periodically. The latest version will always be published on the Platform.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>12. Contact</SectionHeading>
                <p>For privacy inquiries:</p>
                <p>Email: <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">support@brightverse.gg</a></p>
                <p>Company:<br />Bright Verse FZ L.L.C<br />Dubai, UAE</p>
              </section>
            </Prose>
          </TabsContent>

          {/* ===== FAIR PLAY POLICY ===== */}
          <TabsContent value="fairplay">
            <Prose>
              <p className="text-xs text-muted-foreground/70">Effective Date: March 2026</p>
              <p>
                BrightVerse is committed to maintaining fair competition and protecting the integrity of esports tournaments. This policy outlines prohibited behavior and enforcement procedures.
              </p>

              <section className="space-y-3">
                <SectionHeading>1. Fair Competition</SectionHeading>
                <p>All players must compete honestly and fairly. Any attempt to manipulate tournament outcomes undermines competitive integrity and may result in disciplinary action.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>2. Prohibited Activities</SectionHeading>
                <p>The following actions are strictly prohibited:</p>
                <SubHeading>Cheating</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Using hacks, cheats, or third-party software.</li>
                  <li>Exploiting bugs or unintended game mechanics.</li>
                </ul>
                <SubHeading>Match Fixing</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Deliberately losing matches.</li>
                  <li>Colluding with opponents to manipulate results.</li>
                </ul>
                <SubHeading>Account Abuse</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Account sharing.</li>
                  <li>Smurfing to manipulate rankings.</li>
                  <li>Boosting services.</li>
                </ul>
                <SubHeading>Multiple Accounts</SubHeading>
                <p>Creating multiple accounts to gain unfair advantages.</p>
                <SubHeading>Tournament Disruption</SubHeading>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Intentionally disconnecting to influence match outcomes.</li>
                  <li>Harassing or sabotaging teammates or opponents during official matches.</li>
                  <li>Deliberately delaying matches or refusing to play.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>3. Investigation Process</SectionHeading>
                <p>BrightVerse may investigate suspicious activity including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Player reports.</li>
                  <li>Match data analysis.</li>
                  <li>Gameplay evidence.</li>
                  <li>Platform logs.</li>
                </ul>
                <p>Players may be asked to provide additional information during investigations.</p>
                <p>BrightVerse may also review tournament recordings, screenshots, server logs, and other relevant evidence when investigating potential violations.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>4. Penalties</SectionHeading>
                <p>Violations may result in:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Match forfeiture.</li>
                  <li>Tournament disqualification.</li>
                  <li>Temporary suspension.</li>
                  <li>Permanent platform bans.</li>
                  <li>Prize revocation.</li>
                  <li>Removal of BrightPoints or other platform rewards obtained through unfair means.</li>
                </ul>
                <p>BrightVerse reserves full discretion in determining the appropriate disciplinary action based on the severity and circumstances of each violation.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>5. Appeals</SectionHeading>
                <p>Players may submit an appeal within 7 days of a disciplinary action. Appeals must include supporting evidence. BrightVerse decisions following an appeal are final.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>6. Competitive Integrity</SectionHeading>
                <p>BrightVerse may partner with third-party anti-cheat services and monitoring tools to maintain fair competition. Players agree to comply with any anti-cheat requirements used by the platform.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>7. Reporting Violations</SectionHeading>
                <p>Players may report suspected cheating or rule violations by contacting: <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">support@brightverse.gg</a></p>
                <p>Reports should include relevant details such as tournament name, player usernames, match information, and any supporting evidence where available.</p>
              </section>
            </Prose>
          </TabsContent>

          {/* ===== REFUND & PAYMENT POLICY ===== */}
          <TabsContent value="refund">
            <Prose>
              <p className="text-xs text-muted-foreground/70">Effective Date: March 2026</p>
              <p>
                This Refund & Payment Policy explains how payments, entry fees, and refunds are handled on the BrightVerse platform, operated by Bright Verse FZ L.L.C. By purchasing tournament entries or services on BrightVerse, you agree to the following terms.
              </p>

              <section className="space-y-3">
                <SectionHeading>1. Payment Processing</SectionHeading>
                <p>Payments on BrightVerse may be processed through secure third-party providers including:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Stripe.</li>
                  <li>Other authorized payment providers.</li>
                </ul>
                <p>BrightVerse does not store full credit card details.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>2. Tournament Entry Fees</SectionHeading>
                <p>Certain tournaments may require an entry fee. By paying an entry fee you acknowledge that:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Entry grants access to participate in a tournament event.</li>
                  <li>Entry fees contribute to prize pools and platform operations.</li>
                  <li>Participation is subject to tournament rules.</li>
                </ul>
                <p>All payments made on the BrightVerse platform are final except in cases where refunds are explicitly permitted under this policy.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>3. Refund Eligibility</SectionHeading>
                <p>Refunds may be issued under the following circumstances:</p>
                <SubHeading>Eligible Refund Scenarios:</SubHeading>
                <p>A refund may be granted if:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>The tournament is cancelled by BrightVerse.</li>
                  <li>The tournament fails to start due to technical issues beyond BrightVerse.</li>
                  <li>A player cannot participate due to a platform error.</li>
                </ul>
                <p>Refund requests must be submitted within 48 hours of the scheduled tournament event. Approved refunds will be issued through the original payment method whenever possible. Refund processing times may vary depending on the payment provider but typically occur within 5–10 business days.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>4. Non-Refundable Situations</SectionHeading>
                <p>Entry fees are non-refundable in the following cases:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>The tournament has already started.</li>
                  <li>A player fails to show up for a match.</li>
                  <li>A player is disqualified due to rule violations.</li>
                  <li>The player voluntarily withdraws from the tournament.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>5. Chargebacks</SectionHeading>
                <p>Users agree not to initiate chargebacks or payment disputes without first contacting BrightVerse support. If a chargeback is initiated without valid justification:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>The user account may be suspended or permanently banned.</li>
                  <li>All pending rewards or prizes may be withheld.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>6. Prize Payments</SectionHeading>
                <p>Prize payouts may require:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Identity verification.</li>
                  <li>Compliance with payment provider requirements.</li>
                  <li>Confirmation of tournament results.</li>
                </ul>
                <p>Prize payouts are typically processed within a reasonable period after tournament completion and verification procedures. BrightVerse reserves the right to delay payouts while investigating potential rule violations.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>7. BrightPoints & Platform Credits</SectionHeading>
                <p>BrightPoints (BP) are part of the BrightVerse loyalty system.</p>
                <p>During Phase 1 MVP:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>BrightPoints do not represent real currency.</li>
                  <li>They cannot be redeemed for cash.</li>
                  <li>They may be used for tournament entries or platform features.</li>
                </ul>
                <p>BrightVerse may modify the BrightPoints program in future platform phases.</p>
              </section>

              <section className="space-y-3">
                <SectionHeading>8. Fraud Prevention</SectionHeading>
                <p>BrightVerse monitors transactions for suspicious or fraudulent behavior. Accounts may be suspended if:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Fraudulent payments are detected.</li>
                  <li>Multiple accounts are used to manipulate tournaments.</li>
                  <li>Payment abuse occurs.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <SectionHeading>9. Contact</SectionHeading>
                <p>For payment or refund inquiries:</p>
                <p>Email: <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">support@brightverse.gg</a></p>
              </section>
            </Prose>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
