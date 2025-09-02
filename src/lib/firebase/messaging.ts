

'use client';
import { getDb } from './config';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, writeBatch, getDocs, Unsubscribe, doc, updateDoc, arrayUnion, orderBy, limit } from 'firebase/firestore';
import { uploadChatAttachment } from './firestore';

export const ADMIN_IDENTIFIER = 'ADM';
export const GENERAL_CHANNEL_ID = '__GENERAL__';
const MESSAGES_COLLECTION = 'messages';

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  channelId: string; 
  message?: string;
  timestamp: Date;
  readBy: string[];
  fileUrl?: string | null;
  fileName?: string;
  fileType?: string;
  replyToId?: string;
  replyToSender?: string;
  replyToMessage?: string;
}

export const sendMessageFS = async (senderId: string, senderName: string, channelId: string, message: string, file?: File | null, replyTo?: Message | null) => {
  if (!message.trim() && !file) return;

  const db = getDb();
  let fileInfo: { url: string | null; name: string; type: string } | undefined = undefined;
    
  if (file) {
      const downloadURL = await uploadChatAttachment(file, channelId);
      fileInfo = {
          url: downloadURL,
          name: file.name,
          type: file.type
      };
  }

  await addDoc(collection(db, MESSAGES_COLLECTION), {
    senderId,
    senderName,
    channelId,
    message: message || '',
    timestamp: serverTimestamp(),
    readBy: [senderId],
    fileUrl: fileInfo?.url || null,
    fileName: fileInfo?.name || null,
    fileType: fileInfo?.type || null,
    replyToId: replyTo?.id || null,
    replyToSender: replyTo?.senderName || null,
    replyToMessage: replyTo?.message || null,
  });
};

export const getMessages = (channelId: string, callback: (messages: Message[]) => void): Unsubscribe => {
  const db = getDb();
  
  const q = query(
    collection(db, MESSAGES_COLLECTION),
    where('channelId', '==', channelId)
    // orderBy('timestamp', 'asc') // This requires a composite index, doing client-side sort instead.
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const newMessages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate()
    } as Message));

    // Sort messages by timestamp on the client side
    newMessages.sort((a, b) => (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0));

    callback(newMessages);
  }, (error) => {
    console.error(`Error fetching messages for channel ${channelId}:`, error);
  });

  return unsubscribe;
};

export const markMessagesAsRead = async (channelId: string, readerId: string) => {
    if (channelId === GENERAL_CHANNEL_ID) {
        // For general channel, just update the last seen timestamp
        const q = query(collection(getDb(), MESSAGES_COLLECTION), where('channelId', '==', channelId));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            const latestMessage = snapshot.docs
                .map(d => d.data())
                .sort((a, b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0))[0];
            const lastMessageTimestamp = latestMessage?.timestamp?.toMillis() || Date.now();
            localStorage.setItem(`lastSeen_${channelId}`, String(lastMessageTimestamp));
        }
        return;
    }

    const db = getDb();
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('channelId', '==', channelId)
    );
    
    try {
        const snapshot = await getDocs(q);
        if (snapshot.empty) return;

        const batch = writeBatch(db);
        let batchHasWrites = false;

        snapshot.docs.forEach(document => {
            const message = document.data() as Message;
            // Mark as read if the readerId is not already in the readBy array
            if (!message.readBy || !message.readBy.includes(readerId)) {
                const messageRef = doc(db, MESSAGES_COLLECTION, document.id);
                batch.update(messageRef, {
                    readBy: arrayUnion(readerId)
                });
                batchHasWrites = true;
            }
        });
        
        if (batchHasWrites) {
            await batch.commit();
        }
    } catch (error) {
        console.error("Error marking messages as read:", error);
    }
};

export const listenForUnreadMessages = (channelId: string, readerId: string, callback: (hasUnread: boolean, latestMessage: Message | null) => void): Unsubscribe => {
    const db = getDb();
    const q = query(
        collection(db, MESSAGES_COLLECTION), 
        where('channelId', '==', channelId)
        // orderBy('timestamp', 'desc'), // This requires a composite index, doing client-side sort instead.
        // limit(1)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
            callback(false, null);
            return;
        }

        const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), timestamp: doc.data().timestamp?.toDate() } as Message));
        messages.sort((a,b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0));
        
        const latestMessage = messages[0] || null;
        if (!latestMessage) {
            callback(false, null);
            return;
        }

        let hasUnread = false;

        if (channelId === GENERAL_CHANNEL_ID) {
            // For general channel, unread is determined by comparing with a locally stored timestamp
            const lastSeenTimestamp = Number(localStorage.getItem(`lastSeen_${channelId}`) || 0);
            if (latestMessage.timestamp && latestMessage.timestamp.getTime() > lastSeenTimestamp) {
                hasUnread = true;
            }
        } else {
            // For direct messages, unread is based on the 'readBy' array
            if (latestMessage.senderId !== readerId && (!latestMessage.readBy || !latestMessage.readBy.includes(readerId))) {
                hasUnread = true;
            }
        }
        
        callback(hasUnread, latestMessage);

    }, (error) => {
        console.error("Error listening for unread messages:", error);
    });

    return unsubscribe;
};
