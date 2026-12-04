import { Icon } from './Icon.jsx';
export default function PaperLinks({ githubUrl, hexagonId }) {
  return (
    <nav className="paper-links" aria-label="Paper resources">
      <a href={githubUrl} target="_blank" rel="noopener noreferrer">
        <Icon name="github" />
        GitHub
      </a>
      <a href={`https://hexagonmath.org/${hexagonId}v1`} target="_blank" rel="noopener noreferrer">
        <Icon name="hexagon" />
        Hexagon {hexagonId}
      </a>
    </nav>
  );
}
