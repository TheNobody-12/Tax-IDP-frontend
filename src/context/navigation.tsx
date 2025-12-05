import React, { useContext, useState, ReactNode } from 'react';

interface NavParams { [key: string]: any }
interface NavGuard {
  active: boolean;
  message?: string;
}
interface NavigationContextValue {
  currentPath: string;
  params: NavParams;
  navigate: (path: string, params?: NavParams) => void;
  navGuard: NavGuard;
  setNavGuard: (guard: NavGuard) => void;
}

const NavigationContext = React.createContext<NavigationContextValue>({
  currentPath: 'dashboard',
  params: {},
  navigate: () => {},
  navGuard: { active: false },
  setNavGuard: () => {},
});

export const useNavigation = () => useContext(NavigationContext);

export const NavigationProvider = ({ children }: { children: ReactNode }) => {
  const [currentPath, setCurrentPath] = useState('dashboard');
  const [params, setParams] = useState<NavParams>({});
  const [navGuard, setNavGuard] = useState<NavGuard>({ active: false });

  const navigate = (path: string, newParams: NavParams = {}) => {
    if (navGuard.active) {
      if (navGuard.message) alert(navGuard.message);
      return;
    }
    setCurrentPath(path);
    setParams(newParams);
    window.scrollTo(0, 0);
  };

  return (
    <NavigationContext.Provider value={{ currentPath, params, navigate, navGuard, setNavGuard }}>
      {children}
    </NavigationContext.Provider>
  );
};
