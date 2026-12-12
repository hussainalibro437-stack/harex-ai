
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BrainCircuit, Code2, Headset, Megaphone, Mic, MicOff, PhoneOff,
  ShoppingBag, Users, Volume2, VolumeX, Sparkles, Zap, Handshake,
  Radio, Video, Settings, Languages, Crown, FlaskConical, ArrowLeft,
  Play, MonitorUp, MonitorOff,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import Sidebar from "../components/Sidebar";
import { supabase } from "../lib/supabase";

type Agent = {
  id: string;
  name: string;
  role: string;
  description: string;
  color: string;
  icon: LucideIcon;
};

const AGENTS: Agent[] = [
  {
    id: "assistant",
    name: "Ustad Ji",
    role: "Personal Assistant",
    description: "Your right-hand assistant",
    color: "#c084fc",
    icon: BrainCircuit,
  },
  {
    id: "sales",
    name: "Munshi",
    role: "Sales & Finance",
    description: "Business and money manager",
    color: "#60a5fa",
    icon: ShoppingBag,
  },
  {
    id: "social",
    name: "Editor",
    role: "AI Video Creator",
    description: "Videos, reels and social media",
    color: "#34d399",
    icon: Megaphone,
  },
  {
    id: "b2b",
    name: "Bittu Bhai",
    role: "Brand Deals Expert",
    description: "Deals and sponsorships",
    color: "#f59e0b",
    icon: Handshake,
  },
  {
    id: "website",
    name: "Code Baba",
    role: "Developer",
    description: "Websites and technology",
    color: "#22d3ee",
    icon: Code2,
  },
  {
    id: "support",
    name: "Hakeem",
    role: "Customer Support",
    description: "Customer care specialist",
    color: "#fb7185",
    icon: Headset,
  },
  {
    id: "research",
    name: "Professor Lattu",
    role: "Product Research & Innovation",
    description: "Research and new product ideas",
    color: "#a3e635",
    icon: FlaskConical,
  },
];

const LANGUAGE_CODES: Record<string, string> = {
  english: "en-US", en: "en-US",
  urdu: "ur-PK", ur: "ur-PK",
  hindi: "hi-IN", hi: "hi-IN",
  arabic: "ar-SA", ar: "ar-SA",
  spanish: "es-ES", french: "fr-FR",
  german: "de-DE", chinese: "zh-CN",
  japanese: "ja-JP", korean: "ko-KR",
  portuguese: "pt-PT", russian: "ru-RU",
  turkish: "tr-TR", italian: "it-IT",
  bengali: "bn-BD", punjabi: "pa-IN",
  persian: "fa-IR",
};

const AGENT_ALIASES: Record<string, string> = {
  marketing: "assistant",
  assistant: "assistant",
  "ustad ji": "assistant",
  ustad: "assistant",
  sales: "sales",
  munshi: "sales",
  social: "social",
  editor: "social",
  manager: "b2b",
  "brand deals": "b2b",
  "bittu bhai": "b2b",
  bittu: "b2b",
  b2b: "b2b",
  website: "website",
  developer: "website",
  "code baba": "website",
  support: "support",
  hakeem: "support",
  research: "research",
  professor: "research",
  "professor lattu": "research",
  lattu: "research",
  "product research": "research",
};

const SPEECH_THRESHOLD = 0.04;
const SPEECH_START_MS = 250;
const SILENCE_END_MS = 850;
const MIN_SPEECH_MS = 500;
const MIN_AUDIO_BYTES = 2000;

function getAgentId(agentId?: string, name?: string) {
  const id = String(agentId || "").toLowerCase().trim();
  const agentName = String(name || "").toLowerCase().trim();
  return AGENT_ALIASES[id] || AGENT_ALIASES[agentName] || id || "assistant";
}

function getAgentName(agentId?: string, originalName?: string) {
  const id = getAgentId(agentId, originalName);
  return AGENTS.find((agent) => agent.id === id)?.name || originalName || "HAREX AI";
}

function getSpeechLanguage(language: string, transcript = "") {
  const normalized = String(language || "").toLowerCase().trim();

  if (normalized.includes("urdu") || normalized === "ur") return "ur-PK";
  if (normalized.includes("hindi") || normalized === "hi") return "hi-IN";
  if (normalized.includes("arabic") || normalized === "ar") return "ar-SA";
  if (/[\u0600-\u06ff]/.test(transcript)) return "ur-PK";
  if (/[\u0900-\u097f]/.test(transcript)) return "hi-IN";

  return LANGUAGE_CODES[normalized] || "en-US";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onloadend = () => {
      const result = String(reader.result || "");
      const base64 = result.split(",")[1];

      if (!base64) {
        reject(new Error("Audio could not be prepared."));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => reject(new Error("Audio reading failed."));
    reader.readAsDataURL(blob);
  });
}

function getRecorderMimeType() {
  if (typeof MediaRecorder === "undefined") return "";

  const types = [
    "audio/webm;codecs=opus",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];

  return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

export default function AgentTeam() {
  const [meetingRoomOpen, setMeetingRoomOpen] = useState(false);
  const [meeting, setMeeting] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speakingAgent, setSpeakingAgent] = useState("");
  const [status, setStatus] = useState("Your AI team is ready");
  const [language, setLanguage] = useState("");
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [volume, setVolume] = useState(85);
  const [screenSharing, setScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

  const meetingRef = useRef(false);
  const micMutedRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const userSpeakingRef = useRef(false);
  const voiceCandidateAtRef = useRef(0);
  const speechStartedAtRef = useRef(0);
  const lastVoiceAtRef = useRef(0);
  const speechDurationRef = useRef(0);

  const processingRef = useRef(false);
  const responseIdRef = useRef(0);
  const speakerVolumeRef = useRef(0.85);
  const screenStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    speakerVolumeRef.current = speakerMuted ? 0 : volume / 100;
  }, [volume, speakerMuted]);

  const stopAgentVoice = useCallback(() => {
    responseIdRef.current += 1;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setSpeakingAgent("");
  }, []);

  const speakText = useCallback(
    (text: string, lang: string, agentName: string, token: number) => {
      return new Promise<void>((resolve) => {
        if (!("speechSynthesis" in window) || !text.trim()) {
          resolve();
          return;
        }

        if (
          token !== responseIdRef.current ||
          speakerVolumeRef.current <= 0
        ) {
          resolve();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        const langCode = getSpeechLanguage(lang, text);
        const prefix = langCode.split("-")[0];

        utterance.lang = langCode;
        utterance.rate = langCode === "ur-PK" ? 0.88 : 0.95;
        utterance.pitch = 1;
        utterance.volume = speakerVolumeRef.current;

        const voices = window.speechSynthesis.getVoices();

        const voice =
          voices.find((item) => item.lang.toLowerCase() === langCode.toLowerCase()) ||
          voices.find((item) => item.lang.toLowerCase().startsWith(prefix));

        if (voice) utterance.voice = voice;

        utterance.onstart = () => {
          if (token === responseIdRef.current) {
            setSpeakingAgent(agentName);
            setStatus(`${agentName} is speaking`);
          }
        };

        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();

        window.speechSynthesis.speak(utterance);
      });
    },
    [],
  );

  const askHarex = useCallback(
    async (audio: Blob) => {
      if (processingRef.current || audio.size < MIN_AUDIO_BYTES) return;

      processingRef.current = true;
      setProcessing(true);
      setStatus("Understanding your sentence...");

      try {
        if (!supabase) {
          throw new Error("Supabase connection is not available.");
        }

        const audioBase64 = await blobToBase64(audio);

        const { data, error } = await supabase.functions.invoke("harex-brain", {
          body: {
            audioBase64,
            mimeType: audio.type || "audio/webm",
          },
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.error || "HAREX AI could not respond.");
        }

        const transcript = String(data.transcript || "").trim();
        const detectedLanguage = String(data.language || "auto");

        if (!transcript || transcript.length < 2) {
          setStatus("I didn't catch that. Please speak again.");
          return;
        }

        setLanguage(detectedLanguage);

        const rawTurns = Array.isArray(data.turns) ? data.turns : [];

        const safeTurns = rawTurns
          .map((turn: any) => {
            const agentName = String(
              turn?.agentName || turn?.agent || turn?.name || "",
            ).trim();

            const message = String(
              turn?.text || turn?.message || turn?.content || "",
            ).trim();

            const agentId = getAgentId(turn?.agentId || turn?.id, agentName);

            return { agentName, message, agentId };
          })
          .filter((turn: any) => turn.message.length > 0);

        if (safeTurns.length === 0 && data.answer) {
          safeTurns.push({
            agentName: "Ustad Ji",
            message: String(data.answer).trim(),
            agentId: "assistant",
          });
        }

        if (safeTurns.length === 0) {
          setStatus("No clear answer received. Please try again.");
          return;
        }

        const preparedTurns = safeTurns.slice(0, 2).map((turn: any) => ({
          name: getAgentName(turn.agentId, turn.agentName),
          text: turn.message,
        }));

        processingRef.current = false;
        setProcessing(false);

        const token = ++responseIdRef.current;

        for (const turn of preparedTurns) {
          if (token !== responseIdRef.current || !meetingRef.current) break;

          await speakText(turn.text, detectedLanguage, turn.name, token);
        }

        if (token === responseIdRef.current && meetingRef.current) {
          setSpeakingAgent("");
          setStatus("Listening for your next sentence...");
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Something went wrong.";

        setStatus(message);
      } finally {
        processingRef.current = false;
        setProcessing(false);
      }
    },
    [speakText],
  );

  // Recording starts only after speech has been confirmed.
  const createRecorder = useCallback(() => {
    const stream = streamRef.current;

    if (!stream || !meetingRef.current || micMutedRef.current) return;
    if (recorderRef.current && recorderRef.current.state !== "inactive") return;

    try {
      const mimeType = getRecorderMimeType();

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        chunksRef.current = [];
        if (recorderRef.current === recorder) {
          recorderRef.current = null;
        }
        setStatus("Microphone recording error. Please try again.");
      };

      recorder.onstop = () => {
        const audio = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        chunksRef.current = [];

        if (recorderRef.current === recorder) {
          recorderRef.current = null;
        }

        const duration = speechDurationRef.current;
        speechDurationRef.current = 0;

        if (
          meetingRef.current &&
          duration >= MIN_SPEECH_MS &&
          audio.size >= MIN_AUDIO_BYTES
        ) {
          void askHarex(audio);
        }
      };

      recorder.start(250);
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Could not start recording.",
      );
    }
  }, [askHarex]);

  const startVoiceMonitor = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const samples = new Uint8Array(analyser.fftSize);

    const monitor = () => {
      if (!meetingRef.current) return;

      analyser.getByteTimeDomainData(samples);

      let sum = 0;

      for (let i = 0; i < samples.length; i++) {
        const value = (samples[i] - 128) / 128;
        sum += value * value;
      }

      const volumeLevel = Math.sqrt(sum / samples.length);
      const now = Date.now();

      if (micMutedRef.current) {
        voiceCandidateAtRef.current = 0;
        userSpeakingRef.current = false;
        animationRef.current = requestAnimationFrame(monitor);
        return;
      }

      if (volumeLevel > SPEECH_THRESHOLD) {
        lastVoiceAtRef.current = now;

        if (!voiceCandidateAtRef.current) {
          voiceCandidateAtRef.current = now;
        }

        const sustainedVoice =
          now - voiceCandidateAtRef.current >= SPEECH_START_MS;

        if (sustainedVoice && !userSpeakingRef.current) {
          userSpeakingRef.current = true;
          speechStartedAtRef.current = voiceCandidateAtRef.current;

          setListening(true);
          setStatus("Listening to your sentence...");

          // User can interrupt the AI by speaking.
          stopAgentVoice();

          // Start a new, complete audio recording.
          createRecorder();
        }
      } else {
        voiceCandidateAtRef.current = 0;

        if (
          userSpeakingRef.current &&
          now - lastVoiceAtRef.current >= SILENCE_END_MS
        ) {
          userSpeakingRef.current = false;
          setListening(false);

          speechDurationRef.current = now - speechStartedAtRef.current;

          const recorder = recorderRef.current;

          if (recorder && recorder.state === "recording") {
            setStatus("Checking your complete sentence...");
            recorder.stop();
          }
        }
      }

      animationRef.current = requestAnimationFrame(monitor);
    };

    animationRef.current = requestAnimationFrame(monitor);
  }, [stopAgentVoice, createRecorder]);

  const startMeeting = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Your browser does not support microphone access.");
      }

      if (typeof MediaRecorder === "undefined") {
        throw new Error("Audio recording is not supported in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      meetingRef.current = true;
      micMutedRef.current = false;

      setMeeting(true);
      setMicMuted(false);
      setStatus("Connecting microphone...");
      setLanguage("");

      voiceCandidateAtRef.current = 0;
      userSpeakingRef.current = false;
      speechDurationRef.current = 0;
      lastVoiceAtRef.current = 0;

      const AudioContextClass =
        window.AudioContext ||
        (window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }).webkitAudioContext;

      if (!AudioContextClass) {
        throw new Error("Audio processing is not supported.");
      }

      const audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;

      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();

      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Do not start recording silence here.
      startVoiceMonitor();

      setStatus("Listening... Speak a complete sentence.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not start meeting.";

      setStatus(message);
      meetingRef.current = false;
      setMeeting(false);

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      void audioContextRef.current?.close();
      audioContextRef.current = null;
      analyserRef.current = null;
    }
  };

  const endMeeting = useCallback(() => {
    meetingRef.current = false;
    userSpeakingRef.current = false;
    voiceCandidateAtRef.current = 0;
    speechDurationRef.current = 0;
    processingRef.current = false;

    stopAgentVoice();

    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }

    recorderRef.current = null;
    chunksRef.current = [];

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    void audioContextRef.current?.close();
    audioContextRef.current = null;
    analyserRef.current = null;

    setMeeting(false);
    setListening(false);
    setProcessing(false);
    setSpeakingAgent("");
    setMicMuted(false);
    micMutedRef.current = false;
    setStatus("Meeting ended");
  }, [stopAgentVoice]);

  const toggleMic = () => {
    const nextMuted = !micMuted;

    setMicMuted(nextMuted);
    micMutedRef.current = nextMuted;

    streamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    if (nextMuted) {
      userSpeakingRef.current = false;
      voiceCandidateAtRef.current = 0;
      speechDurationRef.current = 0;

      const recorder = recorderRef.current;

      if (recorder && recorder.state === "recording") {
        recorder.onstop = null;
        recorder.stop();
      }

      recorderRef.current = null;
      chunksRef.current = [];

      setListening(false);
      setStatus("Microphone muted");
    } else {
      setStatus("Microphone active");
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (screenSharing) {
        screenStreamRef.current?.getTracks().forEach((track) => track.stop());
        screenStreamRef.current = null;
        setScreenStream(null);
        setScreenSharing(false);
        return;
      }

      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error("Screen sharing is not supported by this browser.");
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      screenStreamRef.current = stream;
      setScreenStream(stream);
      setScreenSharing(true);

      stream.getVideoTracks()[0].onended = () => {
        screenStreamRef.current = null;
        setScreenStream(null);
        setScreenSharing(false);
      };
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Screen sharing failed.",
      );
    }
  };

  const screenVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      if (node && screenStream) {
        node.srcObject = screenStream;
      }
    },
    [screenStream],
  );

  useEffect(() => {
    return () => {
      meetingRef.current = false;

      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current);
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      const recorder = recorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());

      void audioContextRef.current?.close();
    };
  }, []);

  const activeCount = meeting ? 8 : 0;

  return (
    <div className="harex-workspace flex min-h-screen bg-[#070b14] text-white">
      <style>{`
        @keyframes harexGlow {
          0%,100% { box-shadow: 0 0 12px var(--agent-glow); }
          50% { box-shadow: 0 0 26px var(--agent-glow), 0 0 42px var(--agent-glow); }
        }
        @keyframes harexPulse {
          0%,100% { opacity: .45; transform: scale(.96); }
          50% { opacity: 1; transform: scale(1.04); }
        }
        @keyframes harexFloat {
          0%,100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .harex-active { animation: harexGlow 1.8s ease-in-out infinite; }
        .harex-orb { animation: harexFloat 4s ease-in-out infinite; }
        .harex-dot { animation: harexPulse 1.3s ease-in-out infinite; }
      `}</style>

      <Sidebar email="" onSignOut={() => {}} />

      <main className="relative min-w-0 flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_12%_0%,rgba(34,211,238,.12),transparent_32%),radial-gradient(ellipse_at_95%_15%,rgba(168,85,247,.10),transparent_28%),#080d18] p-3 md:p-6">
        <div className="pointer-events-none absolute -right-32 top-40 h-80 w-80 rounded-full bg-cyan-500/[0.04] blur-3xl" />
        <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full bg-purple-500/[0.05] blur-3xl" />

        <div className="relative mx-auto max-w-[1500px]">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="harex-orb flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/30 bg-gradient-to-br from-cyan-300/20 to-blue-600/10 shadow-lg shadow-cyan-950/30">
                <BrainCircuit size={27} className="text-cyan-200" />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight md:text-3xl">
                    HAREX <span className="text-cyan-300">AI</span>
                  </h1>
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[9px] font-bold tracking-[.18em] text-cyan-200">
                    COMMAND CENTER
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400 md:text-xs">
                  Your business. Your AI team. One powerful workspace.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 py-2.5 backdrop-blur-xl">
              <span className={`h-2 w-2 rounded-full ${meeting ? "harex-dot bg-emerald-400" : "bg-slate-500"}`} />
              <span className="text-[10px] font-bold tracking-wider text-slate-300">
                {meeting ? "LIVE MEETING" : "SYSTEM READY"}
              </span>
              <span className="mx-1 h-4 w-px bg-slate-700" />
              <Users size={14} className="text-cyan-300" />
              <span className="text-xs font-semibold text-slate-300">
                1 Owner + 7 AI
              </span>
            </div>
          </header>

          {!meetingRoomOpen ? (
            <>
              <section className="mb-6 overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-r from-[#142338] via-[#111b2d] to-[#1b1730] p-5 shadow-2xl shadow-black/20 md:p-8">
                <div className="grid items-center gap-7 lg:grid-cols-[1.3fr_.7fr]">
                  <div>
                    <div className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-cyan-300">
                      <Sparkles size={13} />
                      YOUR INTELLIGENT AI WORKSPACE
                    </div>

                    <h2 className="max-w-2xl text-3xl font-black leading-tight md:text-5xl">
                      Meet your team.
                      <br />
                      <span className="text-cyan-300">Build something big.</span>
                    </h2>

                    <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">
                      One meeting room. Seven AI specialists. Talk to your
                      team naturally and get help with your business,
                      technology, sales, content and ideas.
                    </p>

                    <button
                      onClick={() => setMeetingRoomOpen(true)}
                      className="mt-6 flex items-center gap-3 rounded-xl bg-gradient-to-r from-cyan-300 to-blue-400 px-6 py-3.5 text-sm font-black text-slate-950 shadow-xl shadow-cyan-950/30 transition hover:scale-[1.02] hover:brightness-110"
                    >
                      <Video size={18} />
                      OPEN MEETING ROOM
                      <Play size={14} />
                    </button>

                    <p className="mt-3 text-[10px] text-slate-500">
                      Your microphone starts only when you press Start Meeting.
                    </p>
                  </div>

                  <div className="relative mx-auto w-full max-w-sm">
                    <div className="absolute inset-5 rounded-full bg-cyan-400/10 blur-3xl" />
                    <div className="relative rounded-3xl border border-cyan-300/15 bg-[#0a1322]/80 p-5 shadow-2xl">
                      <div className="mb-5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-black text-white">YOUR AI CREW</p>
                          <p className="mt-1 text-[10px] text-slate-500">8 meeting participants</p>
                        </div>
                        <Crown size={20} className="text-amber-300" />
                      </div>

                      <div className="grid grid-cols-4 gap-3">
                        {AGENTS.map((agent) => {
                          const Icon = agent.icon;

                          return (
                            <div key={agent.id} className="flex flex-col items-center gap-2">
                              <div
                                className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                                style={{
                                  color: agent.color,
                                  borderColor: `${agent.color}55`,
                                  background: `${agent.color}15`,
                                }}
                              >
                                <Icon size={21} />
                              </div>
                              <span className="max-w-full truncate text-[9px] font-semibold text-slate-300">
                                {agent.name}
                              </span>
                            </div>
                          );
                        })}

                        <div className="flex flex-col items-center gap-2">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/40 bg-cyan-300/10 text-cyan-200">
                            <Crown size={21} />
                          </div>
                          <span className="text-[9px] font-semibold text-slate-300">You</span>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-3">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span className="text-[10px] font-semibold text-emerald-300">
                          All specialists are ready
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="mb-5">
                <div className="mb-4 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-white">Meet your AI specialists</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Seven dedicated experts for your business.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold tracking-wider text-slate-500">
                    07 SPECIALISTS
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {AGENTS.map((agent) => {
                    const Icon = agent.icon;

                    return (
                      <div
                        key={agent.id}
                        className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#172337] to-[#0d1523] p-4 transition duration-300 hover:-translate-y-1 hover:border-white/20"
                      >
                        <div
                          className="absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl"
                          style={{ background: `${agent.color}20` }}
                        />
                        <div className="relative flex items-center justify-between">
                          <span className="text-[9px] font-black tracking-widest text-slate-500">
                            AI SPECIALIST
                          </span>
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        </div>

                        <div
                          className="relative mt-5 flex h-12 w-12 items-center justify-center rounded-2xl border"
                          style={{
                            color: agent.color,
                            borderColor: `${agent.color}55`,
                            background: `${agent.color}16`,
                          }}
                        >
                          <Icon size={23} />
                        </div>

                        <h3 className="relative mt-4 text-base font-black text-white">{agent.name}</h3>
                        <p className="relative mt-1 min-h-8 text-[11px] leading-5 text-slate-400">{agent.role}</p>
                        <p className="relative mt-2 text-[10px] text-slate-500">{agent.description}</p>

                        <div
                          className="absolute bottom-0 left-0 h-[2px] w-full opacity-60"
                          style={{ background: agent.color }}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => {
                    if (meeting) endMeeting();
                    setMeetingRoomOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-white/[0.08]"
                >
                  <ArrowLeft size={15} />
                  BACK TO TEAM
                </button>

                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101a2a] px-3 py-2.5">
                  <span className={`h-2 w-2 rounded-full ${meeting ? "harex-dot bg-emerald-400" : "bg-slate-500"}`} />
                  <span className="text-[10px] font-bold tracking-wider text-slate-300">
                    {meeting ? "LIVE MEETING" : "MEETING ROOM READY"}
                  </span>
                  <span className="text-[10px] text-slate-500">· 8 participants</span>
                </div>
              </div>

              <section className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0d1625]/95 shadow-2xl shadow-black/30">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-gradient-to-r from-[#17263b] to-[#171a2c] px-4 py-4 md:px-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
                      <Video size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-white">HAREX Meeting Room</h2>
                      <p className="mt-1 text-[10px] text-slate-500">Voice-first AI team conference</p>
                    </div>
                  </div>

                  {!meeting ? (
                    <button
                      onClick={startMeeting}
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-blue-400 px-4 py-2.5 text-[11px] font-black text-slate-950 shadow-lg shadow-cyan-950/30 transition hover:brightness-110"
                    >
                      <Mic size={15} />
                      START MEETING
                    </button>
                  ) : (
                    <button
                      onClick={endMeeting}
                      className="flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-2.5 text-[11px] font-bold text-red-300 transition hover:bg-red-500/20"
                    >
                      <PhoneOff size={15} />
                      END MEETING
                    </button>
                  )}
                </div>

                <div className="grid gap-4 p-3 md:p-5 xl:grid-cols-[1fr_270px]">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-white">Meeting participants</h3>
                        <p className="mt-1 text-[10px] text-slate-500">
                          Owner and seven AI specialists
                        </p>
                      </div>
                      <span className="text-[9px] font-bold tracking-widest text-slate-500">LIVE TEAM VIEW</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                      <div
                        className={`relative overflow-hidden rounded-2xl border p-3 ${
                          listening
                            ? "border-emerald-400/60 bg-emerald-400/[0.08]"
                            : "border-cyan-300/20 bg-gradient-to-br from-cyan-400/[0.10] to-[#101a2a]"
                        }`}
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-[8px] font-black tracking-widest text-cyan-300">OWNER</span>
                          {listening ? (
                            <Mic size={13} className="harex-dot text-emerald-300" />
                          ) : (
                            <MicOff size={13} className="text-slate-500" />
                          )}
                        </div>

                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-lg font-black text-cyan-200">
                          Y
                        </div>
                        <p className="mt-3 text-sm font-black text-white">You</p>
                        <p className="mt-1 text-[9px] text-slate-400">Meeting Owner</p>
                        <div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-700/70">
                          <div className={`h-full rounded-full ${listening ? "w-full bg-emerald-400" : "w-1/4 bg-cyan-400"}`} />
                        </div>
                      </div>

                      {AGENTS.map((agent) => {
                        const Icon = agent.icon;
                        const active = speakingAgent === agent.name;

                        const style = {
                          "--agent-glow": `${agent.color}55`,
                          borderColor: active ? agent.color : undefined,
                          background: active
                            ? `linear-gradient(145deg, ${agent.color}22, #111827 85%)`
                            : "linear-gradient(145deg, #172337, #0d1523)",
                        } as CSSProperties;

                        return (
                          <div
                            key={agent.id}
                            className={`relative overflow-hidden rounded-2xl border p-3 transition-all duration-300 ${
                              active
                                ? "harex-active scale-[1.02]"
                                : "border-white/[0.08] hover:border-white/20"
                            }`}
                            style={style}
                          >
                            <div
                              className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full blur-2xl"
                              style={{ background: `${agent.color}18` }}
                            />

                            <div className="relative mb-3 flex items-center justify-between">
                              <span className="text-[8px] font-black tracking-widest text-slate-500">AI SPECIALIST</span>
                              <span
                                className={`h-2 w-2 rounded-full ${active ? "harex-dot" : ""}`}
                                style={{ background: active ? agent.color : "#475569" }}
                              />
                            </div>

                            <div
                              className="harex-orb relative flex h-11 w-11 items-center justify-center rounded-2xl border"
                              style={{
                                color: agent.color,
                                borderColor: `${agent.color}55`,
                                background: `${agent.color}16`,
                              }}
                            >
                              <Icon size={21} strokeWidth={1.8} />
                            </div>

                            <p className="relative mt-3 text-sm font-black text-white">{agent.name}</p>
                            <p className="relative mt-1 min-h-[27px] text-[9px] leading-4 text-slate-400">{agent.role}</p>

                            <div className="relative mt-3 flex min-h-4 items-center gap-1.5">
                              {active ? (
                                <>
                                  <Volume2 size={12} style={{ color: agent.color }} />
                                  <span className="text-[9px] font-bold" style={{ color: agent.color }}>Speaking</span>
                                </>
                              ) : (
                                <>
                                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: meeting ? "#34d399" : "#64748b" }} />
                                  <span className="text-[9px] text-slate-500">Standby</span>
                                </>
                              )}
                            </div>

                            <div className="absolute bottom-0 left-0 h-[2px] w-full opacity-50" style={{ background: agent.color }} />
                          </div>
                        );
                      })}
                    </div>

                    {screenSharing && (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-cyan-300/20 bg-black/30 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-bold text-cyan-300">
                          <MonitorUp size={14} />
                          Screen is being shared
                        </div>
                        <video
                          ref={screenVideoRef}
                          autoPlay
                          muted
                          playsInline
                          className="max-h-[300px] w-full rounded-xl bg-black object-contain"
                        />
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#111c2d] px-4 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${listening ? "bg-emerald-400/15 text-emerald-300" : "bg-cyan-400/10 text-cyan-300"}`}>
                          {listening ? <Mic size={19} /> : <Radio size={19} />}
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {listening
                              ? "HAREX is listening"
                              : speakingAgent
                                ? `${speakingAgent} is speaking`
                                : processing
                                  ? "Understanding your voice..."
                                  : meeting
                                    ? "Your team is ready"
                                    : "Voice meeting is ready"}
                          </p>
                          <p className="mt-1 truncate text-[10px] text-slate-400">{status}</p>
                        </div>
                      </div>

                      {meeting && (
                        <span className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-[9px] font-bold text-emerald-300">
                          <span className="harex-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          MICROPHONE ACTIVE
                        </span>
                      )}
                    </div>

                    <div className="mt-4 rounded-2xl border border-cyan-300/10 bg-cyan-300/[0.04] p-4">
                      <div className="flex items-center gap-2 text-cyan-300">
                        <Zap size={14} />
                        <span className="text-[10px] font-black">SMART VOICE DETECTION</span>
                      </div>
                      <p className="mt-2 text-[10px] leading-5 text-slate-400">
                        HAREX confirms sustained voice before recording.
                        Short noises are ignored. After you finish speaking,
                        HAREX waits briefly and processes your sentence.
                        You can interrupt an AI response by speaking.
                      </p>
                    </div>
                  </div>

                  <aside className="space-y-3">
                    <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#18263a] to-[#101827] p-4">
                      <div className="mb-4 flex items-center gap-2">
                        <Crown size={16} className="text-amber-300" />
                        <h3 className="text-xs font-black text-white">Meeting Owner</h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10 text-xl font-black text-cyan-200">Y</div>
                        <div>
                          <p className="text-sm font-black text-white">You</p>
                          <p className="mt-1 text-[10px] text-slate-500">Host & Administrator</p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                        <span className="text-[10px] text-slate-400">Microphone</span>
                        <span className={`text-[10px] font-bold ${meeting && !micMuted ? "text-emerald-300" : "text-slate-500"}`}>
                          {meeting && !micMuted ? "ON" : "OFF"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/[0.08] bg-[#111c2d] p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <Settings size={15} className="text-cyan-300" />
                        <h3 className="text-xs font-black text-white">Voice Control</h3>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-3">
                        <span className="flex items-center gap-2 text-[10px] text-slate-300">
                          <Mic size={13} />
                          Microphone
                        </span>
                        <button onClick={toggleMic} disabled={!meeting} className="text-[9px] font-bold text-cyan-300 disabled:opacity-40">
                          {micMuted ? "UNMUTE" : "MUTE"}
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between rounded-xl bg-black/20 px-3 py-3">
                        <span className="flex items-center gap-2 text-[10px] text-slate-300">
                          {speakerMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                          AI Speaker
                        </span>
                        <button onClick={() => setSpeakerMuted((value) => !value)} className="text-[9px] font-bold text-cyan-300">
                          {speakerMuted ? "UNMUTE" : "MUTE"}
                        </button>
                      </div>

                      <div className="mt-3">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400">Speaker volume</span>
                          <span className="text-[10px] font-bold text-cyan-300">{volume}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={volume}
                          onChange={(event) => setVolume(Number(event.target.value))}
                          className="w-full accent-cyan-300"
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between rounded-xl bg-black/20 px-3 py-3">
                        <span className="flex items-center gap-2 text-[10px] text-slate-300">
                          <Languages size={13} />
                          Language
                        </span>
                        <span className="max-w-[100px] truncate text-[9px] font-bold text-slate-400">
                          {language || "Auto detect"}
                        </span>
                      </div>
                    </div>
                  </aside>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/[0.07] bg-[#111a29] px-4 py-4">
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-[10px] font-semibold text-slate-300">
                    <Users size={14} className="text-cyan-300" />
                    {activeCount || 8} Participants
                  </div>

                  <button
                    onClick={toggleScreenShare}
                    className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[10px] font-semibold transition ${
                      screenSharing
                        ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-200"
                        : "border-white/10 bg-black/20 text-slate-300"
                    }`}
                  >
                    {screenSharing ? <MonitorOff size={14} /> : <MonitorUp size={14} />}
                    {screenSharing ? "STOP SHARE" : "SHARE SCREEN"}
                  </button>

                  <button
                    onClick={toggleMic}
                    disabled={!meeting}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-[10px] font-semibold text-slate-300 disabled:opacity-40"
                  >
                    {micMuted ? <MicOff size={14} /> : <Mic size={14} />}
                    {micMuted ? "UNMUTE" : "MIC"}
                  </button>

                  <button
                    onClick={() => setSpeakerMuted((value) => !value)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-[10px] font-semibold text-slate-300"
                  >
                    {speakerMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    SPEAKER
                  </button>

                  <button
                    onClick={meeting ? endMeeting : startMeeting}
                    className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-[10px] font-black transition ${
                      meeting
                        ? "bg-red-500/15 text-red-300 hover:bg-red-500/25"
                        : "bg-cyan-300 text-slate-950 hover:bg-cyan-200"
                    }`}
                  >
                    {meeting ? <PhoneOff size={14} /> : <Mic size={14} />}
                    {meeting ? "LEAVE MEETING" : "JOIN MEETING"}
                  </button>
                </div>
              </section>
            </>
          )}

          <footer className="mt-6 flex flex-wrap items-center justify-center gap-2 pb-3 text-center text-[9px] font-semibold tracking-wider text-slate-600">
            <Sparkles size={12} className="text-cyan-400" />
            HAREX AI · YOUR INTELLIGENT DIGITAL TEAM
          </footer>
        </div>
      </main>
    </div>
  );
}
