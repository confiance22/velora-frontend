import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ContinuousFilm } from '../components/film/ContinuousFilm';
import { GetAppSection } from '../components/mobile/GetAppSection';
import { setRouteMode } from '../experience/scrollState';

interface Chapter {
  index: string;
  eyebrow: string;
  title: string;
  body: string;
  to: string;
  action: string;
}

// These are not scenes. They are copy beats on one unbroken Blender camera take.
const CHAPTERS: Chapter[] = [
  {
    index: '01',
    eyebrow: 'One continuous take',
    title: 'Lightness, made visible.',
    body: 'Follow one light signature around the frame, from the opening three-quarter view into the architecture.',
    to: '/bikes',
    action: 'Explore the fleet',
  },
  {
    index: '02',
    eyebrow: 'Inside the line',
    title: 'Nothing added without purpose.',
    body: 'The battery, belt and cockpit stay inside one clean profile as the camera moves closer.',
    to: '/bikes/1',
    action: 'Inspect the details',
  },
  {
    index: '03',
    eyebrow: 'Close detail',
    title: 'Intent you can see.',
    body: 'At the drive side, the ribbed cockpit, sculpted saddle and halo rims hold the same line.',
    to: '/bikes/5',
    action: 'Configure a finish',
  },
  {
    index: '04',
    eyebrow: 'Pure profile',
    title: 'The silhouette does the work.',
    body: 'The camera settles into the side view. Nothing appears, nothing disappears, nothing is cut.',
    to: '/about',
    action: 'See the design story',
  },
  {
    index: '05',
    eyebrow: 'Your ride',
    title: 'Choose it. Check it. Book it.',
    body: 'Preview the same finish in 3D, then take the same bike into the VELORA app for your next ride.',
    to: '/bikes',
    action: 'Find your bike',
  },
];

const SLIDES = CHAPTERS.map((chapter, index) => ({
  content: (
    <>
      <div className="chapter-kicker">
        <span className="chapter-index">{chapter.index}</span>
        <span>{chapter.eyebrow}</span>
      </div>
      {index === 0 ? (
        <h1 className="chapter-title">{chapter.title}</h1>
      ) : (
        <h2 className="chapter-title">{chapter.title}</h2>
      )}
      <p className="chapter-body">{chapter.body}</p>
      <Link className="chapter-link" to={chapter.to}>
        <span>{chapter.action}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </>
  ),
}));

export function HomePage() {
  useEffect(() => {
    setRouteMode('home');
    return () => setRouteMode('passive');
  }, []);

  return (
    <div className="home-story">
      <ContinuousFilm slides={SLIDES} />
      <GetAppSection />
    </div>
  );
}
