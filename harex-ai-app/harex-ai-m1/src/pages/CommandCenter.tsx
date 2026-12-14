
import { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock3,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type Task = {
  id: string;
  title: string;
  status: string;
  created_at: string;
};

export default function CommandCenter() {
  const [command, setCommand] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadTasks() {
    if (!supabase) {
      setNotice('Supabase connection is not configured.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('agent_tasks')
      .select('id,title,status,created_at')
      .order('created_at', { ascending: false });

    if (error) {
      setNotice(error.message);
    } else {
      setTasks((data ?? []) as Task[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  async function submitCommand() {
    const title = command.trim();

    if (!title || !supabase || saving) return;

    setSaving(true);
    setNotice('');
    setAnswer('');

    try {
      const { error: saveError } = await supabase
        .from('agent_tasks')
        .insert({ title, status: 'queued' });

      if (saveError) {
        setNotice(saveError.message);
        return;
      }

      setCommand('');
      setNotice('Task saved. HAREX AI is thinking...');

      const { data, error } = await supabase.functions.invoke(
        'harex-brain',
        {
          body: {
            transcript: title,
            language: 'auto',
          },
        }
      );

      if (error) {
        setNotice(`Task saved, but AI response failed: ${error.message}`);
      } else if (data?.error) {
        setNotice(`Task saved, but AI response failed: ${data.error}`);
      } else if (data?.success) {
        setAnswer(
          data.answer ||
          data.turns?.map(
            (turn: { agent: string; message: string }) =>
              `${turn.agent}: ${turn.message}`
          ).join('\n\n') ||
          'HAREX AI returned an empty response.'
        );

        setNotice('HAREX AI has replied successfully.');
      } else {
        setNotice('Task saved, but HAREX AI returned an unexpected response.');
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.'
      );
    } finally {
      await loadTasks();
      setSaving(false);
    }
  }

  return (
    <div style={{
      maxWidth: 1050,
      margin: '0 auto',
      padding: '30px 22px'
    }}>
      <div style={{
        color: '#999',
        fontSize: 12,
        letterSpacing: 2
      }}>
        HAREX AI / COMMAND CENTER
      </div>

      <h1 style={{ fontSize: 30 }}>AI Command Center</h1>

      <p style={{ color: '#999' }}>
        Give instructions to your digital workforce.
      </p>

      <section style={{
        marginTop: 28,
        padding: 24,
        border: '1px solid #292929',
        borderRadius: 16,
        background: '#111'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <Sparkles size={20} />
          <strong>What should HAREX do?</strong>
        </div>

        <textarea
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder="Example: Make a business growth plan..."
          rows={5}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            marginTop: 18,
            padding: 16,
            borderRadius: 10,
            border: '1px solid #333',
            background: '#090909',
            color: 'white',
            fontSize: 15
          }}
        />

        <button
          onClick={() => void submitCommand()}
          disabled={!command.trim() || saving}
          style={{
            marginTop: 14,
            padding: '12px 18px',
            border: 0,
            borderRadius: 9,
            background: '#fff',
            color: '#000',
            fontWeight: 700,
            cursor: 'pointer',
            opacity: !command.trim() || saving ? 0.5 : 1,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9
          }}
        >
          {saving ? <Loader2 size={17} /> : <Send size={17} />}
          {saving ? 'Thinking...' : 'Ask HAREX AI'}
        </button>

        {notice && (
          <p style={{ color: '#bbb', fontSize: 13 }}>
            {notice}
          </p>
        )}
      </section>

      {answer && (
        <section style={{
          marginTop: 22,
          padding: 24,
          border: '1px solid #444',
          borderRadius: 16,
          background: '#151515'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 15
          }}>
            <Bot size={21} />
            <strong>HAREX AI Response</strong>
          </div>

          <div style={{
            color: '#ddd',
            lineHeight: 1.8,
            whiteSpace: 'pre-wrap'
          }}>
            {answer}
          </div>
        </section>
      )}

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginTop: 32,
        marginBottom: 16
      }}>
        <Bot size={20} />
        <h2 style={{ fontSize: 20 }}>Task Queue</h2>
      </div>

      {loading ? (
        <p style={{ color: '#999' }}>Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <div style={{
          padding: 28,
          border: '1px solid #292929',
          borderRadius: 14,
          textAlign: 'center',
          color: '#999'
        }}>
          <Clock3 size={25} />
          <p>No tasks yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {tasks.map((task) => (
            <article
              key={task.id}
              style={{
                padding: 18,
                border: '1px solid #292929',
                borderRadius: 12,
                background: '#111',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12
              }}
            >
              <div>
                <strong>{task.title}</strong>
                <p style={{ color: '#999', fontSize: 12 }}>
                  {new Date(task.created_at).toLocaleString()}
                </p>
              </div>

              <span style={{
                color: '#bbb',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}>
                <CheckCircle2 size={15} />
                {task.status}
              </span>
            </article>
          ))}
        </div>
      )}

      <p style={{
        color: '#777',
        fontSize: 12,
        marginTop: 25
      }}>
        HAREX AI can answer instructions. External actions are not
        automatically performed.
      </p>
    </div>
  );
}
