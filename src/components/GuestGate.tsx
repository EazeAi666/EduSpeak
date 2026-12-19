import React from 'react';
import { GraduationCap, LogIn, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { signIn, auth, setGuestNickname, clearGuestSession } from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export default function GuestGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<FirebaseUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [signingIn, setSigningIn] = React.useState(false);
  const [guestNameInput, setGuestNameInput] = React.useState('');
  const [useGuestMode, setUseGuestMode] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        clearGuestSession();
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signIn();
    } catch (err: any) {
      console.error('Google Sign In Error:', err);
      setError(err.message || 'Failed to sign in with Google. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestNameInput.trim()) return;
    setGuestNickname(guestNameInput.trim());
    setUseGuestMode(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#5A5A40]" />
          <p className="text-[#1A1A1A]/60 font-medium">Loading EduSpeak Portal...</p>
        </div>
      </div>
    );
  }

  const hasNicknameSession = typeof window !== 'undefined' && localStorage.getItem('eduspeak_nickname');

  if (!user && !hasNicknameSession && !useGuestMode) {
    return (
      <div className="min-h-screen bg-[#F5F2ED] flex items-center justify-center p-6 bg-[radial-gradient(#5A5A40_1px,transparent_1px)] [background-size:20px_20px]">
        <div className="max-w-md w-full bg-white p-10 rounded-[3rem] border border-[#1A1A1A]/5 shadow-[0_32px_64px_-12px_rgba(90,90,64,0.15)] text-center space-y-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#5A5A40]/5 rounded-bl-[5rem] -mr-16 -mt-16" />
          
          <div className="w-24 h-24 bg-[#5A5A40] rounded-[2rem] flex items-center justify-center mx-auto rotate-3 shadow-xl">
            <GraduationCap className="w-12 h-12 text-white" />
          </div>
          
          <div className="space-y-3">
            <h1 className="text-4xl font-serif tracking-tight text-[#1A1A1A]">EduSpeak Portal</h1>
            <p className="text-[#1A1A1A]/60 leading-relaxed">
              Nigeria's premier NCE English & Social Studies teacher training hub. Sign in with your Google account or continue as guest to begin.
            </p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-700 text-sm text-left">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <button
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full py-5 bg-[#5A5A40] text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:brightness-110 active:scale-[0.98] transition-all shadow-xl shadow-[#5A5A40]/20 disabled:opacity-50"
            >
              {signingIn ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <>
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 15.973 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.76 0-.76-.053-1.467-.173-2.053H12.48z"/>
                  </svg>
                  <span>Sign in with Google</span>
                </>
              )}
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#1A1A1A]/10"></div>
              <span className="flex-shrink mx-4 text-xs uppercase tracking-widest text-[#1A1A1A]/40">or continue as guest</span>
              <div className="flex-grow border-t border-[#1A1A1A]/10"></div>
            </div>

            <form onSubmit={handleGuestSubmit} className="space-y-4">
              <input
                type="text"
                value={guestNameInput}
                onChange={(e) => setGuestNameInput(e.target.value)}
                placeholder="Enter your nickname..."
                className="w-full px-6 py-4 bg-[#F5F2ED] rounded-2xl border-none focus:ring-2 focus:ring-[#5A5A40] transition-all text-base text-center"
              />
              <button
                type="submit"
                disabled={!guestNameInput.trim()}
                className="w-full py-4 bg-white border border-[#5A5A40]/20 text-[#5A5A40] rounded-2xl font-bold hover:bg-[#5A5A40]/5 transition-all disabled:opacity-40"
              >
                Continue as Guest
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-[#1A1A1A]/5">
            <p className="text-[10px] uppercase font-mono tracking-[0.3em] text-[#1A1A1A]/30">
              NCE Teacher Certification Portal • Nigeria
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

