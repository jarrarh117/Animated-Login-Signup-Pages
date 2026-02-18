
import React, { useState, useEffect } from 'react';
import MagicalBackground from './components/MagicalBackground';
import CardContainer from './components/CardContainer';
import SocialAuth from './components/SocialAuth';
import { AuthView } from './types';
import { auth, googleProvider } from './lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  sendPasswordResetEmail, 
  sendEmailVerification,
  updateProfile,
  onAuthStateChanged,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { ArrowLeft, Mail, Lock, User as UserIcon, Loader2, AlertCircle, CheckCircle2, LogOut, ShieldCheck, ArrowRight } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<AuthView>(AuthView.LOGIN);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthInitialized(true);
      if (user && !user.emailVerified && !user.providerData.some(p => p.providerId === 'google.com')) {
        setView(AuthView.VERIFICATION);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleFirebaseError = (err: any) => {
    console.error(err);
    const code = err.code || '';
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') setError('Invalid email address or password.');
    else if (code === 'auth/wrong-password') setError('The password you entered is incorrect.');
    else if (code === 'auth/email-already-in-use') setError('This email address is already registered.');
    else if (code === 'auth/weak-password') setError('Password must be at least 6 characters.');
    else if (code === 'auth/invalid-email') setError('Please enter a valid email address.');
    else setError('An error occurred during authentication. Please try again.');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const formData = new FormData(e.target as HTMLFormElement);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      handleFirebaseError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const formData = new FormData(e.target as HTMLFormElement);
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      await sendEmailVerification(userCredential.user);
      setView(AuthView.VERIFICATION);
    } catch (err) {
      handleFirebaseError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      handleFirebaseError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    const formData = new FormData(e.target as HTMLFormElement);
    const email = formData.get('email') as string;

    try {
      await sendPasswordResetEmail(auth, email);
      alert('Password reset instructions have been sent to your email.');
      setView(AuthView.LOGIN);
    } catch (err) {
      handleFirebaseError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView(AuthView.LOGIN);
  };

  if (!authInitialized) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#020617]">
        <MagicalBackground />
        <Loader2 className="h-10 w-10 text-violet-500 animate-spin" />
      </div>
    );
  }

  const renderDashboard = () => (
    <div className="space-y-8 animate-fade-in text-center">
      <div className="flex flex-col items-center">
        <div className="relative mb-6">
          <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-violet-600 to-indigo-600 p-1 shadow-2xl shadow-violet-500/40 transform transition-transform hover:scale-105 duration-500">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt="Profile" className="h-full w-full rounded-full object-cover border-4 border-slate-900" />
            ) : (
              <div className="h-full w-full rounded-full bg-slate-800 flex items-center justify-center text-3xl font-bold text-white uppercase border-4 border-slate-900">
                {currentUser?.displayName?.charAt(0) || currentUser?.email?.charAt(0)}
              </div>
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 bg-emerald-500 p-1.5 rounded-full border-4 border-slate-900">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-white mb-1">Welcome back, {currentUser?.displayName?.split(' ')[0] || 'User'}</h1>
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-widest">{currentUser?.email}</p>
      </div>

      <div className="bg-white/5 border border-white/5 p-4 rounded-2xl text-left backdrop-blur-sm">
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Authentication Status</p>
        <p className="text-emerald-400 text-sm font-medium flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Secure Session Established
        </p>
      </div>

      <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-4 px-4 bg-slate-800/40 hover:bg-red-500/10 text-slate-400 hover:text-red-400 font-bold rounded-2xl border border-white/5 hover:border-red-500/20 transition-all">
        <LogOut className="h-5 w-5" />
        Sign Out Securely
      </button>
    </div>
  );

  const renderForm = () => {
    if (currentUser && (currentUser.emailVerified || currentUser.providerData.some(p => p.providerId === 'google.com'))) {
      return renderDashboard();
    }

    return (
      <div className="space-y-8 animate-fade-in">
        {error && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 p-3.5 rounded-2xl text-red-400 text-sm animate-reveal-down shadow-lg">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {view === AuthView.LOGIN && (
          <>
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tighter">Sign In</h1>
              <p className="text-slate-400 text-sm sm:text-base font-medium">Access your secure professional dashboard</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="email" type="email" required placeholder="name@company.com" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Password</label>
                  <button type="button" onClick={() => setView(AuthView.FORGOT_PASSWORD)} className="text-[10px] font-bold text-violet-400 hover:text-white transition-colors">Forgot Password?</button>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="password" type="password" required placeholder="••••••••" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:scale-[1.01] active:scale-95 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 mt-4 text-base shadow-xl">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Continue'}
              </button>
            </form>
            <SocialAuth onGoogleAuth={handleGoogleAuth} isLoading={isLoading} />
            <p className="text-center text-slate-500 text-sm">
              Don't have an account? <button onClick={() => setView(AuthView.SIGNUP)} className="text-violet-400 hover:text-white font-bold transition-colors">Sign Up</button>
            </p>
          </>
        )}

        {view === AuthView.SIGNUP && (
          <>
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tighter">Create Account</h1>
              <p className="text-slate-400 text-sm sm:text-base font-medium">Join our secure network today</p>
            </div>
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Full Name</label>
                <div className="relative group">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="name" type="text" required placeholder="Enter your name" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="email" type="email" required placeholder="name@company.com" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="password" type="password" required placeholder="Min. 6 characters" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:scale-[1.01] active:scale-95 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 mt-6 text-base shadow-xl">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Get Started'}
              </button>
            </form>
            <SocialAuth onGoogleAuth={handleGoogleAuth} isLoading={isLoading} />
            <p className="text-center text-slate-500 text-sm">Already have an account? <button onClick={() => setView(AuthView.LOGIN)} className="text-violet-400 hover:text-white font-bold transition-colors">Sign In</button></p>
          </>
        )}

        {view === AuthView.FORGOT_PASSWORD && (
          <>
            <button onClick={() => setView(AuthView.LOGIN)} className="group flex items-center gap-2 text-slate-500 hover:text-white transition-colors">
              <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-1 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Back to Login</span>
            </button>
            <div className="text-center">
              <h1 className="text-3xl font-black text-white mb-3 tracking-tighter">Forgot Password</h1>
              <p className="text-slate-400 text-sm base font-medium">Enter your registered email address for reset instructions.</p>
            </div>
            <form onSubmit={handleForgotPassword} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] ml-1">Email Address</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-violet-400 transition-colors" />
                  <input name="email" type="email" required placeholder="name@company.com" className="w-full bg-slate-950/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all placeholder-slate-700 hover:border-white/20" />
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold py-4 px-6 rounded-2xl shadow-xl transition-all">
                {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Reset Link'}
              </button>
            </form>
          </>
        )}

        {view === AuthView.VERIFICATION && (
          <div className="flex flex-col items-center text-center">
            <div className="bg-violet-500/10 p-6 rounded-full mb-8 border border-violet-500/20 shadow-[0_0_30px_rgba(139,92,246,0.2)] animate-float">
              <CheckCircle2 className="h-10 w-10 text-violet-400" />
            </div>
            <h1 className="text-2xl font-black text-white mb-3">Email Verification</h1>
            <p className="text-slate-400 text-sm font-medium max-w-xs mb-8">
              A verification link has been sent to <b>{currentUser?.email}</b>. Please click the link to verify your account.
            </p>
            <button onClick={handleLogout} className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-4 px-6 rounded-2xl border border-white/10 transition-all shadow-lg">
              Return to Login
            </button>
            <div className="text-center text-xs mt-8">
              <span className="text-slate-500">Didn't receive the email? </span>
              <button onClick={() => auth.currentUser && sendEmailVerification(auth.currentUser)} className="text-violet-400 hover:text-white font-bold transition-colors">Resend Verification</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full relative overflow-y-auto overflow-x-hidden flex flex-col items-center py-16 px-4">
      <MagicalBackground />
      
      <div className="fixed inset-0 pointer-events-none -z-5">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-violet-600/10 blur-[150px] rounded-full animate-pulse duration-[10000ms]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-indigo-600/10 blur-[150px] rounded-full animate-pulse duration-[8000ms]"></div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-5xl mx-auto z-10">
        <div className="w-full max-w-md sm:max-w-lg lg:max-w-md perspective-1000">
          <CardContainer>
            {renderForm()}
          </CardContainer>
        </div>

        <div className="mt-16 text-center opacity-80 hover:opacity-100 transition-opacity duration-500">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="h-9 w-9 bg-gradient-to-br from-violet-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-2xl rotate-12 group hover:rotate-0 transition-all duration-500">
              <div className="h-4 w-4 bg-white rounded-full animate-pulse"></div>
            </div>
            <span className="font-black text-white tracking-[0.25em] text-2xl uppercase">Secure</span>
          </div>
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.4em] font-bold">
            Premium Security • Enterprise Authentication • 4K HDR
          </p>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(30px) scale(0.98); filter: blur(10px); }
          to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        .animate-fade-in { animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        @keyframes revealDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-reveal-down { animation: revealDown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-float { animation: float 4s ease-in-out infinite; }
        
        input:-webkit-autofill {
          -webkit-text-fill-color: white !important;
          -webkit-box-shadow: 0 0 0px 1000px #020617 inset !important;
        }
      `}</style>
    </div>
  );
};

export default App;
