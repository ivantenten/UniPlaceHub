import React from 'react';
import { useAppContext } from '../store/AppContext';
import { Shield, GraduationCap, Building2 } from 'lucide-react';
import { Logo } from './Logo';

export default function Login() {
  const { login } = useAppContext();

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center flex-col items-center">
          <Logo hideText className="mb-5 scale-150 transform" />
          <h2 className="text-center text-3xl font-serif font-semibold text-stone-900 tracking-tight">
            UniPlace Hub
          </h2>
          <p className="mt-2 text-center text-sm text-stone-500">
            Next-generation student placement readiness
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm sm:rounded-2xl sm:px-10 border border-stone-200">
          <div className="space-y-6">
            <div>
              <button
                onClick={login}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-brand-700 hover:bg-brand-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-colors"
              >
                Sign in with Google (SSO)
              </button>
              <p className="mt-3 text-center text-xs text-stone-400">
                Use the email your placement office or faculty has on file.
              </p>
            </div>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-stone-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-stone-500">Secure access hierarchy</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3">
                <div className="flex items-center space-x-3 text-sm text-stone-600 bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <Shield className="h-4 w-4 text-brand-700 shrink-0" />
                  <span>Master &amp; Institution Admin governance</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-stone-600 bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <Building2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Placement team operations</span>
                </div>
                <div className="flex items-center space-x-3 text-sm text-stone-600 bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <GraduationCap className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Faculty mentorship &amp; student SRS</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-stone-400">
          New here? Your account only activates once your placement office adds you,
          either by invite (staff) or roster import (students).
        </p>
      </div>
    </div>
  );
}
