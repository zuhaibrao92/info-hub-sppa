

"use client";

import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { districtSortOrder, officerRoles } from '@/lib/constants';
import { LoadingSpinner } from '@/components/loading-spinner';
import { useIdle } from '@/hooks/use-idle';
import { getDb } from '@/lib/firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { UserPermissions, defaultPermissions, adminPermissions } from '@/lib/firebase/firestore';

type UserRole = 'Admin' | 'District' | 'FM' | 'BDO' | 'MDO' | 'PC' | 'MIS' | 'ADM';

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  district?: string;
  permissions: UserPermissions;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isIdle: boolean;
  resetIdleTimer: () => void;
  idleTimeRemaining: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    window.location.href = '/'; // Force a full page reload to reset all state
  };
  
  const { isIdle, resetIdleTimer, idleTimeRemaining } = useIdle({
      onIdle: logout,
      idleTimeout: 15 * 60 * 1000, // 15 minutes
      warningTimeout: 1 * 60 * 1000 // 1 minute warning
  });

  useEffect(() => {
    // No more setTimeout. Check for user synchronously.
    try {
        const storedUserStr = localStorage.getItem('user');
        if (storedUserStr) {
            const storedUser = JSON.parse(storedUserStr);
            // Ensure permissions object exists for backward compatibility
            if (!storedUser.permissions) {
                if (storedUser.role === 'Admin') {
                    storedUser.permissions = { ...adminPermissions };
                } else {
                    storedUser.permissions = { ...defaultPermissions };
                }
            }
            setUser(storedUser);
        }
    } catch (error) {
        console.error("Could not parse user from localStorage", error);
        localStorage.removeItem('user');
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const db = getDb();
    const credentialsRef = collection(db, 'credentials');
    const q = query(credentialsRef, where("email", "==", email), where("password", "==", password));
    
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        throw new Error('Invalid username or password');
    }

    const userDoc = querySnapshot.docs[0];
    const userData = userDoc.data();

    let role: UserRole;
    let district: string | undefined;

    if (districtSortOrder.includes(userData.designation)) {
        role = 'District';
        district = userData.designation;
    } else {
        role = userData.designation as UserRole;
    }

    const userToStore: User = {
        id: userDoc.id,
        name: userData.name,
        email: userData.email,
        role: role,
        district: district,
        permissions: { ...defaultPermissions, ...userData.permissions },
    };
    
    setUser(userToStore);
    localStorage.setItem('user', JSON.stringify(userToStore));
    resetIdleTimer();
  };
  
  if (loading) {
     return (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-background h-screen">
            <LoadingSpinner />
        </div>
     )
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isIdle, resetIdleTimer, idleTimeRemaining }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
