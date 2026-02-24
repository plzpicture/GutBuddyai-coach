import { Home, PenSquare, BarChart3, Bot, User } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

interface Props {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function BottomNav({ activeTab, onTabChange }: Props) {
  const { t } = useLanguage();

  const tabs = [
    { id: "home", label: t.nav.home, icon: Home, emoji: "🏠" },
    { id: "log", label: t.nav.log, icon: PenSquare, emoji: "📝" },
    { id: "insights", label: t.nav.insights, icon: BarChart3, emoji: "📊" },
    { id: "coach", label: t.nav.coach, icon: Bot, emoji: "🤖" },
    { id: "profile", label: t.nav.profile, icon: User, emoji: "👤" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50">
      <div className="max-w-md mx-auto flex items-center justify-around h-16">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-all ${
              activeTab === tab.id ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <span className="text-lg">{tab.emoji}</span>
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
