
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getDatabase, ref, onValue, onDisconnect, set, serverTimestamp } from "firebase/database";
import { useAuth } from '@/context/auth-context';
import { app } from '@/lib/firebase/config';
import { ADMIN_IDENTIFIER } from './use-messaging';

interface UserStatusContextType {
    onlineUsers: string[];
}

const UserStatusContext = createContext<UserStatusContextType | undefined>(undefined);

export const UserStatusProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

    useEffect(() => {
        if (!user) {
            setOnlineUsers([]);
            return;
        }

        const db = getDatabase(app);
        const currentUserIdentifier = user.role === 'Admin' ? ADMIN_IDENTIFIER : user.role === 'District' ? user.district! : user.role;
        const myConnectionsRef = ref(db, `status/${currentUserIdentifier}`);
        const lastOnlineRef = ref(db, `lastOnline/${currentUserIdentifier}`);
        const connectedRef = ref(db, '.info/connected');
        const onlineUsersRef = ref(db, 'status');

        const unsubscribe = onValue(connectedRef, (snap) => {
            if (snap.val() === true) {
                const con = myConnectionsRef;
                onDisconnect(con).set(null); // Use remove() if set(null) doesn't clear it
                set(con, { online: true, last_changed: serverTimestamp() });
                onDisconnect(lastOnlineRef).set(serverTimestamp());
            }
        });
        
        const onlineUsersUnsubscribe = onValue(onlineUsersRef, (snapshot) => {
            const users: string[] = [];
            snapshot.forEach((childSnapshot) => {
                if (childSnapshot.val()?.online) {
                    users.push(childSnapshot.key!);
                }
            });
            setOnlineUsers(users);
        });

        return () => {
            unsubscribe();
            onlineUsersUnsubscribe();
            // Clean up my own status when I log out or unmount
            set(myConnectionsRef, null); 
        };

    }, [user]);

    return (
        <UserStatusContext.Provider value={{ onlineUsers }}>
            {children}
        </UserStatusContext.Provider>
    );
};

export const useUserStatus = () => {
    const context = useContext(UserStatusContext);
    if (context === undefined) {
        throw new Error('useUserStatus must be used within a UserStatusProvider');
    }
    return context;
};
