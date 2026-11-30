import React from 'react';

// Templates remount on navigation, so moving between sign-in, register, etc. fades the new form in
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">{children}</div>;
}
