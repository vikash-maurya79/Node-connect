import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorOff,
  MonitorUp,
  PhoneOff,
  Video,
  VideoOff,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Navbar } from '../components/Navbar';
import { VideoChatPanel } from '../components/VideoChatPanel';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';
import { ChatMessage, Interview, User } from '../types';
import { formatDurationTimer, getWebRtcIceServers } from '../utils/helpers';

interface PeerInfo {
  socketId: string;
  user: Pick<User, 'id' | 'name' | 'role' | 'avatarUrl'>;
  micEnabled: boolean;
  cameraEnabled: boolean;
  screenSharing: boolean;
}

export function VideoRoomPage() {
  const { roomId = '' } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const { socket, connected: socketConnected } = useSocket();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState('');

  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [endCallOpen, setEndCallOpen] = useState(false);

  const [remotePeer, setRemotePeer] = useState<PeerInfo | null>(null);
  const [connectionState, setConnectionState] = useState<string>('Waiting for participant');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoContainerRef = useRef<HTMLDivElement | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const remoteSocketIdRef = useRef<string | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  // Fetch room metadata & initial messages
  useEffect(() => {
    let active = true;
    async function loadRoom() {
      setLoadingRoom(true);
      setRoomError('');
      try {
        const [roomRes, msgRes] = await Promise.all([
          api.get<{ interview: Interview }>(`/interviews/room/${roomId}`),
          api.get<{ messages: ChatMessage[] }>(`/messages/${roomId}`),
        ]);
        if (!active) return;
        setInterview(roomRes.data.interview);
        setMessages(msgRes.data.messages);
      } catch (err) {
        if (!active) return;
        setRoomError(extractErrorMessage(err, 'Unable to access this interview room'));
      } finally {
        if (active) setLoadingRoom(false);
      }
    }
    if (roomId) loadRoom();
    return () => {
      active = false;
    };
  }, [roomId]);

  // Interview duration timer
  useEffect(() => {
    if (loadingRoom || roomError) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [loadingRoom, roomError]);

  // Initialize local camera/mic safely
  useEffect(() => {
    if (loadingRoom || roomError) return;
    let cancelled = false;

    async function startLocalMedia() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMediaNotice('Camera/microphone unavailable in this browser context. Chat remains active.');
        setCameraEnabled(false);
        setMicEnabled(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        // Fallback: audio-only or chat-only if camera permission denied / absent
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (cancelled) {
            audioOnly.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = audioOnly;
          setCameraEnabled(false);
          setMediaNotice('Camera not detected — joined with microphone and live messaging.');
        } catch {
          setCameraEnabled(false);
          setMicEnabled(false);
          setMediaNotice('No camera or microphone detected — you can still share screens and chat.');
        }
      }
    }

    startLocalMedia();
    return () => {
      cancelled = true;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      peerConnectionRef.current?.close();
    };
  }, [loadingRoom, roomError]);

  const createPeerConnection = useCallback(
    (targetSocketId: string) => {
      peerConnectionRef.current?.close();

      const pc = new RTCPeerConnection({
        iceServers: getWebRtcIceServers(),
      });
      remoteSocketIdRef.current = targetSocketId;

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream && remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit('webrtc:ice-candidate', {
            roomId,
            targetSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === 'connected') setConnectionState('Connected');
        else if (st === 'connecting') setConnectionState('Connecting...');
        else if (st === 'disconnected' || st === 'failed') setConnectionState('Reconnecting');
      };

      peerConnectionRef.current = pc;
      return pc;
    },
    [roomId, socket]
  );

  // Join Socket.IO room & bind WebRTC signaling
  useEffect(() => {
    if (!socket || !socketConnected || loadingRoom || roomError || !roomId) return;

    socket.emit('room:join', { roomId });

    const onRoomPeers = async ({ peers }: { peers: PeerInfo[] }) => {
      if (peers.length === 0) {
        setRemotePeer(null);
        setConnectionState('Waiting for participant');
        return;
      }
      const other = peers[0];
      setRemotePeer(other);
      setConnectionState('Connecting...');
      const pc = createPeerConnection(other.socketId);
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:offer', {
          roomId,
          targetSocketId: other.socketId,
          offer,
        });
      } catch {
        // ignore offer errors if peer disconnected
      }
    };

    const onPeerJoined = ({ peer }: { peer: PeerInfo }) => {
      setRemotePeer(peer);
      setConnectionState('Participant joined — establishing video');
      showToast(`${peer.user.name} joined the interview room.`, 'info');
    };

    const onPeerLeft = ({ userId }: { socketId: string; userId: string }) => {
      setRemotePeer((prev) => (prev?.user.id === userId ? null : prev));
      setConnectionState('Participant left the room');
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
      peerConnectionRef.current?.close();
      peerConnectionRef.current = null;
    };

    const onOffer = async ({
      fromSocketId,
      fromUser,
      offer,
    }: {
      fromSocketId: string;
      fromUser: PeerInfo['user'];
      offer: RTCSessionDescriptionInit;
    }) => {
      setRemotePeer((prev) =>
        prev || {
          socketId: fromSocketId,
          user: fromUser,
          micEnabled: true,
          cameraEnabled: true,
          screenSharing: false,
        }
      );
      setConnectionState('Connecting...');
      const pc = createPeerConnection(fromSocketId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      for (const candidate of pendingIceRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceRef.current = [];
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:answer', {
        roomId,
        targetSocketId: fromSocketId,
        answer,
      });
    };

    const onAnswer = async ({ answer }: { fromSocketId: string; answer: RTCSessionDescriptionInit }) => {
      const pc = peerConnectionRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      for (const candidate of pendingIceRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      }
      pendingIceRef.current = [];
    };

    const onIceCandidate = async ({ candidate }: { fromSocketId: string; candidate: RTCIceCandidateInit }) => {
      const pc = peerConnectionRef.current;
      if (!pc || !pc.remoteDescription) {
        pendingIceRef.current.push(candidate);
        return;
      }
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    };

    const onMediaState = ({
      userId,
      micEnabled: rMic,
      cameraEnabled: rCam,
      screenSharing: rScreen,
    }: {
      userId: string;
      micEnabled: boolean;
      cameraEnabled: boolean;
      screenSharing: boolean;
    }) => {
      setRemotePeer((prev) =>
        prev && prev.user.id === userId
          ? { ...prev, micEnabled: rMic, cameraEnabled: rCam, screenSharing: rScreen }
          : prev
      );
    };

    const onRoomError = ({ message }: { message: string }) => {
      setRoomError(message);
    };

    socket.on('room:peers', onRoomPeers);
    socket.on('peer:joined', onPeerJoined);
    socket.on('peer:left', onPeerLeft);
    socket.on('webrtc:offer', onOffer);
    socket.on('webrtc:answer', onAnswer);
    socket.on('webrtc:ice-candidate', onIceCandidate);
    socket.on('media:state', onMediaState);
    socket.on('room:error', onRoomError);

    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('room:peers', onRoomPeers);
      socket.off('peer:joined', onPeerJoined);
      socket.off('peer:left', onPeerLeft);
      socket.off('webrtc:offer', onOffer);
      socket.off('webrtc:answer', onAnswer);
      socket.off('webrtc:ice-candidate', onIceCandidate);
      socket.off('media:state', onMediaState);
      socket.off('room:error', onRoomError);
    };
  }, [socket, socketConnected, loadingRoom, roomError, roomId, createPeerConnection, showToast]);

  const toggleMic = () => {
    const next = !micEnabled;
    const audioTracks = localStreamRef.current?.getAudioTracks() || [];
    audioTracks.forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
    socket?.emit('media:state', {
      roomId,
      micEnabled: next,
      cameraEnabled,
      screenSharing,
    });
  };

  const toggleCamera = () => {
    const next = !cameraEnabled;
    const videoTracks = localStreamRef.current?.getVideoTracks() || [];
    videoTracks.forEach((t) => {
      t.enabled = next;
    });
    setCameraEnabled(next);
    socket?.emit('media:state', {
      roomId,
      micEnabled,
      cameraEnabled: next,
      screenSharing,
    });
  };

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setScreenSharing(false);

    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    const sender = peerConnectionRef.current
      ?.getSenders()
      .find((s) => s.track?.kind === 'video');
    if (sender && camTrack) {
      sender.replaceTrack(camTrack).catch(() => {});
    }
    socket?.emit('media:state', {
      roomId,
      micEnabled,
      cameraEnabled,
      screenSharing: false,
    });
  }, [cameraEnabled, micEnabled, roomId, socket]);

  const toggleScreenShare = async () => {
    if (screenSharing) {
      stopScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      showToast('Screen sharing is not supported in this browser.', 'error');
      return;
    }
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = displayStream;
      const screenTrack = displayStream.getVideoTracks()[0];
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = displayStream;
      }
      const sender = peerConnectionRef.current
        ?.getSenders()
        .find((s) => s.track?.kind === 'video');
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
      }
      setScreenSharing(true);
      socket?.emit('media:state', {
        roomId,
        micEnabled,
        cameraEnabled,
        screenSharing: true,
      });
      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch {
      showToast('Screen share cancelled.', 'info');
    }
  };

  const toggleFullscreen = async () => {
    if (!videoContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await videoContainerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore fullscreen restrictions
    }
  };

  const handleEndCall = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    peerConnectionRef.current?.close();
    socket?.emit('room:leave', { roomId });
    navigate('/interviews');
  };

  if (loadingRoom) {
    return (
      <div className="min-h-screen bg-[#061e47] text-white flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-8">
          <p className="text-sm text-slate-300">Connecting to interview room {roomId}...</p>
        </div>
      </div>
    );
  }

  if (roomError || !interview) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-white border border-slate-200 p-8 text-center">
            <h1 className="text-xl font-bold text-[#061e47]">Unable to Enter Room</h1>
            <p className="mt-2 text-sm text-slate-600">{roomError || 'Room not found.'}</p>
            <Link
              to="/interviews"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1f4591] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Interviews</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const expectedPartner =
    user?.id === interview.interviewerId ? interview.interviewee : interview.interviewer;
  const remoteDisplayName = remotePeer?.user.name || expectedPartner?.name || 'Waiting for Participant';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#061e47] text-white overflow-x-hidden">
      <Navbar />

      {/* Room Top Status Bar */}
      <div className="bg-[#061e47] border-b border-[#1f4591]/70 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/interviews"
            aria-label="Back to interviews"
            className="rounded-lg border border-[#1f4591] p-1.5 text-slate-200 hover:bg-[#1f4591] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold truncate">{interview.title}</h1>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="font-mono text-[#68a4f1]">{interview.roomId}</span>
              <span aria-hidden="true">·</span>
              <span>{interview.company}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                remotePeer ? 'bg-emerald-400' : 'bg-[#68a4f1]'
              }`}
            />
            <span className="font-medium text-slate-200">{connectionState}</span>
          </div>
          <span className="font-mono tabular-nums text-sm font-semibold text-white bg-[#1f4591]/60 px-2.5 py-1 rounded-md">
            {formatDurationTimer(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.href).catch(() => {});
              showToast('Copied room link', 'success');
            }}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#2b6ad0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1f4591]"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Room Link</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Video Stage + Right Persistent Messaging Panel */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Video Stage */}
        <div
          ref={videoContainerRef}
          className="flex-1 flex flex-col justify-between p-4 sm:p-5 bg-[#061e47] min-h-[400px] lg:min-h-0 overflow-hidden"
        >
          {mediaNotice && (
            <div className="mb-3 rounded-lg bg-[#1f4591]/70 border border-[#68a4f1]/40 px-4 py-2 text-xs text-slate-100 shrink-0">
              {mediaNotice}
            </div>
          )}

          {/* Large Remote Participant Canvas */}
          <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden bg-[#0a2757] border border-[#1f4591] flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover ${
                remotePeer && remotePeer.cameraEnabled ? 'block' : 'hidden'
              }`}
            />

            {(!remotePeer || !remotePeer.cameraEnabled) && (
              <div className="flex flex-col items-center justify-center text-center p-6">
                <Avatar
                  src={remotePeer?.user.avatarUrl || expectedPartner?.avatarUrl}
                  name={remoteDisplayName}
                  size="xl"
                />
                <p className="mt-4 text-lg font-bold text-white">{remoteDisplayName}</p>
                <p className="mt-1 text-xs text-[#68a4f1]">
                  {remotePeer
                    ? remotePeer.cameraEnabled
                      ? 'Video connected'
                      : 'Camera turned off'
                    : `Share Room ID ${interview.roomId} to invite participant`}
                </p>
              </div>
            )}

            {/* Remote participant nameplate */}
            <div className="absolute left-4 bottom-4 rounded-lg bg-[#061e47]/80 backdrop-blur-xs border border-white/10 px-3 py-1.5 flex items-center gap-2 text-xs">
              <span className="font-semibold text-white">{remoteDisplayName}</span>
              {remotePeer && !remotePeer.micEnabled && (
                <MicOff className="h-3.5 w-3.5 text-red-400" aria-label="Remote mic muted" />
              )}
            </div>

            {/* Small Local Participant Video (PiP) */}
            <div className="absolute right-4 bottom-4 w-36 sm:w-48 aspect-video rounded-lg overflow-hidden bg-[#061e47] border-2 border-[#68a4f1] shadow-lg flex items-center justify-center">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${
                  cameraEnabled || screenSharing ? 'block' : 'hidden'
                }`}
              />
              {!cameraEnabled && !screenSharing && (
                <div className="flex flex-col items-center justify-center p-2 text-center">
                  <Avatar src={user?.avatarUrl} name={user?.name || 'You'} size="sm" />
                  <span className="mt-1 text-[10px] text-slate-300">Camera Off</span>
                </div>
              )}
              <span className="absolute left-2 bottom-1.5 rounded bg-[#061e47]/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                {user?.name || 'You'} (You)
              </span>
            </div>
          </div>

          {/* Video Controls Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              aria-label={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                micEnabled
                  ? 'bg-[#1f4591] hover:bg-[#2b6ad0] text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
              <span>{micEnabled ? 'Mic On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              aria-label={cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
              onClick={toggleCamera}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                cameraEnabled
                  ? 'bg-[#1f4591] hover:bg-[#2b6ad0] text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {cameraEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              <span>{cameraEnabled ? 'Camera On' : 'Camera Off'}</span>
            </button>

            <button
              type="button"
              aria-label={screenSharing ? 'Stop sharing screen' : 'Share screen'}
              onClick={toggleScreenShare}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                screenSharing
                  ? 'bg-[#68a4f1] text-[#061e47]'
                  : 'bg-[#1f4591] hover:bg-[#2b6ad0] text-white'
              }`}
            >
              {screenSharing ? <MonitorOff className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />}
              <span>{screenSharing ? 'Stop Share' : 'Share Screen'}</span>
            </button>

            <button
              type="button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>

            <button
              type="button"
              aria-label="End call"
              onClick={() => setEndCallOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              <PhoneOff className="h-4 w-4" />
              <span>End Call</span>
            </button>
          </div>
        </div>

        {/* Right Side Messaging Panel — Always Visible Alongside Video Call */}
        <div className="w-full lg:w-[390px] xl:w-[420px] h-[420px] lg:h-auto shrink-0">
          <VideoChatPanel roomId={interview.roomId} initialMessages={messages} />
        </div>
      </div>

      <ConfirmDialog
        open={endCallOpen}
        title="Leave Interview Room"
        description="Are you sure you want to end the video call and return to your interviews list?"
        confirmLabel="End Call"
        cancelLabel="Stay in Room"
        danger
        onConfirm={handleEndCall}
        onCancel={() => setEndCallOpen(false)}
      />
    </div>
  );
}
