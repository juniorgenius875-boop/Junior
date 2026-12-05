"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import SessionStatus from "@/components/SessionStatus";
import { useAuth } from "@/components/AuthProvider";

export default function Home() {
  const { user, profile, loading, error, refresh } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || error) return;
    if (!user) router.replace("/login");
    else router.replace(profile?.role === "admin" ? "/admin" : "/dashboard");
  }, [user, profile, loading, error, router]);

  if(error)return <SessionStatus message={error} retry={refresh}/>;
  return <div className="center-screen"><div className="loader" /></div>;
}
