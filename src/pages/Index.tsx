import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { getProfile } from "@/lib/supabase-helpers";
import Onboarding from "@/components/Onboarding";
import BottomNav from "@/components/BottomNav";
import HomeTab from "@/components/tabs/HomeTab";
import LogTab from "@/components/tabs/LogTab";
import InsightsTab from "@/components/tabs/InsightsTab";
import CoachTab from "@/components/tabs/CoachTab";
import ProfileTab from "@/components/tabs/ProfileTab";

export default function Index() {
  const { user } = useAuth();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("home");

  useEffect(() => {
    if (!user) return;
    getProfile(user.id).then((profile) => {
      setOnboarded(profile ? !!(profile as any).onboarding_complete : false);
    });
  }, [user]);

  if (onboarded === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-4xl animate-pulse">🌱</div>
      </div>
    );
  }

  if (!onboarded) {
    return <Onboarding onComplete={() => setOnboarded(true)} />;
  }

  const renderTab = () => {
    switch (activeTab) {
      case "home": return <HomeTab onNavigate={setActiveTab} />;
      case "log": return <LogTab />;
      case "insights": return <InsightsTab />;
      case "coach": return <CoachTab />;
      case "profile": return <ProfileTab />;
      default: return <HomeTab onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-md mx-auto px-4 pt-6 pb-24">
        {renderTab()}
      </main>
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
