import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { getChatMessages, addChatMessage } from "@/lib/supabase-helpers";
import { Send, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/useLanguage";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-with-ai`;

interface ChatMsg {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

export default function CoachTab() {
  const { user, session } = useAuth();
  const { toast } = useToast();
  const { t, lang } = useLanguage();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const quickSuggestions = [t.coach.suggestion1, t.coach.suggestion2, t.coach.suggestion3, t.coach.suggestion4];

  useEffect(() => {
    if (!user) return;
    getChatMessages(user.id).then((msgs) => {
      if (msgs.length === 0) {
        setMessages([{
          id: "welcome",
          role: "assistant",
          content: t.coach.welcome,
          created_at: new Date().toISOString(),
        }]);
      } else {
        setMessages(msgs as any);
      }
      setLoaded(true);
    });
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !user || !session) return;
    setError(null);

    const userMsg: ChatMsg = {
      id: Date.now().toString(),
      role: "user",
      content: text.trim(),
      created_at: new Date().toISOString(),
    };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setTyping(true);

    addChatMessage(user.id, "user", text.trim()).catch(console.error);

    const apiMessages = updated
      .filter(m => m.id !== "welcome")
      .map(m => ({ role: m.role, content: m.content }));

    let assistantContent = "";

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: apiMessages, language: lang }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || `Error ${resp.status}`);
      }

      if (!resp.body) throw new Error("No response body");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant" && last.id === "streaming") {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
                }
                return [...prev, { id: "streaming", role: "assistant", content: assistantContent, created_at: new Date().toISOString() }];
              });
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) assistantContent += content;
          } catch { /* ignore */ }
        }
      }

      setMessages(prev =>
        prev.map(m => m.id === "streaming" ? { ...m, id: (Date.now() + 1).toString(), content: assistantContent } : m)
      );

      if (assistantContent) {
        addChatMessage(user.id, "assistant", assistantContent).catch(console.error);
      }
    } catch (err: any) {
      console.error("Chat error:", err);
      setError(err.message || "Connection error");
      setMessages(prev => prev.filter(m => m.id !== "streaming"));
    } finally {
      setTyping(false);
    }
  };

  const retry = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === "user");
    if (lastUserMsg) {
      setMessages(prev => prev.filter(m => m.id !== lastUserMsg.id));
      setError(null);
      sendMessage(lastUserMsg.content);
    }
  };

  if (!loaded) {
    return <div className="flex justify-center py-12"><div className="text-4xl animate-pulse">🤖</div></div>;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in">
      <h2 className="text-2xl font-bold mb-3">🤖 {t.coach.title}</h2>

      <div className="flex-1 overflow-y-auto space-y-3 pb-2">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
              msg.role === "user"
                ? "bg-primary text-primary-foreground rounded-br-sm"
                : "bg-muted text-foreground rounded-bl-sm"
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3 text-sm">
              <span className="inline-flex gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce" style={{ animationDelay: "0.1s" }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>●</span>
              </span>
            </div>
          </div>
        )}
        {error && (
          <div className="flex justify-start">
            <div className="bg-destructive/10 text-destructive rounded-2xl rounded-bl-sm px-4 py-3 text-sm flex items-center gap-2">
              <span>{t.coach.connectionError}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={retry}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2 overflow-x-auto py-2 no-scrollbar">
        {quickSuggestions.map(s => (
          <button
            key={s}
            onClick={() => sendMessage(s)}
            disabled={typing}
            className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors shrink-0 disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex gap-2 pt-1">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !typing && sendMessage(input)}
          placeholder={t.coach.placeholder}
          className="rounded-xl h-11"
          disabled={typing}
        />
        <Button onClick={() => sendMessage(input)} size="icon" className="rounded-xl h-11 w-11 shrink-0" disabled={typing || !input.trim()}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
