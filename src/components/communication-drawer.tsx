
'use client';

import * as React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useAuth } from '@/context/auth-context';
import { useMessaging, ADMIN_IDENTIFIER, GENERAL_CHANNEL_ID } from '@/hooks/use-messaging';
import { ScrollArea } from './ui/scroll-area';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Send, Users, MessageSquare, Check, CheckCheck, Paperclip, X, File as FileIcon, Download, Reply, Palette } from 'lucide-react';
import { LoadingSpinner } from './loading-spinner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { districtSortOrder, officerRoles } from '@/lib/constants';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { Message } from '@/lib/firebase/messaging';
import { useUserStatus } from '@/hooks/use-user-status';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Badge } from './ui/badge';

interface CommunicationDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ChannelToggle = ({ mode, setMode }: { mode: 'general' | 'direct', setMode: (mode: 'general' | 'direct') => void }) => {
    return (
        <div className="relative grid grid-cols-2 gap-1 rounded-full p-1 bg-muted/60">
            <div
                className={cn(
                    "absolute top-1 bottom-1 w-1/2 rounded-full transition-transform duration-300 ease-in-out bg-primary",
                    mode === 'general' ? 'translate-x-0' : 'translate-x-full'
                )}
            />
            <Button
                onClick={() => setMode('general')}
                variant="ghost"
                size="sm"
                className={cn(
                    "z-10 h-8 rounded-full transition-colors",
                    mode === 'general' ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
            >
                <Users className="mr-2 h-4 w-4" />
                General
            </Button>
            <Button
                onClick={() => setMode('direct')}
                variant="ghost"
                size="sm"
                className={cn(
                    "z-10 h-8 rounded-full transition-colors",
                    mode === 'direct' ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
            >
                 <MessageSquare className="mr-2 h-4 w-4" />
                Direct
            </Button>
        </div>
    );
};

export function CommunicationDrawer({ open, onOpenChange }: CommunicationDrawerProps) {
  const { user } = useAuth();
  const [messageText, setMessageText] = React.useState('');
  const [fileToSend, setFileToSend] = React.useState<File | null>(null);
  const [replyingTo, setReplyingTo] = React.useState<Message | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const { onlineUsers } = useUserStatus();
  const { toast } = useToast();
  
  const isAdmin = user?.role === 'Admin';
  const isDistrictUser = user?.role === 'District';

  const currentUserIdentifier = isAdmin ? ADMIN_IDENTIFIER : isDistrictUser ? user!.district! : user!.role;
  
  const [mode, setMode] = React.useState<'general' | 'direct'>('general');
  const [directRecipient, setDirectRecipient] = React.useState<string>(isAdmin ? '' : ADMIN_IDENTIFIER);
  
  const chatThemes = ['default', 'ocean', 'sunset', 'space'] as const;
  type ChatTheme = typeof chatThemes[number];
  const [chatTheme, setChatTheme] = React.useState<ChatTheme>('default');

  const cycleChatTheme = () => {
    const currentIndex = chatThemes.indexOf(chatTheme);
    const nextIndex = (currentIndex + 1) % chatThemes.length;
    setChatTheme(chatThemes[nextIndex]);
  };
  
  const directMessageRecipients = React.useMemo(() => {
    if (isDistrictUser) {
      const recipients = [ADMIN_IDENTIFIER, ...officerRoles];
      return [...new Set(recipients)].filter(r => r && r !== currentUserIdentifier);
    } else {
      const recipients = [...districtSortOrder, ...officerRoles, ADMIN_IDENTIFIER];
      return [...new Set(recipients)].filter(r => r && r !== currentUserIdentifier);
    }
  }, [isDistrictUser, currentUserIdentifier]);
  
  const { messages: generalMessages, latestMessageTimestamp: latestGeneralTimestamp } = useMessaging(GENERAL_CHANNEL_ID);
  
  const directMessageChannels = React.useMemo(() => {
    return directMessageRecipients.map(recipient => [currentUserIdentifier, recipient].sort().join('-'));
  }, [directMessageRecipients, currentUserIdentifier]);
  
  const { conversations, latestMessageTimestamp: latestDirectTimestamp } = useMessaging(directMessageChannels);

  React.useEffect(() => {
    if (open) {
      if (latestDirectTimestamp > latestGeneralTimestamp) {
        const latestChannel = Object.keys(conversations).reduce((latest, channel) => {
            const currentLatestTime = conversations[channel]?.latestMessageTimestamp || 0;
            return currentLatestTime > (conversations[latest]?.latestMessageTimestamp || 0) ? channel : latest;
        }, Object.keys(conversations)[0]);

        if (latestChannel) {
            const recipient = latestChannel.replace(currentUserIdentifier, '').replace('-', '');
            if (directMessageRecipients.includes(recipient)) {
                setMode('direct');
                setDirectRecipient(recipient);
            }
        }
      } else {
        setMode('general');
        setDirectRecipient('');
      }
    }
  }, [open, latestGeneralTimestamp, latestDirectTimestamp, conversations, currentUserIdentifier, directMessageRecipients]);
  
  const channelId = React.useMemo(() => {
    if (mode === 'general') return GENERAL_CHANNEL_ID;
    if (!directRecipient || !currentUserIdentifier) return null;
    return [currentUserIdentifier, directRecipient].sort().join('-');
  }, [mode, directRecipient, currentUserIdentifier]);

  const { messages, sendMessage, loading } = useMessaging(channelId);
  

  const handleSendMessage = async () => {
    if ((!messageText.trim() && !fileToSend) || !channelId) return;

    try {
        await sendMessage(messageText, channelId, fileToSend, replyingTo);
        setMessageText('');
        setFileToSend(null);
        setReplyingTo(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    } catch (error) {
        console.error("Failed to send message:", error);
        toast({
            variant: "destructive",
            title: "Send Failed",
            description: "Could not send your message. Please try again.",
        });
    }
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
            variant: "destructive",
            title: "File Too Large",
            description: "Please select a file smaller than 5MB.",
        });
        return;
      }
      setFileToSend(file);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const scrollToBottom = () => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
      // A slight delay gives the DOM time to render the new messages before scrolling
      const timer = setTimeout(scrollToBottom, 100);
      return () => clearTimeout(timer);
  }, [messages, open]);
  
  const getSheetBackgroundClass = () => {
    switch (chatTheme) {
        case 'ocean':
            return 'bg-gradient-to-br from-blue-100 to-cyan-100 dark:from-blue-900/50 dark:to-cyan-900/50';
        case 'sunset':
            return 'bg-gradient-to-br from-orange-100 to-rose-100 dark:from-orange-900/50 dark:to-rose-900/50';
        case 'space':
            return 'bg-gradient-to-br from-slate-900 to-slate-800';
        default:
            return 'bg-background';
    }
  };

  const sheetContentClasses = cn(
    "flex flex-col sm:max-w-sm p-0",
    getSheetBackgroundClass()
  );
  
  const inputFooterClasses = cn("flex flex-col space-y-2 mt-auto p-3 bg-background/80 backdrop-blur-sm border-t");
  
  const sentMessageBg = 'bg-gradient-to-br from-primary via-primary/90 to-blue-600';


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sheetContentClasses}>
        <SheetHeader className="flex flex-row justify-between items-center p-3 border-b text-center">
          <SheetTitle className="text-foreground">Communication Hub</SheetTitle>
           <div className="flex items-center gap-2">
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger>
                           <Badge variant="secondary" className="flex items-center gap-1.5">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                              </span>
                              {onlineUsers.length} Online
                           </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="font-semibold">Online Users:</p>
                             <ul className="list-disc pl-4 text-xs">
                                {onlineUsers.map(u => <li key={u}>{u}</li>)}
                            </ul>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <Button variant="ghost" size="icon" onClick={cycleChatTheme}>
                    <Palette className="h-5 w-5" />
                    <span className="sr-only">Change Chat Theme</span>
                </Button>
           </div>
        </SheetHeader>
        
        <div className="p-3 space-y-3 border-b">
           <ChannelToggle mode={mode} setMode={setMode} />

            {mode === 'direct' && (
                <Select onValueChange={setDirectRecipient} value={directRecipient}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a recipient..." />
                    </SelectTrigger>
                    <SelectContent>
                        {directMessageRecipients.map(recipient => (
                            <SelectItem key={recipient} value={recipient!}>
                                <div className="flex items-center gap-2">
                                     {onlineUsers.includes(recipient!) && (
                                        <span className="h-2 w-2 rounded-full bg-green-500" />
                                     )}
                                     <span>{recipient}</span>
                                </div>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        </div>
        

        <ScrollArea className="flex-grow my-2">
          <div className="space-y-4 p-4">
            {loading ? (
                 <div className="flex justify-center items-center h-full">
                    <LoadingSpinner />
                 </div>
            ) : !channelId ? (
                <div className="text-center text-muted-foreground p-8">
                    {mode === 'direct' ? "Please select a recipient to start a conversation." : "General chat for all users."}
                </div>
            ) : messages.length > 0 ? (
              messages.map(msg => {
                const isSentByMe = msg.senderId === currentUserIdentifier;
                const isRead = mode === 'direct' && msg.readBy && directRecipient ? msg.readBy.includes(directRecipient) : false;
                
                return (
                    <div
                      key={msg.id}
                      className={cn(
                        'group flex flex-col gap-1 w-fit max-w-[85%]',
                         isSentByMe ? 'self-end' : 'self-start'
                      )}
                    >
                        <div className={cn('flex items-center', isSentByMe ? 'justify-end' : 'justify-start')}>
                             <p className="text-xs font-semibold text-muted-foreground px-1">{isSentByMe ? "You" : msg.senderName}</p>
                        </div>
                        <div
                            className={cn(
                                "relative flex flex-col gap-1 p-2.5 rounded-xl shadow-md",
                                isSentByMe
                                    ? `${sentMessageBg} text-primary-foreground rounded-br-none`
                                    : 'bg-muted text-muted-foreground rounded-bl-none'
                            )}
                        >
                            <Button variant="ghost" size="icon" className="absolute top-0 right-0 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setReplyingTo(msg)}>
                                <Reply className="h-4 w-4" />
                            </Button>
                        
                            {msg.replyToId && (
                                <div className="border-l-2 border-primary/50 pl-2 text-xs opacity-80 mb-1 bg-black/10 p-1.5 rounded-md">
                                    <p className="font-semibold">{msg.replyToSender}</p>
                                    <p className="truncate">{msg.replyToMessage || "an attachment"}</p>
                                </div>
                            )}

                           {msg.message && <p className="text-sm break-words whitespace-pre-wrap">{msg.message}</p>}

                           {msg.fileUrl && msg.fileType?.startsWith('image/') && (
                               <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="relative h-40 w-40 mt-1 cursor-pointer">
                                    <Image src={msg.fileUrl} alt={msg.fileName || 'Uploaded image'} layout="fill" objectFit="cover" className="rounded-md" />
                               </a>
                           )}

                           {msg.fileUrl && !msg.fileType?.startsWith('image/') && (
                               <a 
                                 href={msg.fileUrl}
                                 target="_blank"
                                 rel="noopener noreferrer"
                                 className="flex items-center gap-3 p-2 mt-1 bg-background/20 rounded-lg hover:bg-background/40"
                                >
                                  <FileIcon className="h-6 w-6 flex-shrink-0" />
                                  <span className="text-sm truncate flex-grow">{msg.fileName || 'Download file'}</span>
                                  <Download className="h-5 w-5 flex-shrink-0" />
                               </a>
                           )}
                        </div>
                        <div className={cn("flex items-center gap-1.5 mt-1", isSentByMe ? 'self-end' : 'self-start')}>
                            <p className="text-xs text-muted-foreground">
                                {msg.timestamp ? format(msg.timestamp, 'HH:mm') : '...'}
                            </p>
                            {isSentByMe && mode === 'direct' && (
                                isRead ? <CheckCheck className="h-4 w-4 text-blue-500" /> : <Check className="h-4 w-4 text-muted-foreground" />
                            )}
                        </div>
                    </div>
                )
              })
            ) : (
              <div className="text-center text-muted-foreground p-8">
                No messages yet. Start the conversation!
              </div>
            )}
             <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
        <SheetFooter className={inputFooterClasses}>
            {replyingTo && (
                <div className="flex items-center justify-between p-2 rounded-md text-sm bg-muted">
                    <div className="truncate">
                        <p className="font-semibold text-xs">Replying to {replyingTo.senderName}</p>
                        <p className="truncate text-xs">{replyingTo.message || "an attachment"}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyingTo(null)}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            )}
             {fileToSend && (
                <div className="flex items-center justify-between p-2 rounded-md text-sm bg-muted">
                    <span className="truncate">{fileToSend.name}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setFileToSend(null)}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
             )}
            <div className="relative flex w-full items-center">
                 <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                 <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute left-1 top-1/2 -translate-y-1/2 text-muted-foreground"
                    onClick={() => fileInputRef.current?.click()} 
                    disabled={!channelId || loading}
                 >
                    <Paperclip className="h-5 w-5" />
                    <span className="sr-only">Attach File</span>
                </Button>
                <Input
                    id="message"
                    placeholder="Type a message..."
                    value={messageText}
                    onChange={e => setMessageText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-grow pl-10 pr-12"
                    autoComplete='off'
                    disabled={!channelId || loading}
                />
                <Button 
                    type="submit" 
                    size="icon" 
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 bg-primary hover:bg-primary/90" 
                    onClick={handleSendMessage} 
                    disabled={!channelId || loading || (!messageText.trim() && !fileToSend)}
                >
                 <Send className="h-4 w-4" />
                 <span className="sr-only">Send</span>
                </Button>
            </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
