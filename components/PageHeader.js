"use client";
import { Box, Typography } from '@mui/material';
export default function PageHeader({ title, subtitle, actions, welcome = false }) {
  return <Box component="header" className={`crm-page-header${welcome ? " student-welcome" : ""}`}><Box className="crm-page-heading"><Typography component="h1" variant="h1">{title}</Typography>{subtitle && <Typography component="p" variant="body2" color="text.secondary">{subtitle}</Typography>}</Box>{actions && <Box className="crm-page-actions">{actions}</Box>}</Box>;
}
