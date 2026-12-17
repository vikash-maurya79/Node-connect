import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { dataStore } from '../services/dataStore';
import { canUserJoinVideoRoom, isSafeMediaUrl } from '../utils/domain';
import { verifyAuthToken } from '../utils/jwt';

interface SocketUser {
  id: string;
  name: string;
  role: 'interviewer' | 'interviewee';
  avatarUrl: string;
}

interface RoomPeer {
  socketId: string;
  user: SocketUser;
  micEnabled: boolean;
  cameraEnabled: boolean;
  screenSharing: boolean;
}

let ioInstance: Server | null = null;
const onlineUserSockets = new Map<string, Set<string>>();
const roomPeers = new Map<string, Map<string, RoomPeer>>();

export function getIo(): Server | null {
  return ioInstance;
}

function parseTokenFromSocket(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }
  const cookieHeader = socket.handshake.headers.cookie;
  if (cookieHeader) {
    const parts = cookieHeader.split(';').map((p) => p.trim());
    const match = parts.find((p) => p.startsWith('nc_token='));
    if (match) {
      return decodeURIComponent(match.slice('nc_token='.length));
    }
  }
  return null;
}

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  ioInstance = io;

  io.use(async (socket, next) => {
    const token = parseTokenFromSocket(socket);
    if (!token) {
      return next(new Error('Authentication required'));
    }
    const payload = verifyAuthToken(token);
    if (!payload) {
      return next(new Error('Invalid session token'));
    }
    const user = await dataStore.findUserById(payload.userId);
    if (!user) {
      return next(new Error('User not found'));
    }
    socket.data.user = {
      id: user.id,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
    } satisfies SocketUser;
    next();
  });

  io.on('connection', async (socket) => {
    const user = socket.data.user as SocketUser;

    // Personal notification room
    socket.join(`user:${user.id}`);

    // Track online presence
    if (!onlineUserSockets.has(user.id)) {
      onlineUserSockets.set(user.id, new Set());
    }
    onlineUserSockets.get(user.id)!.add(socket.id);
    await dataStore.updateUser(user.id, { isOnline: true, lastSeen: new Date().toISOString() });
    io.emit('user:status', { userId: user.id, isOnline: true });

    socket.on('room:join', async ({ roomId }: { roomId: string }) => {
      if (typeof roomId !== 'string' || !roomId.trim()) return;
      const cleanRoomId = roomId.trim();
      const interview = await dataStore.findInterviewByRoomId(cleanRoomId);

      if (!interview || !canUserJoinVideoRoom(interview, user.id)) {
        socket.emit('room:error', { message: 'You are not authorized to join this interview room.' });
        return;
      }

      socket.join(`room:${cleanRoomId}`);
      socket.data.activeRoomId = cleanRoomId;

      if (!roomPeers.has(cleanRoomId)) {
        roomPeers.set(cleanRoomId, new Map());
      }
      const peersMap = roomPeers.get(cleanRoomId)!;

      // Remove stale sockets for the same user if reconnecting
      for (const [existingSocketId, existingPeer] of peersMap.entries()) {
        if (existingPeer.user.id === user.id && existingSocketId !== socket.id) {
          peersMap.delete(existingSocketId);
        }
      }

      const existingPeers = Array.from(peersMap.values());
      const newPeer: RoomPeer = {
        socketId: socket.id,
        user,
        micEnabled: true,
        cameraEnabled: true,
        screenSharing: false,
      };
      peersMap.set(socket.id, newPeer);

      socket.emit('room:peers', { peers: existingPeers });
      socket.to(`room:${cleanRoomId}`).emit('peer:joined', { peer: newPeer });

      if (interview.status === 'scheduled' || interview.status === 'accepted') {
        await dataStore.updateInterview(interview.id, { status: 'in_progress' });
      }
    });

    socket.on('room:leave', ({ roomId }: { roomId?: string }) => {
      const targetRoom = roomId || (socket.data.activeRoomId as string | undefined);
      if (!targetRoom) return;
      leaveRoom(socket, targetRoom);
    });

    socket.on(
      'webrtc:offer',
      ({ roomId, targetSocketId, offer }: { roomId: string; targetSocketId: string; offer: unknown }) => {
        if (!roomId || !targetSocketId || !offer) return;
        if (socket.data.activeRoomId !== roomId) return;
        io.to(targetSocketId).emit('webrtc:offer', {
          fromSocketId: socket.id,
          fromUser: user,
          offer,
        });
      }
    );

    socket.on(
      'webrtc:answer',
      ({ roomId, targetSocketId, answer }: { roomId: string; targetSocketId: string; answer: unknown }) => {
        if (!roomId || !targetSocketId || !answer) return;
        if (socket.data.activeRoomId !== roomId) return;
        io.to(targetSocketId).emit('webrtc:answer', {
          fromSocketId: socket.id,
          answer,
        });
      }
    );

    socket.on(
      'webrtc:ice-candidate',
      ({
        roomId,
        targetSocketId,
        candidate,
      }: {
        roomId: string;
        targetSocketId: string;
        candidate: unknown;
      }) => {
        if (!roomId || !targetSocketId || !candidate) return;
        if (socket.data.activeRoomId !== roomId) return;
        io.to(targetSocketId).emit('webrtc:ice-candidate', {
          fromSocketId: socket.id,
          candidate,
        });
      }
    );

    socket.on(
      'media:state',
      ({
        roomId,
        micEnabled,
        cameraEnabled,
        screenSharing,
      }: {
        roomId: string;
        micEnabled: boolean;
        cameraEnabled: boolean;
        screenSharing: boolean;
      }) => {
        if (socket.data.activeRoomId !== roomId) return;
        const peersMap = roomPeers.get(roomId);
        const peer = peersMap?.get(socket.id);
        if (peer) {
          peer.micEnabled = Boolean(micEnabled);
          peer.cameraEnabled = Boolean(cameraEnabled);
          peer.screenSharing = Boolean(screenSharing);
        }
        socket.to(`room:${roomId}`).emit('media:state', {
          socketId: socket.id,
          userId: user.id,
          micEnabled: Boolean(micEnabled),
          cameraEnabled: Boolean(cameraEnabled),
          screenSharing: Boolean(screenSharing),
        });
      }
    );

    socket.on(
      'chat:send',
      async (
        {
          roomId,
          content,
          imageUrl,
          clientTempId,
        }: { roomId: string; content?: string; imageUrl?: string; clientTempId?: string },
        ack?: (res: { ok: boolean; message?: unknown; error?: string }) => void
      ) => {
        try {
          if (typeof roomId !== 'string' || !roomId.trim()) {
            ack?.({ ok: false, error: 'Room ID is required' });
            return;
          }
          const cleanRoomId = roomId.trim();
          const interview = await dataStore.findInterviewByRoomId(cleanRoomId);
          if (!interview || !canUserJoinVideoRoom(interview, user.id)) {
            ack?.({ ok: false, error: 'Unauthorized room access' });
            return;
          }

          const cleanText = typeof content === 'string' ? content.trim().slice(0, 2000) : '';
          const cleanImage = typeof imageUrl === 'string' ? imageUrl.trim() : '';

          if (!cleanText && !cleanImage) {
            ack?.({ ok: false, error: 'Message content or image is required' });
            return;
          }
          if (cleanImage && !isSafeMediaUrl(cleanImage)) {
            ack?.({ ok: false, error: 'Invalid image URL' });
            return;
          }

          const messageType = cleanText && cleanImage ? 'mixed' : cleanImage ? 'image' : 'text';
          const saved = await dataStore.createMessage({
            roomId: cleanRoomId,
            interviewId: interview.id,
            senderId: user.id,
            senderName: user.name,
            senderRole: user.role,
            content: cleanText,
            imageUrl: cleanImage,
            messageType,
            deliveryStatus: 'delivered',
          });

          io.to(`room:${cleanRoomId}`).emit('chat:message', {
            ...saved,
            clientTempId,
          });
          ack?.({ ok: true, message: saved });
        } catch {
          ack?.({ ok: false, error: 'Failed to send message' });
        }
      }
    );

    socket.on('chat:typing', ({ roomId, isTyping }: { roomId: string; isTyping: boolean }) => {
      if (socket.data.activeRoomId !== roomId) return;
      socket.to(`room:${roomId}`).emit('chat:typing', {
        userId: user.id,
        name: user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', async () => {
      const activeRoomId = socket.data.activeRoomId as string | undefined;
      if (activeRoomId) {
        leaveRoom(socket, activeRoomId);
      }

      const sockets = onlineUserSockets.get(user.id);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUserSockets.delete(user.id);
          await dataStore.updateUser(user.id, {
            isOnline: false,
            lastSeen: new Date().toISOString(),
          });
          io.emit('user:status', { userId: user.id, isOnline: false });
        }
      }
    });
  });

  function leaveRoom(socket: Socket, roomId: string) {
    socket.leave(`room:${roomId}`);
    if (socket.data.activeRoomId === roomId) {
      socket.data.activeRoomId = undefined;
    }
    const peersMap = roomPeers.get(roomId);
    if (peersMap) {
      const existed = peersMap.delete(socket.id);
      if (existed) {
        socket.to(`room:${roomId}`).emit('peer:left', {
          socketId: socket.id,
          userId: (socket.data.user as SocketUser).id,
        });
      }
      if (peersMap.size === 0) {
        roomPeers.delete(roomId);
      }
    }
  }

  return io;
}
