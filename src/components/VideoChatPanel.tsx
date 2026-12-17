import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Image as ImageIcon, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import { ChatMessage } from '../types';
import { formatTimeClock } from '../utils/helpers';

interface VideoChatPanelProps {
  roomId: string;
  initialMessages: ChatMessage[];
}

export function VideoChatPanel({ roomId, initialMessages }: VideoChatPanelProps) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState<string>('');

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  useEffect(() => {
    if (!socket) return;

    const handleIncoming = (incoming: ChatMessage) => {
      if (incoming.roomId !== roomId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        if (incoming.clientTempId && prev.some((m) => m.id === incoming.clientTempId)) {
          return prev.map((m) => (m.id === incoming.clientTempId ? incoming : m));
        }
        return [...prev, incoming];
      });
    };

    const handleTyping = ({
      userId,
      name,
      isTyping,
    }: {
      userId: string;
      name: string;
      isTyping: boolean;
    }) => {
      if (userId === user?.id) return;
      setTypingUser(isTyping ? name : '');
    };

    socket.on('chat:message', handleIncoming);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:message', handleIncoming);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, roomId, user?.id]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose a valid image file (JPG, PNG, WebP, GIF).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be smaller than 5MB.', 'error');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const emitTyping = (isTyping: boolean) => {
    socket?.emit('chat:typing', { roomId, isTyping });
  };

  const handleTextChange = (value: string) => {
    setText(value);
    emitTyping(Boolean(value.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => emitTyping(false), 1600);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanText = text.trim();
    if (!cleanText && !selectedFile) return;

    setSending(true);
    emitTyping(false);

    try {
      let uploadedImageUrl = '';
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);
        const uploadRes = await api.post<{ imageUrl: string }>(
          `/messages/${roomId}/upload`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
        uploadedImageUrl = uploadRes.data.imageUrl;
      }

      const tempId = `temp-${Date.now()}`;
      const optimistic: ChatMessage = {
        id: tempId,
        roomId,
        interviewId: '',
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        content: cleanText,
        imageUrl: uploadedImageUrl,
        messageType: cleanText && uploadedImageUrl ? 'mixed' : uploadedImageUrl ? 'image' : 'text',
        deliveryStatus: 'sent',
        createdAt: new Date().toISOString(),
        clientTempId: tempId,
      };

      setMessages((prev) => [...prev, optimistic]);
      setText('');
      clearSelectedFile();

      if (socket?.connected) {
        socket.emit(
          'chat:send',
          {
            roomId,
            content: cleanText,
            imageUrl: uploadedImageUrl,
            clientTempId: tempId,
          },
          (ack?: { ok: boolean; message?: ChatMessage; error?: string }) => {
            if (ack?.ok && ack.message) {
              setMessages((prev) => prev.map((m) => (m.id === tempId ? ack.message! : m)));
            } else if (ack && !ack.ok) {
              showToast(ack.error || 'Failed to deliver message', 'error');
              setMessages((prev) => prev.filter((m) => m.id !== tempId));
            }
          }
        );
      } else {
        const res = await api.post<{ message: ChatMessage }>(`/messages/${roomId}`, {
          content: cleanText,
          imageUrl: uploadedImageUrl,
        });
        setMessages((prev) => prev.map((m) => (m.id === tempId ? res.data.message : m)));
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to send message'), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside
      aria-label="Interview Room Messaging"
      className="flex flex-col h-full bg-white border-l border-slate-200 rounded-none lg:rounded-r-xl overflow-hidden"
    >
      <div className="px-4 py-3.5 bg-[#061e47] text-white flex items-center justify-between border-b border-[#1f4591]">
        <div>
          <h2 className="text-sm font-bold">Interview Chat</h2>
          <p className="text-[11px] text-[#68a4f1]">Real-time text & image sharing</p>
        </div>
        <span className="text-[11px] font-mono text-slate-300 tabular-nums">
          {messages.length} msgs
        </span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f4f8fe]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-[#061e47]">No messages yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Share code snippets, interview notes, or diagram images without leaving the video call.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === user?.id;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 text-[11px] text-slate-500">
                  <span className="font-semibold text-[#061e47]">
                    {isOwn ? 'You' : msg.senderName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{msg.senderRole}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatTimeClock(msg.createdAt)}</span>
                </div>

                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs ${
                    isOwn
                      ? 'bg-[#1f4591] text-white rounded-br-xs'
                      : 'bg-white text-[#061e47] border border-slate-200 rounded-bl-xs'
                  }`}
                >
                  {msg.imageUrl && (
                    <a
                      href={msg.imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block mb-2 last:mb-0 overflow-hidden rounded-lg border border-black/10"
                    >
                      <img
                        src={msg.imageUrl}
                        alt="Shared attachment in interview chat"
                        referrerPolicy="no-referrer"
                        className="max-h-52 w-auto object-contain bg-slate-100"
                      />
                    </a>
                  )}
                  {msg.content && (
                    <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
                  )}
                </div>

                {isOwn && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-500">
                    {msg.deliveryStatus === 'sent' ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Sending</span>
                      </>
                    ) : (
                      <>
                        <CheckCheck className="h-3 w-3 text-[#2b6ad0]" />
                        <span>{msg.deliveryStatus === 'read' ? 'Read' : 'Delivered'}</span>
                      </>
                    )}
                  </span>
                )}
              </div>
            );
          })
        )}

        {typingUser && (
          <p className="text-xs italic text-slate-500">{typingUser} is typing...</p>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Image Preview Before Sending */}
      {previewUrl && (
        <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={previewUrl}
              alt="Upload preview"
              className="h-12 w-12 rounded-lg object-cover border border-slate-200"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#061e47] truncate">
                {selectedFile?.name}
              </p>
              <p className="text-[11px] text-slate-500">Ready to send</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Remove attached image"
            onClick={clearSelectedFile}
            className="p-1 text-slate-400 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Attach image to chat"
        />
        <button
          type="button"
          aria-label="Attach image"
          title="Attach image"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-[#2b6ad0] hover:text-[#1f4591] transition-colors"
        >
          <ImageIcon className="h-4.5 w-4.5" />
        </button>

        <input
          type="text"
          aria-label="Type a message"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Write a message or question..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#061e47] placeholder:text-slate-400 focus:border-[#2b6ad0] focus:outline-none"
        />

        <button
          type="submit"
          aria-label="Send message"
          disabled={sending || (!text.trim() && !selectedFile)}
          className="inline-flex h-10 px-3.5 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </button>
      </form>
    </aside>
  );
}
