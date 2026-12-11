import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';

export function About() {
  useTitle('About');
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow">About</p>
        <h1>Jasmine Beauty Center</h1>
      </header>
      <div className="about-hero"><img src="/images/about-spa.jpg" alt="Inside Jasmine Beauty Center" /></div>
      <div className="prose">
        <p>Jasmine Beauty Center in Miri, Sarawak is a calm, private space for facial, acne and skin rejuvenation treatments. We believe beautiful skin comes from gentle, consistent care rather than quick fixes.</p>
        <p>Every visit begins with a short consultation, so each treatment is tailored to your skin and how you want to feel.</p>
      </div>
      <div className="values">
        <div><h3>Personal care</h3><p>Treatments shaped around your skin, never one-size-fits-all.</p></div>
        <div><h3>Gentle results</h3><p>Effective techniques and products that respect your skin.</p></div>
        <div><h3>Quiet comfort</h3><p>Private rooms and unhurried time, just for you.</p></div>
      </div>
      <div className="center-cta" style={{ marginBottom: 'var(--section)' }}>
        <Link to="/book" className="btn">Book Appointment</Link>
      </div>
    </div>
  );
}
