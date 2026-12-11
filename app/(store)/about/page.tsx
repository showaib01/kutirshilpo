import { SITE } from "@/lib/site";
export default function About() {
  return <main className="prose"><h1>Our Craft Story</h1><p>কুটিরশিল্প means cottage craft: work made in homes and small workshops, by hand and at a human pace.</p><p>We bring together Bangladeshi crafts such as nakshi kantha, terracotta, jute, bamboo, handloom and brass.</p><h2>What handmade means here</h2><p>Small differences in stitch, weave, colour and shape are part of handwork. No two pieces are exactly alike.</p><a className="btn" href={SITE.facebook} target="_blank" rel="noopener noreferrer">Join us on Facebook</a></main>;
}
