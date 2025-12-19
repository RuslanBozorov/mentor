
import React, { useState, useEffect, useRef } from 'react';
import { Mail, Lock, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';

interface AuthProps {
  onAuth: (email: string, name?: string, avatar?: string) => void;
}

const Auth: React.FC<AuthProps> = ({ onAuth }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let checkInterval: number;

    const initializeGoogle = () => {
      if ((window as any).google && googleBtnRef.current) {
        try {
          (window as any).google.accounts.id.initialize({
            client_id: "774163012345-example.apps.googleusercontent.com", // Placeholder
            callback: (res: any) => {
              const decoded: any = jwtDecode(res.credential);
              onAuth(decoded.email, decoded.name, decoded.picture);
            },
            auto_select: false,
          });

          (window as any).google.accounts.id.renderButton(
            googleBtnRef.current,
            { theme: "outline", size: "large", width: 400, text: "continue_with", shape: "pill" }
          );
          if (checkInterval) clearInterval(checkInterval);
        } catch (err) {
          console.warn("GSI rendering error:", err);
        }
      }
    };

    checkInterval = window.setInterval(() => {
      if ((window as any).google) initializeGoogle();
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [onAuth]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setIsLoading(true);
    setTimeout(() => {
      onAuth(email, email.split('@')[0]);
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute top-0 -left-10 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute bottom-0 -right-10 w-96 h-96 bg-amber-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

      <div className="w-full max-w-md relative z-10 space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-5 bg-indigo-600 rounded-[32px] shadow-2xl shadow-indigo-200 mb-8 text-white rotate-3 hover:rotate-0 transition-transform">
            <Sparkles size={40} />
          </div>
          <h2 className="text-5xl font-black text-gray-900 tracking-tighter mb-4">
            {isLogin ? 'Xush kelibsiz!' : 'Yangi Hisob'}
          </h2>
          <p className="text-gray-500 font-bold text-lg">AI Mentor bilan ingliz tilini zabt eting</p>
        </div>

        <div className="bg-white border-2 border-gray-50 p-10 rounded-[48px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)]">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1">
              <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-4">Email</label>
              <div className="relative group">
                <Mail className="absolute left-5 top-5 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                <input
                  type="email"
                  placeholder="name@example.com"
                  className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-3xl outline-none focus:border-indigo-600 focus:bg-white transition text-gray-900 font-bold"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-4">Parol</label>
              <div className="relative group">
                <Lock className="absolute left-5 top-5 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-3xl outline-none focus:border-indigo-600 focus:bg-white transition text-gray-900 font-bold"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button 
              disabled={isLoading}
              className="w-full bg-indigo-600 text-white font-black py-5 rounded-3xl hover:bg-indigo-700 transition shadow-2xl shadow-indigo-100 flex items-center justify-center space-x-3 active:scale-95 disabled:opacity-50 mt-4"
            >
              {isLoading ? (
                <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span className="text-xl">{isLogin ? 'Kirish' : 'Ro\'yxatdan o\'tish'}</span>
                  {isLogin ? <LogIn size={24} /> : <UserPlus size={24} />}
                </>
              )}
            </button>
          </form>

          <div className="my-10 flex items-center space-x-4">
            <div className="flex-1 h-px bg-gray-100"></div>
            <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Yoki</span>
            <div className="flex-1 h-px bg-gray-100"></div>
          </div>

          <div className="flex flex-col items-center">
            <div ref={googleBtnRef} className="min-h-[50px] flex items-center justify-center"></div>
            {!(window as any).google && (
              <button 
                onClick={() => onAuth('test@gmail.com', 'Test Talaba')}
                className="text-indigo-600 font-black text-sm hover:underline"
              >
                Demo rejimida kirish (Google yuklanmadi)
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-gray-500 font-bold">
          {isLogin ? 'Hisobingiz yo\'qmi?' : 'Hisobingiz bormi?'}
          <button onClick={() => setIsLogin(!isLogin)} className="ml-2 text-indigo-600 hover:underline">
            {isLogin ? 'Hoziroq oching' : 'Tizimga kiring'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;
