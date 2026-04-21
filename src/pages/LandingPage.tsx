import { useState, useEffect } from "react";
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';
import coverFc25 from '@/assets/cover-fc25.webp';
import gameFc26 from '@/assets/game-fc26.webp';
import coverTekken from '@/assets/cover-tekken8.webp';
import coverValorant from '@/assets/cover-valorant.webp';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const GAMES = [
  { name: 'EA SPORTS FC™ 25', img: coverFc25 },
  { name: 'EA SPORTS FC™ 26', img: gameFc26 },
  { name: 'Tekken 8', img: coverTekken },
  { name: 'Valorant 1v1', img: coverValorant },
];

const AVATAR_COLORS = [
  'bg-primary', 'bg-secondary', 'bg-accent', 'bg-destructive', 'bg-success',
];

const FAQ_ITEMS = [
  {
    question: 'What is BrightVerse?',
    answer: 'BrightVerse is a competitive gaming platform in the UAE and MENA where players join tournaments, compete in matches, and earn rewards through performance. It combines esports competition with a progression and reward system.',
  },
  {
    question: 'What are BrightPoints (BP)?',
    answer: 'BrightPoints (BP) are in-platform rewards earned through competitive gameplay. Players earn BP based on performance, wins, participation in tournaments and staying active on the platform.',
  },
  {
    question: 'What can I use BrightPoints for?',
    answer: 'BrightPoints can be used for tournament entries, platform rewards, and future features and benefits within BrightVerse.',
  },
  {
    question: 'How do tournaments work on BrightVerse?',
    answer: 'Players join tournaments, compete in structured matches, and progress through brackets or rankings. Results are verified to ensure fairness and transparency.',
  },
  {
    question: 'How are winners rewarded?',
    answer: 'Winners can receive BrightPoints (BP), prize rewards, recognition and rankings. Tournament winnings are credited to your BrightVerse Wallet. You can request a payout to your linked bank account at any time from your Wallet page.',
  },
];
export default function LandingPage() {
  const [playerAvatars, setPlayerAvatars] = useState<{ user_id: string; avatar_url: string | null }[]>([]);
  const [playerCount, setPlayerCount] = useState<number>(200);

  useEffect(() => {
    const fetchPlayers = async () => {
      const [avatarsRes, countRes] = await Promise.all([
        supabase.from('profiles').select('user_id, avatar_url').not('avatar_url', 'is', null).limit(5),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
      ]);
      if (avatarsRes.data) setPlayerAvatars(avatarsRes.data);
      if (countRes.count) setPlayerCount(countRes.count);
    };
    fetchPlayers();
  }, []);

  return (
    <div className="relative z-10">

      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden z-10">

        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-primary/8 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-secondary/8 rounded-full blur-[120px]" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="flex flex-col items-center gap-4 mb-6 animate-fade-in">
              <img src={bvLogoIcon} alt="BrightVerse" className="h-20 md:h-28 w-auto object-contain" />
              <img src={bvLogoText} alt="BrightVerse" className="h-12 md:h-16 w-auto object-contain" />
            </div>

            <p className="font-display text-sm md:text-base tracking-[0.3em] text-primary mb-8 animate-fade-in uppercase">
              Your Game. Your Gear. Your Universe
            </p>

            <h1 className="font-display text-2xl md:text-4xl lg:text-[2.75rem] tracking-wider mb-10 text-foreground font-bold animate-slide-up max-w-5xl text-center uppercase leading-tight">
              Join Tournaments<br />
              Earn BrightPoints<br />
              Climb the Ranks
            </h1>

            <div className="flex flex-col items-center gap-6 animate-slide-up">
              <Button
                asChild
                className="bg-secondary hover:bg-secondary/90 text-white font-body font-bold tracking-wider px-5 py-2.5 text-base rounded-[5px] uppercase gap-1.5 h-auto"
              >
                <Link to="/auth?mode=signup">
                  START COMPETING
                  <ChevronRight className="h-5 w-5 -rotate-0" />
                </Link>
              </Button>
              <p className="text-sm text-muted-foreground tracking-wide animate-pulse">
                Limited early access for founding players
              </p>
            </div>

            {/* Social proof */}
            <div className="mt-12 flex flex-col items-center gap-3 animate-fade-in">
              <div className="flex items-center -space-x-3">
                {playerAvatars.length > 0
                  ? playerAvatars.map((p) => (
                      <Avatar key={p.user_id} className="h-10 w-10 border-2 border-background shadow-lg">
                        <AvatarImage src={p.avatar_url ?? undefined} />
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">P</AvatarFallback>
                      </Avatar>
                    ))
                  : AVATAR_COLORS.map((color, i) => (
                      <div key={i} className={`w-10 h-10 rounded-full ${color} border-2 border-background shadow-lg`} />
                    ))
                }
                <div className="w-10 h-10 rounded-full bg-muted border-2 border-background shadow-lg flex items-center justify-center">
                  <span className="text-[10px] font-semibold text-muted-foreground font-body">+{playerCount}</span>
                </div>
              </div>
              <span className="text-sm text-muted-foreground font-body">+{playerCount} Players Worldwide</span>
            </div>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="flex justify-center py-4">
        <div className="w-2/3 h-px bg-white/20" />
      </div>

      {/* Games Section */}
      <section className="py-20 relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl tracking-wider text-glow">
              Enter The BrightVerse Arena
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {GAMES.map((game) => (
              <Link key={game.name} to="/tournaments" className="group">
                <div className="relative aspect-[230/320] rounded-xl overflow-hidden border border-border/30 hover:border-primary/50 transition-all duration-300">
                  <img
                    src={game.img}
                    alt={game.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="font-display text-sm md:text-base tracking-wider text-foreground">
                      {game.name}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="flex justify-center py-4">
        <div className="w-2/3 h-px bg-white/20" />
      </div>

      {/* FAQ Section */}
      <section className="py-20 relative z-10">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl tracking-wider text-glow">
              Frequently asked questions
            </h2>
          </div>

          <Accordion type="single" collapsible defaultValue="item-0" className="space-y-4">
            {FAQ_ITEMS.map((item, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="rounded-2xl border border-[#076BDD]/50 bg-black/30 px-6 data-[state=open]:border-[#076BDD] data-[state=open]:shadow-[0_0_20px_0_rgba(7,107,221,0.3)]"
              >
                <AccordionTrigger className="text-left font-display text-base tracking-wide hover:no-underline py-5">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground font-body leading-relaxed pb-5">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Contact Section */}
      <section className="pb-20 relative z-10">
        <div className="container mx-auto px-4 max-w-3xl text-center space-y-3">
          <h2 className="font-display text-2xl md:text-3xl tracking-wider text-glow">
            Contact Us
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            Reach us at{' '}
            <a href="mailto:support@brightverse.gg" className="text-primary hover:underline">
              support@brightverse.gg
            </a>
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Or send your inquiries via WhatsApp on{' '}
            <a href="https://wa.me/971507755701" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              +971 50 77 55 701
            </a>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/40 py-10">
        <div className="container mx-auto px-4 flex flex-col items-center gap-6">
          <div className="flex items-center gap-6">
            <a href="https://www.instagram.com/brightverse.gg?igsh=MWo5a3llZTkxcTc1bg%3D%3D&utm_source=qr" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
            </a>
            <a href="https://www.tiktok.com/@brightverse.gg?_r=1&_t=ZS-95UpE5dLJJ6" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
            </a>
            <a href="https://x.com/brightversegg?s=11" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="https://discord.gg/j9VCk7D5Am" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg>
            </a>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} BrightVerse. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
