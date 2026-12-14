import React, { createContext, useContext, useState, ReactNode } from 'react';
import appLogo from '../../assets/logo.png';
import { Loader2, Server, Database } from 'lucide-react';

interface LoadingContextType {
  isLoading: boolean;
  loadingMessage: string;
  showLoading: (message?: string) => void;
  hideLoading: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export const LoadingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('جاري معالجة البيانات...');

  const showLoading = (message = 'جاري الاتصال بالخادم المركزي...') => {
    setLoadingMessage(message);
    setIsLoading(true);
  };

  const hideLoading = () => {
    setIsLoading(false);
  };

  return (
    <LoadingContext.Provider value={{ isLoading, loadingMessage, showLoading, hideLoading }}>
      {children}
      {isLoading && <LoadingOverlay message={loadingMessage} />}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const ctx = useContext(LoadingContext);
  if (!ctx) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return ctx;
};

// --- Full screen / modal loading overlay ---
export const LoadingOverlay: React.FC<{ message: string; fullPage?: boolean }> = ({
  message,
  fullPage = false,
}) => {
  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 transition-all duration-300 animate-in fade-in"
      dir="rtl"
    >
      <div className="relative flex flex-col items-center max-w-sm w-full p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl shadow-cyan-950/40 text-center">
        {/* Glowing aura effect */}
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-blue-500/20 blur-xl opacity-70 pointer-events-none" />

        {/* Logo with pulsating / spinning indicator */}
        <div className="relative w-20 h-20 mb-6 flex items-center justify-center">
          {/* Animated spinning ring */}
          <div className="absolute inset-0 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 border-r-cyan-400 animate-spin" />
          <div className="absolute -inset-1.5 rounded-full border border-cyan-500/10 animate-ping opacity-30" />

          {/* Logo container */}
          <div className="w-14 h-14 rounded-2xl bg-white p-2 shadow-inner border border-slate-700 flex items-center justify-center">
            <img src={appLogo} alt="Logo" className="w-full h-full object-contain" />
          </div>
        </div>

        {/* Message */}
        <h3 className="text-base font-extrabold text-white tracking-wide mb-2 flex items-center justify-center gap-2">
          <span>{message}</span>
        </h3>

        <div className="flex items-center justify-center gap-2 text-xs text-emerald-400/90 font-medium mt-1">
          <Server className="w-3.5 h-3.5 animate-pulse" />
          <span>خادم قاعدة البيانات المركزي</span>
          <Database className="w-3.5 h-3.5" />
        </div>

        {/* Animated dots bar */}
        <div className="w-48 h-1.5 bg-slate-800 rounded-full mt-6 overflow-hidden relative">
          <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-emerald-500 to-cyan-500 w-1/3 rounded-full animate-loadingBar" />
        </div>
      </div>

      <style>{`
        @keyframes loadingBar {
          0% { left: -35%; width: 35%; }
          50% { left: 40%; width: 50%; }
          100% { left: 100%; width: 35%; }
        }
        .animate-loadingBar {
          animation: loadingBar 1.6s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

// --- Startup Splash / Initial Loading Screen ---
export const StartupSplashScreen: React.FC<{ statusText: string }> = ({ statusText }) => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-100" dir="rtl">
      <div className="flex flex-col items-center max-w-md w-full text-center">
        {/* Animated Brand Logo */}
        <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
          <div className="absolute inset-0 rounded-3xl border-2 border-emerald-500/30 border-t-emerald-400 border-l-cyan-400 animate-spin" />
          <div className="absolute -inset-3 rounded-3xl bg-emerald-500/10 blur-xl animate-pulse" />
          <div className="w-20 h-20 rounded-2xl bg-white p-2.5 shadow-2xl flex items-center justify-center border border-slate-700">
            <img src={appLogo} alt="Logo" className="w-full h-full object-contain" />
          </div>
        </div>

        <h2 className="text-xl font-black text-white tracking-tight mb-2">
          منظومة إدارة وملصقات صيانة الأجهزة
        </h2>
        <p className="text-xs text-slate-400 mb-6 font-medium">
          الاتصال بقاعدة البيانات المركزية - ورشة النظم
        </p>

        {/* Status indicator */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm font-semibold text-emerald-400 shadow-inner">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          <span>{statusText}</span>
        </div>

        {/* Progress Line */}
        <div className="w-64 h-1 bg-slate-800 rounded-full mt-6 overflow-hidden relative">
          <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-500 w-1/3 rounded-full animate-loadingBar" />
        </div>
      </div>
    </div>
  );
};
