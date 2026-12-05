export default function PageHeader({ title, subtitle, actions, welcome = false }) {
  return <header className={`crm-page-header${welcome ? " student-welcome" : ""}`}><div className="crm-page-heading"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="crm-page-actions">{actions}</div>}</header>;
}
