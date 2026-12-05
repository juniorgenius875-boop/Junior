import PageHeader from "@/components/PageHeader";

// The persistent workspace is mounted by the root layout. Existing pages retain
// this adapter so their titles, contextual actions and route logic are unchanged.
export default function AppShell({ children, title, subtitle, actions = null, welcome = false }) {
  return <><PageHeader title={title} subtitle={subtitle} actions={actions} welcome={welcome}/>{children}</>;
}
