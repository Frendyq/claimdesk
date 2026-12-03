import React, { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../services/api';

interface DictionaryContextType {
  dicts: {
    stages: any[];
    insurances: any[];
    employees: any[];
    offices: any[];
  };
  isLoading: boolean;
  ensureDicts: () => Promise<void>; 
}

const DictionaryContext = createContext<DictionaryContextType | undefined>(undefined);

export const DictionaryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dicts, setDicts] = useState({ stages: [], insurances: [], employees: [], offices: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const ensureDicts = useCallback(async () => {
    if (isLoaded || isLoading) return; 

    setIsLoading(true);
    try {
      const [s, ins, emp, off] = await Promise.all([
        api.get('/stages'),
        api.get('/insurance-companies'),
        api.get('/employees'),
        api.get('/offices')
      ]);
      setDicts({ stages: s, insurances: ins, employees: emp, offices: off });
      setIsLoaded(true);
    } catch (e) {
      console.error("Ошибка загрузки справочников", e);
    } finally {
      setIsLoading(false);
    }
  }, [isLoaded, isLoading]);

  return (
    <DictionaryContext.Provider value={{ dicts, isLoading, ensureDicts }}>
      {children}
    </DictionaryContext.Provider>
  );
};

export const useDicts = () => {
  const context = useContext(DictionaryContext);
  if (!context) throw new Error('useDicts must be used within DictionaryProvider');
  return context;
};