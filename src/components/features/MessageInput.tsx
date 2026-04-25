import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Message, MessageType } from '@/types';
import { Smile, Send, Mic, PlusCircle, Image as ImageIcon, Gift, ChevronDown, X, LayoutGrid, Paperclip, Volume2 } from 'lucide-react';
import { toast } from 'sonner';
import MiniAppPicker from './MiniAppPicker';

interface MessageInputProps {
  input: string;
  editingId: string | null;
  replyingTo: Message | null;
  imagePreview: string | null;
  showExtras: boolean;
  showEmoji: boolean;
  onInputChange: (value: string) => void;
  onSend: (content?: string, type?: MessageType, file?: File) => void;
  onToggleExtras: () => void;
  onToggleEmoji: () => void;
  onCancelEdit: () => void;
  onCancelReply: () => void;
  photoInputRef: React.RefObject<HTMLInputElement>;
  currentUserId?: string;
  conversationId?: string;
}

export default function MessageInput({
  input,
  editingId,
  replyingTo,
  imagePreview,
  showExtras,
  showEmoji,
  onInputChange,
  onSend,
  onToggleExtras,
  onToggleEmoji,
  onCancelEdit,
  onCancelReply,
  photoInputRef,
  currentUserId = '',
  conversationId
}: MessageInputProps) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showMiniApps, setShowMiniApps] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>(0);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    const frameId = animationFrameRef.current;
    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioContext = new AudioContextClass();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      setIsRecording(true);
      setRecordingTime(0);

      // Waveform drawing
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        if (!canvasRef.current || !analyserRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        animationFrameRef.current = requestAnimationFrame(draw);
        analyserRef.current.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height;
          ctx.fillStyle = 'white';
          ctx.fillRect(x, (canvas.height - barHeight) / 2, barWidth, barHeight);
          x += barWidth + 1;
        }
      };
      draw();

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const file = new File([audioBlob], `voice_${Date.now()}.wav`, { type: 'audio/wav' });
        onSend('', 'voice', file);
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
        setIsRecording(false);
      };

      mediaRecorder.start();
      const timer = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= 60) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

      return () => {
        clearInterval(timer);
        if (audioContext.state !== 'closed') audioContext.close();
      };
    } catch (err) {
      toast.error('Microphone access denied');
      setIsRecording(false);
    }
  }, [onSend, stopRecording]);


  const handleVoicePress = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  const handleSendPhoto = () => {
    photoInputRef.current?.click();
  };

  const handleFileUpload = () => {
    const file = fileInputRef.current?.files?.[0];
    if (file && file.size < 10 * 1024 * 1024) {
      onSend('', 'file', file);
    } else {
      toast.error('File too large (max 10MB)');
    }
  };

  return (
    <div className="p-2 border-t border-border flex-shrink-0 bg-[hsl(220_30%_8%)]">
      {/* Editing mode banner */}
      {editingId && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-between">
          <span className="text-xs text-blue-400">Editing message...</span>
          <button onClick={onCancelEdit} className="text-blue-400 hover:text-blue-300" aria-label="Cancel editing">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Reply preview */}
      {replyingTo && (
        <div className="px-4 py-2 border-b border-border/50 bg-secondary/30 flex-shrink-0 flex items-center justify-between mb-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground mb-0.5">Replying to {replyingTo.senderId === currentUserId ? 'You' : (replyingTo.sender?.name || 'Contact')}</p>
            <p className="text-xs text-foreground truncate">{replyingTo.content}</p>
          </div>
          <button onClick={onCancelReply} className="p-1 text-muted-foreground hover:text-foreground" aria-label="Cancel reply">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Image Preview */}
      {imagePreview && (
        <div className="px-4 py-2 border-b border-border/50 bg-secondary/30 flex-shrink-0 mb-2">
          <p className="text-xs text-muted-foreground mb-1.5">Sending photo...</p>
          <img
            src={imagePreview}
            alt="preview"
            className="w-24 h-24 rounded-lg object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      {/* Extras panel */}
      {showExtras && (
        <div className="flex-shrink-0 border-t border-border px-3 py-2 grid grid-cols-4 gap-2 mb-2 bg-[hsl(220_30%_8%)]">
          {[
            { icon: ImageIcon, label: 'Photo', fn: handleSendPhoto },
            { icon: Paperclip, label: 'File', fn: handleFileUpload },
            { icon: Gift, label: 'Red Packet', fn: () => onSend('🧧 Red Packet', 'redpacket') },
            { icon: LayoutGrid, label: 'Apps', fn: () => setShowMiniApps(!showMiniApps) },
          ].map(({ icon: Icon, label, fn }) => (
            <button
              key={label}
              onClick={fn}
              className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-secondary transition-colors"
              title={label}
              aria-label={`Send ${label.toLowerCase()}`}
            >
              <Icon size={18} className="text-muted-foreground hover:text-brand-green" />
              <span className="text-[10px] text-muted-foreground">{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main input row */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleExtras}
          className={`p-1.5 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg ${showExtras ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-secondary'}`}
          aria-label="More attachments"
          title="More actions"
        >
          <PlusCircle size={18} />
        </button>
        <button
          onClick={() => setShowMiniApps(!showMiniApps)}
          className={`p-1.5 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg ${showMiniApps ? 'text-indigo-400 bg-indigo-500/10' : 'text-muted-foreground hover:text-indigo-400 hover:bg-secondary'}`}
          aria-label="Mini-apps"
          title="Mini-apps"
        >
          <LayoutGrid size={18} />
        </button>

        {showMiniApps && conversationId && (
          <MiniAppPicker
            conversationId={conversationId}
            onClose={() => setShowMiniApps(false)}
          />
        )}
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          data-testid="message-input"
          rows={1}
          style={{ minHeight: '40px', maxHeight: '120px', resize: 'none', overflowY: 'auto' }}
          value={input}
          onChange={e => onInputChange(e.target.value)}
          placeholder={editingId ? "Edit message..." : "Message..."}
          className="flex-1 bg-secondary border border-border rounded-xl px-3 py-1.5 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent"
        />
        <button
          onClick={onToggleEmoji}
          className={`p-1.5 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg ${showEmoji ? 'text-yellow-400 bg-yellow-500/10' : 'text-muted-foreground hover:text-yellow-400 hover:bg-secondary'}`}
          aria-label="Emoji picker"
          title="Emoji & stickers"
        >
          <Smile size={18} />
        </button>
        {input.trim() ? (
          <button
            data-testid="send-button"
            onClick={() => onSend()}
            className="w-9 h-9 rounded-xl gradient-green text-white flex items-center justify-center hover:opacity-90 transition-opacity flex-shrink-0"
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        ) : isRecording ? (
          <button
            onMouseUp={handleVoicePress}
            onTouchEnd={handleVoicePress}
            onMouseLeave={handleVoicePress}
            className="w-20 h-11 relative rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-red-500/25 flex-shrink-0"
            aria-label="Release to send voice"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-600 opacity-20 rounded-2xl animate-pulse" />
            <Volume2 size={18} />
            <span className="text-xs font-mono ml-1">{Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}</span>
            {canvasRef.current && (
              <canvas
                ref={canvasRef}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-16 h-4"
                width={64}
                height={16}
              />
            )}
          </button>
        ) : (
          <button
            onMouseDown={handleVoicePress}
            onTouchStart={handleVoicePress}
            className="w-16 h-11 rounded-2xl bg-secondary border-2 border-dashed border-border text-muted-foreground hover:text-brand-green hover:border-green-500/40 flex items-center justify-center transition-all flex-shrink-0 group hover:scale-[1.02]"
            aria-label="Hold to record voice"
          >
            <Mic size={20} className="group-hover:scale-110 transition-transform" />
            <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity ml-1">Hold</span>
          </button>
        )}
      </div>

      {/* Emoji panel */}
      {showEmoji && (
        <div className="flex-shrink-0 border-t border-border p-3 grid grid-cols-6 gap-2 mt-2 bg-[hsl(220_30%_8%)]">
          {['😄', '🎉', '🔥', '💯', '🙈', '😎', '🥳', '💸', '🤝', '👋', '🫡', '❤️'].map(emoji => (
            <button
              key={emoji}
              onClick={() => onSend(emoji, 'sticker')}
              className="text-2xl h-11 flex items-center justify-center rounded-xl hover:bg-secondary transition-colors"
              aria-label={`Send ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Hidden inputs */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        id="photo-upload"
        aria-label="Upload photo"
        title="Upload photo"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && file.type.startsWith('image/')) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d')!;
            const img = new Image();
            img.onload = () => {
              canvas.width = Math.min(img.width, 1024);
              canvas.height = (canvas.width / img.width) * img.height;
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.toBlob((blob) => {
                if (blob) {
                  const compressedFile = new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() });
                  const reader = new FileReader();
                  reader.onload = () => {
                    onSend('', 'image', compressedFile);
                  };
                  reader.readAsDataURL(compressedFile);
                }
              }, 'image/jpeg', 0.8);
            };
            img.src = URL.createObjectURL(file);
          } else {
            onSend('', 'image', file!);
          }
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,.pdf,.doc,.docx"
        className="sr-only"
        id="file-upload"
        aria-label="Upload file"
        title="Upload file"
        onChange={handleFileUpload}
      />
    </div>
  );
}

