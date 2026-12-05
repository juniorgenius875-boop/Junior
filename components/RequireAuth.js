"use client";


import { MuiAction, MuiActionLink, MuiSurface } from '@/components/MuiUI';
import Link from "next/link";
import { normalizeClass } from "@/lib/classes";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { useCurriculum } from "@/components/CurriculumProvider";
import SessionStatus from "./SessionStatus";
import { PageSkeleton } from "@/components/LoadingUI";

export default function RequireAuth({ children, admin = false }) {
  const router = useRouter();
  const path=usePathname();
  const curriculum=useCurriculum();
  const { user, profile, loading, error, refresh } = useAuth();

  useEffect(() => {
    if (loading || error) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (admin && profile?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }
    if (!admin && profile?.role === "admin") {
      router.replace("/admin");
    }
  }, [user, profile, loading, error, admin, router]);

  if(error) return <SessionStatus message={error} retry={refresh}/>;
  const blocked = loading || !user || (admin && profile?.role !== "admin") || (!admin && profile?.role === "admin");
  if (blocked) return <PageSkeleton cards={6}/>;

  if(!admin&&!normalizeClass(profile?.grade)&&path!=="/profile")return <MuiSurface component="section" className="release-state"><h1>Choose your class</h1><p>Select your current class in your profile to open the correct learning materials. Your previous records are kept.</p><MuiActionLink className="primary-btn" href="/profile">Open profile</MuiActionLink></MuiSurface>;
  const needsCurriculum=["/dashboard","/subjects","/timetable","/skills","/words","/mock-tests","/ai-tutor","/prediction","/test-corner","/admin/planner","/admin/users"].some(p=>path===p||path.startsWith(p+"/"));
  if(needsCurriculum&&!curriculum.rows) return curriculum.error?<MuiSurface className="curriculum-panel" role="alert"><p>{curriculum.error}</p><MuiAction className="secondary-btn" onClick={curriculum.reload}>Retry curriculum</MuiAction></MuiSurface>:<PageSkeleton cards={4}/>;
  return <>{needsCurriculum&&curriculum.error&&<MuiSurface className="curriculum-panel" role="status">Curriculum refresh failed. Last loaded curriculum is shown. <MuiAction className="secondary-btn" onClick={curriculum.reload}>Retry</MuiAction></MuiSurface>}{children}</>;
}
