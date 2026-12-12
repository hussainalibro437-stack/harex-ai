import { useRef, useState } from 'react';
import { supabase } from '../lib/supabase';

type Agent = {
  id: string;
  name: string;
  role: string;
  voice: string;
};

const defaultAgents: Agent[] = [
  { id: 'marketing', name: 'Marketing Agent', role: 'Marketing and business growth', voice: 'female' },
  { id: 'sales', name: 'Sales Agent', role: 'Sales and customer conversion', voice: 'male' },
  { id: 'social', name: 'Social Media Agent', role: 'Social media and content', voice: 'female' },
  { id: 'website', name: 'Website Agent', role: 'Website design and coding', voice: 'male' },
  { id: 'support', name: 'Customer Support Agent', role: 'Customer questions and support', voice: 'female' },
];

function getAgents(): Agent[] {
  try {
    const saved = localStorage.getItem('harex-agents');
    return saved ? JSON.parse(saved) : defaultAgents;
  } catch {
    return defaultAgents;
  }
}

export default function AgentMeetings() {
  const [topic, setTopic] = useState('');
  const [messages, setMessages] = useState<{ name: string; answer: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const stopped = useRef(false);

  function getUrduVoice(gender: string): SpeechSynthesisVoice | undefined {
    const voices = window.speechSynthesis.getVoices();

    const urduVoices = voices.filter(v =>
      v.lang.toLowerCase().startsWith('ur')
    );

    if (urduVoices.length === 0) return undefined;

    const genderVoice = urduVoices.find(v => {
      const name = v.name.toLowerCase();

      if (gender === 'female') {
        return /female|zira|samantha|susan|karen/i.test(name);
      }

      return /male|david|daniel|mark|james/i.test(name);
    });

    return genderVoice || urduVoices[0];
  }

  function speak(text: string, gender: string): Promise<void> {
    return new Promise(resolve => {
      if (!('speechSynthesis' in window)) {
        setError('Your browser does not support voice output.');
        resolve();
        return;
      }

      const voice = getUrduVoice(gender);

      if (!voice) {
        setError('Urdu voice available nahi. Chromebook mein Urdu Text-to-Speech voice install karein.');
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      utterance.pitch = gender === 'female' ? 1.15 : 0.9;

      utterance.onstart = () => setSpeaking(true);

      utterance.onend = () => {
        setSpeaking(false);
        resolve();
      };

      utterance.onerror = () => {
        setSpeaking(false);
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  function stopVoice() {
    stopped.current = true;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setLoading(false);
  }

  function startListening() {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Chrome speech recognition is not available.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'ur-PK';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
      setError('');
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setTopic(prev => prev ? prev + ' ' + transcript : transcript);
    };

    recognition.onerror = () => {
      setError('Microphone issue. Please check microphone permission.');
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recognition.start();
  }

  async function startMeeting() {
    if (!supabase) {
      setError('Supabase configuration missing.');
      return;
    }

    if (!topic.trim()) {
      setError('Meeting topic likhein ya microphone se bolen.');
      return;
    }

    stopped.current = false;
    setLoading(true);
    setError('');
    setMessages([]);
    window.speechSynthesis.cancel();

    const agents = getAgents();
    const meetingMessages: { name: string; answer: string }[] = [];

    try {
      for (const agent of agents) {
        if (stopped.current) break;

        const prompt = `
You are ${agent.name}.
Your role: ${agent.role}.

You are participating in a HAREX AI team meeting.
Meeting topic: ${topic}

Reply in natural Pakistani Urdu.
Use Urdu script where possible.
Give a useful and concise opinion.
Consider previous discussion:
${meetingMessages.map(m => `${m.name}: ${m.answer}`).join('\n')}

Do not claim actions you cannot perform.
`;

        const { data, error: apiError } =
          await supabase.functions.invoke('harex-brain', {
            body: { command: prompt },
          });

        if (apiError) throw apiError;
        if (stopped.current) break;

        const answer = data?.answer || 'Jawab receive nahi hua.';

        meetingMessages.push({
          name: agent.name,
          answer,
        });

        setMessages([...meetingMessages]);

        await speak(answer, agent.voice);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Meeting failed.');
    } finally {
      setLoading(false);
      setSpeaking(false);
    }
  }

  return (
    <div style={{ padding: 24, color: 'white' }}>
      <h1>HAREX AI — Urdu Voice Meeting</h1>

      <p style={{ color: '#9ca3af' }}>
        Pakistani Urdu voice team meeting.
      </p>

      <div style={panelStyle}>
        <h2>Meeting Topic</h2>

        <textarea
          value={topic}
          onChange={e => setTopic(e.target.value)}
          placeholder="Meeting topic likhein ya microphone se bolen..."
          style={textareaStyle}
        />

        <button
          onClick={startListening}
          disabled={listening || loading}
          style={buttonStyle}
        >
          {listening ? 'Listening...' : '🎤 Urdu Microphone'}
        </button>

        <button
          onClick={startMeeting}
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? 'Meeting Running...' : '▶ Start Meeting'}
        </button>

        <button onClick={stopVoice} style={stopButtonStyle}>
          Stop Meeting
        </button>

        {speaking && <p>🔊 Agent bol raha hai...</p>}
        {error && <p style={{ color: '#ff7777' }}>{error}</p>}
      </div>

      <div style={panelStyle}>
        <h2>Meeting Participants</h2>

        {getAgents().map(agent => (
          <div key={agent.id} style={participantStyle}>
            <strong>{agent.name}</strong>
            <p>{agent.role}</p>
            <small>Preferred voice: {agent.voice}</small>
          </div>
        ))}
      </div>

      <div style={panelStyle}>
        <h2>Meeting Discussion</h2>

        {messages.length === 0 && (
          <p style={{ color: '#9ca3af' }}>
            Meeting responses yahan nazar aayenge.
          </p>
        )}

        {messages.map((message, index) => (
          <div key={index} style={participantStyle}>
            <strong>{message.name}</strong>
            <p style={{ whiteSpace: 'pre-wrap' }}>
              {message.answer}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  background: '#151923',
  border: '1px solid #303747',
  borderRadius: 14,
  padding: 18,
  marginTop: 18,
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 100,
  padding: 12,
  background: '#0b1020',
  color: 'white',
  border: '1px solid #39445a',
  borderRadius: 8,
  marginBottom: 12,
};

const buttonStyle: React.CSSProperties = {
  padding: 12,
  margin: 5,
  background: '#2563eb',
  color: 'white',
  border: 0,
  borderRadius: 8,
  cursor: 'pointer',
};

const stopButtonStyle: React.CSSProperties = {
  ...buttonStyle,
  background: '#991b1b',
};

const participantStyle: React.CSSProperties = {
  padding: 14,
  marginTop: 10,
  background: '#202938',
  borderRadius: 10,
};