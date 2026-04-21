import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

/** Redirects authenticated users who haven't completed onboarding */
export function useOnboardingRedirect() {
  const { needsOnboarding, isLoading, isProfileLoaded } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Only act once profile has been definitively loaded — never redirect on a transient null.
    if (!isLoading && isProfileLoaded && needsOnboarding) {
      navigate('/onboarding', { replace: true });
    }
  }, [isLoading, isProfileLoaded, needsOnboarding, navigate]);
}
