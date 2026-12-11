export default function Legal({ title, sections }: { title: string; sections: [string, string][] }) {
  return <main className="prose"><h1>{title}</h1>{sections.map(([h, t]) => <section key={h}><h2>{h}</h2><p>{t}</p></section>)}</main>;
}
