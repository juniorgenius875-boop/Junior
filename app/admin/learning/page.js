"use client";
import RequireAuth from '@/components/RequireAuth';
import AppShell from '@/components/AppShell';
import AcademicReport from '@/components/AcademicReport';
export default function Page(){return <RequireAuth admin><AppShell admin title="Learning Insights & Reports"><AcademicReport/></AppShell></RequireAuth>;}
