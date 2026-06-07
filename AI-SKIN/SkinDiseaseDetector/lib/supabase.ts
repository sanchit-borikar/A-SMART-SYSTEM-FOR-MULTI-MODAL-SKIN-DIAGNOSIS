/**
 * Supabase Client Configuration
 * Initializes Supabase with project credentials
 */

import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const SUPABASE_URL = 'https://xwmhywbpwprvdrlyadsl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bWh5d2Jwd3BydmRybHlhZHNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5ODc0MTIsImV4cCI6MjA5NTU2MzQxMn0.LxmKEDzueMrLXGjTYwJ_3oKWex5shOdVDbn6tngKfiI';

// Web-compatible storage wrapper
const createStorage = () => {
  if (Platform.OS === 'web') {
    return {
      getItem: async (key: string) => {
        if (typeof window === 'undefined') return null;
        return localStorage.getItem(key);
      },
      setItem: async (key: string, value: string) => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(key, value);
      },
      removeItem: async (key: string) => {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(key);
      },
    };
  }
  return AsyncStorage;
};

// Create Supabase client with cross-platform storage
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: createStorage(),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
