import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarIcon, Loader2, Globe } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import bvLogoText from '@/assets/bv-logo-text.png';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

const REGIONS = [
  { code: 'AE', name: 'UAE', flag: '🇦🇪' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'JO', name: 'Jordan', flag: '🇯🇴' },
  { code: 'LB', name: 'Lebanon', flag: '🇱🇧' },
  { code: 'IQ', name: 'Iraq', flag: '🇮🇶' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'OTHER', name: 'Other', flag: '🌍' },
];

const inputClass = "w-full h-[35px] px-2.5 rounded-[5px] border border-white bg-black/20 backdrop-blur-sm text-white text-xs font-normal outline-none placeholder:text-white/60";

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, setProfileLocal } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date>();
  const [nickname, setNickname] = useState(profile?.username ?? '');
  const [region, setRegion] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!firstName.trim() || !lastName.trim()) {
      toast.error('First name and last name are required');
      return;
    }
    if (!nickname.trim()) {
      toast.error('Nickname is required');
      return;
    }
    if (!dateOfBirth) {
      toast.error('Date of birth is required');
      return;
    }
    if (!region) {
      toast.error('Region is required');
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          date_of_birth: format(dateOfBirth, 'yyyy-MM-dd'),
          username: nickname.trim(),
          display_name: `${firstName.trim()} ${lastName.trim()}`,
          region,
        } as any)
        .eq('user_id', user.id);

      if (error) throw error;
      // Optimistically update local profile so needsOnboarding flips to false instantly,
      // bypassing any read-replica lag on the immediate refresh.
      setProfileLocal({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        date_of_birth: format(dateOfBirth, 'yyyy-MM-dd'),
        username: nickname.trim(),
        display_name: `${firstName.trim()} ${lastName.trim()}`,
        region,
      });
      // Background reconcile (don't await — UI already correct)
      refreshProfile();
      toast.success('Welcome to BrightVerse!');
      navigate('/tournaments');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-animated-gradient">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-2xl relative z-10 flex flex-col items-center gap-6">
        {/* Logo */}
        <img src={bvLogoIcon} alt="BrightVerse" className="h-20 w-auto object-contain" />
        <img src={bvLogoText} alt="BrightVerse" className="h-12 w-auto object-contain" />

        {/* Heading */}
        <h1 className="font-display text-5xl md:text-[64px] font-black leading-none tracking-wider text-[#EFEBE0] text-center">
          COMPLETE YOUR PROFILE
        </h1>

        {/* Subtitle */}
        <p className="font-body text-xl md:text-2xl font-medium text-white text-center">
          Tell us a bit about yourself to get started
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col items-center gap-6">
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left — Personal Info */}
            <div className="space-y-4">
              <h3 className="font-display text-xs tracking-[0.2em] text-white/60 uppercase">
                Personal Info
              </h3>

              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="text-white/80 text-xs">First Name</Label>
                <input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Enter your first name"
                  className={inputClass}
                  required
                  maxLength={50}
                  style={{ fontFamily: 'Inter, sans-serif' }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lastName" className="text-white/80 text-xs">Last Name</Label>
                <input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Enter your last name"
                  className={inputClass}
                  required
                  maxLength={50}
                  style={{ fontFamily: 'Inter, sans-serif' }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-white/80 text-xs">Date of Birth</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        inputClass,
                        "flex items-center text-left",
                        !dateOfBirth && "text-white/60"
                      )}
                      style={{ fontFamily: 'Inter, sans-serif' }}
                    >
                      <CalendarIcon className="mr-2 h-3.5 w-3.5 shrink-0" />
                      {dateOfBirth ? format(dateOfBirth, "PPP") : "Pick your date of birth"}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateOfBirth}
                      onSelect={setDateOfBirth}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                      captionLayout="dropdown-buttons"
                      fromYear={1950}
                      toYear={new Date().getFullYear()}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-1.5">
                <Label className="text-white/80 text-xs">Region</Label>
                <Select value={region} onValueChange={setRegion}>
                  <SelectTrigger className="h-[35px] rounded-[5px] border-white bg-black/20 backdrop-blur-sm text-white text-xs">
                    <Globe className="mr-2 h-3.5 w-3.5 text-white/60" />
                    <SelectValue placeholder="Select your region" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIONS.map((r) => (
                      <SelectItem key={r.code} value={r.code}>
                        <span className="mr-2">{r.flag}</span>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Right — Gaming Identity */}
            <div className="space-y-4">
              <h3 className="font-display text-xs tracking-[0.2em] text-white/60 uppercase">
                Gaming Identity
              </h3>

              <div className="space-y-1.5">
                <Label htmlFor="nickname" className="text-white/80 text-xs">Nickname</Label>
                <input
                  id="nickname"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Choose your gamertag"
                  className={inputClass}
                  required
                  maxLength={30}
                  style={{ fontFamily: 'Inter, sans-serif' }}
                />
                <p className="text-[11px] text-white/50">
                  This is how other players will see you on the platform
                </p>
              </div>

              {/* What's Next */}
              <div
                className="mt-4 p-4 rounded-[10px]"
                style={{ background: 'rgba(16, 16, 16, 0.5)', boxShadow: '0px 1px 0px #076BDD' }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <p className="font-display text-xs tracking-wider text-primary">WHAT'S NEXT</p>
                </div>
                <ul className="space-y-1.5 text-xs text-white/60">
                  <li>• Join tournaments</li>
                  <li>• Earn BrightPoints & AED prizes</li>
                  <li>• Climb the leaderboard</li>
                  <li>• Track your match history & stats</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="w-full h-px bg-white/50" />

          {/* Submit */}
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-[5px] px-8 py-[5px] bg-secondary rounded-[5px] font-body text-base font-bold uppercase text-white hover:bg-secondary/90 transition-colors disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                Get Started
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
