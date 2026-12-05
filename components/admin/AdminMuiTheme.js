"use client";

import { createTheme, ThemeProvider } from "@mui/material/styles";

// Books/CRM effective palette. No CssBaseline: student styling and legacy admin
// pages must not be reset when this provider is mounted.
const palette = {
  primary: { main: '#1f6ff2', dark: '#185db9', light: '#4088ff', contrastText: '#fff' },
  secondary: { main: '#7267f0' },
  success: { main: '#08764e' }, warning: { main: '#925400' }, error: { main: '#b42318' },
  background: { default: '#f7f8fb', paper: '#fff' },
  text: { primary: '#1f2937', secondary: '#667085' }, divider: '#e3e7ef',
};
export const adminTones = {
  blue: { ink: '#185db9', soft: '#eaf2ff', bar: '#4088ff' },
  purple: { ink: '#5647bb', soft: '#f0efff', bar: '#7267f0' },
  green: { ink: '#08764e', soft: '#e7f8f0', bar: '#18b779' },
  orange: { ink: '#925400', soft: '#fff7df', bar: '#e7a117' },
  red: { ink: '#b42318', soft: '#fff0f0', bar: '#ef4444' },
  cyan: { ink: '#126477', soft: '#e8f8fb', bar: '#0799b6' },
  slate: { ink: '#475467', soft: '#eef1f6', bar: '#8794a9' },
};
export const adminTheme = createTheme({
  palette,
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Inter, Roboto, Arial, sans-serif', fontSize: 13,
    h1: { fontSize: '20px', fontWeight: 600, lineHeight: 1.35 },
    h2: { fontSize: '16px', fontWeight: 600, lineHeight: 1.4 },
    h3: { fontSize: '14px', fontWeight: 600 },
    body1: { fontSize: '14px', lineHeight: 1.5 }, body2: { fontSize: '13px', lineHeight: 1.5 },
    caption: { fontSize: '12px', lineHeight: 1.5 }, button: { textTransform: 'none', fontWeight: 500 },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: { defaultProps: { variant: 'outlined' }, styleOverrides: { root: { borderRadius: 8, boxShadow: '0 1px 2px rgba(16,24,40,.04)', minWidth: 0 } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 36, borderRadius: 6, whiteSpace: 'normal', '@media(max-width:899px)': { minHeight: 44 }, '&.Mui-focusVisible': { outline: '2px solid #1f6ff2', outlineOffset: 2 } } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 6, backgroundColor: '#fff' }, notchedOutline: { borderColor: '#cbd5e1' }, input: {
      // Legacy CRM has global input selectors. Reset only actual MUI inputs.
      '&&&': { border: 0, boxShadow: 'none', background: 'transparent', minHeight: 0, padding: '10px 12px', boxSizing: 'content-box', width: '100%', color: 'inherit' },
      '&&&:focus': { outline: 'none', boxShadow: 'none', background: 'transparent' },
    } } },
    MuiInputLabel: { styleOverrides: { root: { display: 'block', fontSize: '13px' } } },
    MuiChip: { styleOverrides: { root: { height: 25, borderRadius: 6, fontSize: '12px', fontWeight: 500 } } },
    MuiTableCell: { styleOverrides: { root: { borderBottom: '1px solid #eef1f6', padding: '10px 12px', fontSize: '13px' }, head: { background: '#f7f8fb', color: '#475467', fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap' } } },
  },
});
export default function AdminMuiTheme({ children }) {
  return <ThemeProvider theme={adminTheme}>{children}</ThemeProvider>;
}
