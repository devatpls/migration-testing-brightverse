import { Layout } from '@/components/layout/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Target, Users, Gamepad2, Globe, Trophy, TrendingUp, ShoppingBag, MapPin } from 'lucide-react';
import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

const whyBrightVerse = [
  {
    icon: <Trophy className="h-6 w-6 text-primary" />,
    title: 'Earn Through Gameplay',
    desc: 'Players earn BrightPoints (BP) based on performance — creating real incentives to compete, improve, and stay engaged.',
  },
  {
    icon: <TrendingUp className="h-6 w-6 text-primary" />,
    title: 'Structured Competitive System',
    desc: 'Skill-based matchmaking, rankings, and progression systems ensure fair competition and long-term player retention.',
  },
  {
    icon: <ShoppingBag className="h-6 w-6 text-primary" />,
    title: 'Integrated Gaming Ecosystem',
    desc: 'BrightVerse connects tournaments with a gaming gear marketplace, linking play, rewards, and purchasing behavior in one loop.',
  },
  {
    icon: <MapPin className="h-6 w-6 text-primary" />,
    title: 'Built for MENA',
    desc: 'Localized tournaments, regional focus, and underserved demand position BrightVerse to lead grassroots esports in the Middle East.',
  },
];

const values = [
  {
    icon: <Target className="h-6 w-6 text-primary" />,
    title: 'Competitive Integrity',
    desc: 'Every match is verified, every outcome is recorded, and fairness is enforced at all levels of competition.',
  },
  {
    icon: <Users className="h-6 w-6 text-primary" />,
    title: 'Community First',
    desc: 'We build with players, not just for them. Feedback directly shapes features, formats, and future development.',
  },
  {
    icon: <Gamepad2 className="h-6 w-6 text-primary" />,
    title: 'Accessible Competition',
    desc: 'From casual players to serious competitors, BrightVerse creates structured opportunities for everyone to participate and improve.',
  },
  {
    icon: <Globe className="h-6 w-6 text-primary" />,
    title: 'MENA-Focused',
    desc: 'Built for the Middle East & North Africa gaming scene with localized support and regional tournaments.',
  },
];

const bpSteps = [
  { label: 'COMPETE', desc: 'Join tournaments and matches across multiple games.' },
  { label: 'EARN', desc: 'Gain BP based on performance, wins, and activity.' },
  { label: 'USE', desc: 'Redeem BP for entries, rewards, and future platform features.' },
];

export default function AboutUs() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12 space-y-12">
        {/* Hero */}
        <div className="text-center space-y-4">
          <img src={bvLogoIcon} alt="BrightVerse" className="h-14 w-auto mx-auto mb-2" />
          <img src={bvLogoText} alt="BrightVerse" className="h-10 w-auto mx-auto mb-4" />
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
            About <span className="text-primary">BrightVerse</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            BrightVerse is a competitive gaming ecosystem built for the UAE and MENA — where players compete, earn, and progress. We combine structured tournaments, performance-based rewards, and a connected gaming marketplace into one platform. Every match contributes to player progression — transforming casual gameplay into meaningful competition.
          </p>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed text-sm">
            Designed for a fast-growing regional audience, BrightVerse is building the foundation for scalable, grassroots esports across MENA.
          </p>
        </div>

        {/* Mission */}
        <Card className="bg-card/60 border-border/30">
          <CardContent className="p-6 md:p-8 text-center space-y-3">
            <h2 className="font-display text-xl font-semibold text-foreground">Our Mission</h2>
            <p className="text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              To build the most trusted and rewarding competitive gaming platform in the Middle East. We are creating a system where every match is verified, every result is transparent, and every player has a clear path to progress. Through competitive structure, fair play, and digital rewards, BrightVerse turns gameplay into measurable achievement — whether competing in EA SPORTS FC, TEKKEN 8, or VALORANT.
            </p>
          </CardContent>
        </Card>

        {/* Why BrightVerse */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground text-center">Why BrightVerse</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {whyBrightVerse.map((v) => (
              <Card key={v.title} className="bg-card/60 border-border/30">
                <CardContent className="p-5 flex gap-4 items-start">
                  <div className="p-2 rounded-lg bg-primary/10 flex-shrink-0">{v.icon}</div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-foreground mb-1">{v.title}</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">{v.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* BrightPoints */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground text-center">Earn Through BrightPoints (BP)</h2>
          <p className="text-muted-foreground text-sm text-center max-w-2xl mx-auto">
            A performance-based reward system that turns gameplay into real value. BrightPoints are earned through competitive play on BrightVerse. Every match, win, and performance milestone contributes to your progression — creating a system where skill and consistency are rewarded.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            {bpSteps.map((step, i) => (
              <Card key={step.label} className="bg-card/60 border-border/30">
                <CardContent className="p-5 text-center space-y-2">
                  <div className="h-8 w-8 rounded-full bg-primary/20 text-primary font-display font-bold text-sm flex items-center justify-center mx-auto">
                    {i + 1}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-foreground">{step.label}</h3>
                  <p className="text-muted-foreground text-xs leading-relaxed">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Values */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground text-center">What We Stand For</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {values.map((v) => (
              <Card key={v.title} className="bg-card/60 border-border/30">
                <CardContent className="p-5 flex gap-4 items-start">
                  <div className="p-2 rounded-lg bg-primary/10 flex-shrink-0">{v.icon}</div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-foreground mb-1">{v.title}</h3>
                    <p className="text-muted-foreground text-xs leading-relaxed">{v.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* The Founders */}
        <Card className="bg-card/60 border-border/30">
          <CardContent className="p-6 md:p-8 text-center space-y-3">
            <h2 className="font-display text-xl font-semibold text-foreground">The Founders</h2>
            <p className="text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              BrightVerse is led by a founder-driven team focused on building scalable digital platforms in gaming and technology. With a vision to establish a leading esports ecosystem in the region, the team combines operational execution, platform strategy, and market understanding to deliver long-term growth.
            </p>
          </CardContent>
        </Card>

        {/* Contact */}
        <div className="text-center py-6 border-t border-border/20">
          <p className="text-muted-foreground text-sm">
            Want to partner with us or have questions?{' '}
            <a href="mailto:info@brightverse.gg" className="text-primary font-medium hover:underline">info@brightverse.gg</a>
          </p>
        </div>
      </div>
    </Layout>
  );
}
