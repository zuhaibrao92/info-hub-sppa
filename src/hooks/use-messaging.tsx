

'use client';

import * as React from 'react';
import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { useAuth } from '@/context/auth-context';
import { 
    Message, 
    sendMessageFS, 
    getMessages, 
    listenForUnreadMessages,
    markMessagesAsRead
} from '@/lib/firebase/messaging';
import { addLog } from '@/lib/firebase/firestore';
import { useToast } from './use-toast';
import { Button } from '@/components/ui/button';
import { districtSortOrder, officerRoles } from '@/lib/constants';

export const ADMIN_IDENTIFIER = 'ADM'; 
export const GENERAL_CHANNEL_ID = '__GENERAL__';

interface MessagingContextType {
    hasUnread: boolean;
    setHasUnread: (hasUnread: boolean) => void;
}

const MessagingContext = createContext<MessagingContextType | undefined>(undefined);

// This provider wraps the whole app to provide a global unread status.
export const MessagingProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const [hasUnread, setHasUnread] = useState(false);
    const { toast } = useToast();
    const audioContextRef = useRef<AudioContext | null>(null);
    const lastMessageTimestampRef = useRef<Record<string, number>>({});


    const playNotificationSound = useCallback(() => {
        if (typeof window === 'undefined') return;
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const oscillator = audioContextRef.current.createOscillator();
        const gainNode = audioContextRef.current.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContextRef.current.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioContextRef.current.currentTime);
        gainNode.gain.setValueAtTime(0.1, audioContextRef.current.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContextRef.current.currentTime + 0.5);
        oscillator.start(audioContextRef.current.currentTime);
        oscillator.stop(audioContextRef.current.currentTime + 0.5);
    }, []);

    useEffect(() => {
        if (!user) {
            setHasUnread(false);
            return;
        }
        
        const currentUserIdentifier = user.role === 'Admin' ? ADMIN_IDENTIFIER : user.role === 'District' ? user!.district! : user.role;
        
        let channelsToMonitor: string[] = [GENERAL_CHANNEL_ID];
        
        const allPossibleRecipients = [...new Set([...districtSortOrder, ...officerRoles, ADMIN_IDENTIFIER])];
        
        allPossibleRecipients.forEach(recipient => {
            if (recipient && recipient !== currentUserIdentifier) {
                channelsToMonitor.push([currentUserIdentifier, recipient].sort().join('-'));
            }
        });
        
        const uniqueChannels = [...new Set(channelsToMonitor)];

        const unsubscribes = uniqueChannels.map(channelId => {
            return listenForUnreadMessages(channelId, currentUserIdentifier, (channelHasUnread, latestMessage) => {
                 if (latestMessage && latestMessage.senderId !== currentUserIdentifier) {
                    const messageTime = latestMessage.timestamp?.getTime() || 0;
                    
                    const lastSeenTimeKey = `lastSeen_${channelId}`;
                    const lastSeenTime = Number(localStorage.getItem(lastSeenTimeKey) || 0);

                    if (messageTime > lastSeenTime) {
                        setHasUnread(true);
                        playNotificationSound();
                        toast({
                            title: `New Message from ${latestMessage.senderName}`,
                            description: latestMessage.message || `Sent a ${latestMessage.fileType?.startsWith('image/') ? 'image' : 'file'}.`,
                            // Action is removed to avoid dependency on DataContext here
                        });
                    }
                }
            });
        });
        
        return () => unsubscribes.forEach(unsub => unsub());

    }, [user, playNotificationSound, toast]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                const storedUnread = localStorage.getItem('hasUnread') === 'true';
                setHasUnread(storedUnread);
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        
        // Initial sync
        const storedUnread = localStorage.getItem('hasUnread') === 'true';
        setHasUnread(storedUnread);

        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    useEffect(() => {
        localStorage.setItem('hasUnread', String(hasUnread));
    }, [hasUnread]);
    
    const value = { hasUnread, setHasUnread };

    return (
        <MessagingContext.Provider value={value}>
            {children}
        </MessagingContext.Provider>
    );
};


export const useMessaging = (channelIdOrIds: string | string[] | null) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [conversations, setConversations] = useState<Record<string, { messages: Message[], latestMessageTimestamp: number }>>({});
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const globalContext = useContext(MessagingContext);

    if (globalContext === undefined) {
        throw new Error('useMessaging must be used within a MessagingProvider');
    }

    const { hasUnread, setHasUnread } = globalContext;

    const latestMessageTimestamp = React.useMemo(() => {
        if (typeof channelIdOrIds === 'string') {
            return conversations[channelIdOrIds]?.latestMessageTimestamp || 0;
        } else {
            return Object.values(conversations).reduce((max, convo) => Math.max(max, convo.latestMessageTimestamp), 0);
        }
    }, [conversations, channelIdOrIds]);

    useEffect(() => {
        if (!user || !channelIdOrIds) {
            setMessages([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        const channels = Array.isArray(channelIdOrIds) ? channelIdOrIds : [channelIdOrIds];

        const unsubscribes = channels.map(channelId => {
            return getMessages(channelId, (newMessages) => {
                setConversations(prev => {
                    const latestTimestamp = newMessages.reduce((max, msg) => Math.max(max, msg.timestamp?.getTime() || 0), 0);
                    return {
                        ...prev,
                        [channelId]: {
                            messages: newMessages,
                            latestMessageTimestamp: latestTimestamp,
                        }
                    };
                });

                if (channelId === channelIdOrIds) {
                    setMessages(newMessages);
                }
                
                const readerId = user.role === 'Admin' ? ADMIN_IDENTIFIER : user.role === 'District' ? user.district! : user.role;
                markMessagesAsRead(channelId, readerId).then(() => {
                    const lastSeenTimeKey = `lastSeen_${channelId}`;
                    localStorage.setItem(lastSeenTimeKey, String(Date.now()));
                    
                    const latestMessage = newMessages[newMessages.length -1];
                    if (latestMessage?.senderId !== readerId) {
                         setHasUnread(false);
                    }
                });
            });
        });

        setLoading(false);
        return () => unsubscribes.forEach(unsub => unsub());
        
    }, [user, channelIdOrIds, setHasUnread]);

    const sendMessage = useCallback(async (message: string, currentChannelId: string, file?: File | null, replyTo?: Message | null) => {
        if (!user || !currentChannelId) return;
        if (!message.trim() && !file) return;

        const senderId = user.role === 'Admin' ? ADMIN_IDENTIFIER : user.role === 'District' ? user.district! : user.role;

        try {
            await sendMessageFS(senderId, user.name, currentChannelId, message.trim(), file, replyTo);

            let logMessage = message.trim();
            if (file) {
                 const fileNotice = `[Sent ${file.type.startsWith('image/') ? 'an image' : 'a file'}: ${file.name}]`;
                 logMessage = logMessage ? `${logMessage} ${fileNotice}` : fileNotice;
            }
             if (replyTo) {
                logMessage = `[Replied to ${replyTo.senderName}] ${logMessage}`;
            }

            const logChannel = currentChannelId === GENERAL_CHANNEL_ID ? 'General Hub' : `Direct Message`;
            if (logMessage) {
                await addLog(user.name, `sent a message in ${logChannel}: "${logMessage}"`);
            }
        } catch (error) {
            console.error("Failed to send message or log action:", error);
        }
    }, [user]);


    return { messages, sendMessage, loading, hasUnread, conversations, latestMessageTimestamp };
};
