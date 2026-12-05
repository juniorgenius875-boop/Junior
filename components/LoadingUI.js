"use client";
import { Box, Skeleton } from '@mui/material';
export function CardSkeleton({ className = "" }) {
  return <Box className={`skeleton-card ${className}`.trim()} aria-hidden="true"><Skeleton variant="rounded" width="85%" height={14}/><Skeleton width="55%" height={28}/><Skeleton width="40%" height={14}/></Box>;
}
export function PageSkeleton({ cards = 6 }) {
  return <Box className="app-loading-shell" aria-label="Loading page" role="status">
    <div className="loading-sidebar" />
    <main className="loading-main">
      <div className="loading-topbar"><Skeleton width={150} height={24}/><Skeleton variant="circular" width={32} height={32}/></div>
      <div className="loading-content">
        <Skeleton variant="rounded" height={110}/>
        <div className="skeleton-grid">{Array.from({ length: cards }, (_, i) => <CardSkeleton key={i}/>)}</div>
      </div>
    </main>
  </Box>;
}
export function InlineSkeleton({ rows = 3 }) {
  return <Box className="inline-skeleton" aria-hidden="true">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} width={i === rows - 1 ? "65%" : "92%"} height={14}/>)}</Box>;
}
